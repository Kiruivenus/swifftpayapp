import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import PlatformSettings from '@/models/PlatformSettings';
import Referral from '@/models/Referral';
import Transaction from '@/models/Transaction';
import ExchangeRate from '@/models/ExchangeRate';
import { sendNotification } from '@/lib/notifications';

export async function checkAndProcessReferral(referredUserId: string) {
    try {
        await dbConnect();

        // Find if this user is a referred user and has a pending referral
        const referral = await Referral.findOne({ referredUserId, status: 'PENDING' });
        if (!referral) return;

        // Fetch admin-controlled referral settings
        const settings = await (PlatformSettings as any).getSettings();
        if (!settings.referralEnabled) return;

        // Fetch user information
        const referredUser = await User.findById(referredUserId);
        const referrer = await User.findById(referral.referrerId);
        if (!referredUser || !referrer) return;

        // Referred user must have verified their email first
        if (!referredUser.emailVerified) return;

        const spendDaysLimit = Number(settings.referralCardSpendDaysLimit ?? 14);
        const spendReqUsd = Number(settings.referralCardSpendRequirementUsd ?? 5.00);
        const depositReqUsd = Number(settings.referralDepositRequirementUsd ?? 100.00);

        const signupDate = referredUser.createdAt || new Date();
        const limitDate = new Date(signupDate.getTime() + spendDaysLimit * 24 * 60 * 60 * 1000);

        // Fetch live USDT -> KES exchange rate from DB
        let rate = 128.5;
        try {
            const liveRate = await ExchangeRate.findOne({
                fromCurrency: 'USDT',
                toCurrency: 'KES',
                isActive: true
            });
            if (liveRate && liveRate.rate > 0) {
                rate = liveRate.rate;
            }
        } catch {
            // Fall back to default rate
        }

        // Fetch successful transactions for the referred user
        const txs = await Transaction.find({ userId: referredUserId.toString(), status: 'SUCCESS' });

        let cardSpent = referral.cardSpent || false;
        let deposited = referral.deposited || false;

        let totalDepositedUsd = 0;
        for (const tx of txs) {
            const currency = (tx.currency || 'KES').toUpperCase();
            const amountInUsd = (currency === 'USDT' || currency === 'USD' || currency === 'USDC')
                ? tx.amount
                : tx.amount / rate;

            if (tx.type === 'DEPOSIT') {
                totalDepositedUsd += amountInUsd;
            }

            // Spend requirement check within allowed days window
            if (['TRANSFER_SEND', 'WITHDRAW'].includes(tx.type) && tx.createdAt <= limitDate) {
                if (amountInUsd >= spendReqUsd) {
                    cardSpent = true;
                }
            }
        }

        if (depositReqUsd > 0 && totalDepositedUsd >= depositReqUsd) {
            deposited = true;
        }

        // Check if either admin-configured requirement is met to award reward
        if (cardSpent || deposited) {
            const min = Math.max(0, Number(settings.referralMinRewardUsd ?? 2.00));
            const max = Math.max(min, Number(settings.referralMaxRewardUsd ?? 10.00));
            const rewardUsd = min === max
                ? Math.round(min * 100) / 100
                : Math.round((min + Math.random() * (max - min)) * 100) / 100;

            // Atomically claim PENDING -> COMPLETED to prevent duplicate payouts
            const claimed = await Referral.findOneAndUpdate(
                { _id: referral._id, status: 'PENDING' },
                {
                    $set: {
                        status: 'COMPLETED',
                        rewardAmount: rewardUsd,
                        cardSpent,
                        deposited,
                        completedAt: new Date()
                    }
                },
                { new: true }
            );
            if (!claimed) return; // Already processed by another concurrent call

            // Credit reward to referrer's balance based on their currency preference
            const referrerCurrency = (referrer.currency || 'USDT').toUpperCase();
            const rewardAmount = referrerCurrency === 'KES'
                ? Math.round(rewardUsd * rate * 100) / 100
                : rewardUsd;

            if (referrerCurrency === 'KES') {
                referrer.kesBalance = (referrer.kesBalance || 0) + rewardAmount;
            } else {
                referrer.usdtBalance = (referrer.usdtBalance || 0) + rewardAmount;
            }
            await referrer.save();

            // Create a successful DEPOSIT transaction for the referrer as Referral Reward
            const referredName = referredUser.fullName || referredUser.username || referredUser.email;
            await Transaction.create({
                userId: referrer._id.toString(),
                amount: rewardAmount,
                currency: referrerCurrency,
                type: 'DEPOSIT',
                status: 'SUCCESS',
                description: `Referral reward for inviting ${referredName}`,
                createdAt: new Date(),
                processedAt: new Date()
            });

            // Send push notification to referrer
            try {
                await sendNotification(
                    referrer._id.toString(),
                    "Referral Reward Earned",
                    `Congratulations! You earned a referral reward of ${rewardAmount.toFixed(2)} ${referrerCurrency} for inviting ${referredName} to SwiftPay.`,
                    'FINANCE'
                );
            } catch (notifyErr) {
                console.error('Failed to send referral reward notification:', notifyErr);
            }
        } else {
            referral.cardSpent = cardSpent;
            referral.deposited = deposited;
            await referral.save();
        }
    } catch (err) {
        console.error('Error checking and processing referral:', err);
    }
}
