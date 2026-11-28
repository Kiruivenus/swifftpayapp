import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Referral from '@/models/Referral';
import PlatformSettings from '@/models/PlatformSettings';
import { validateAdmin } from '@/lib/adminAuth';
import { PERMISSIONS } from '@/lib/rbac';
import { checkAndProcessReferral } from '@/lib/referralEngine';

export async function GET(req: NextRequest) {
    const { error } = await validateAdmin(req, PERMISSIONS.MANAGE_USERS);
    if (error) return error;

    try {
        await dbConnect();
        const { searchParams } = new URL(req.url);
        const status = searchParams.get('status') || '';

        const query: any = {};
        if (status && ['PENDING', 'COMPLETED', 'FAILED'].includes(status)) {
            query.status = status;
        }

        const [referrals, settings, totalCount, completedCount, pendingCount] = await Promise.all([
            Referral.find(query)
                .populate('referrerId', 'username email referralCode currency')
                .populate('referredUserId', 'username email emailVerified status createdAt')
                .sort({ createdAt: -1 })
                .limit(200),
            (PlatformSettings as any).getSettings(),
            Referral.countDocuments(),
            Referral.countDocuments({ status: 'COMPLETED' }),
            Referral.countDocuments({ status: 'PENDING' }),
        ]);

        const totalRewardsAgg = await Referral.aggregate([
            { $match: { status: 'COMPLETED' } },
            { $group: { _id: null, total: { $sum: '$rewardAmount' } } },
        ]);
        const totalRewardsUsd = totalRewardsAgg.length > 0 ? totalRewardsAgg[0].total : 0;

        return NextResponse.json({
            success: true,
            referrals,
            stats: {
                total: totalCount,
                completed: completedCount,
                pending: pendingCount,
                totalRewardsUsd,
            },
            config: {
                referralEnabled: settings.referralEnabled ?? true,
                minRewardUsd: settings.referralMinRewardUsd ?? 2.0,
                maxRewardUsd: settings.referralMaxRewardUsd ?? 10.0,
                cardSpendUsd: settings.referralCardSpendRequirementUsd ?? 5.0,
                cardSpendDays: settings.referralCardSpendDaysLimit ?? 14,
                depositUsd: settings.referralDepositRequirementUsd ?? 100.0,
            },
        });
    } catch (err: any) {
        return NextResponse.json({ message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const { error } = await validateAdmin(req, PERMISSIONS.MANAGE_USERS);
    if (error) return error;

    try {
        await dbConnect();
        const { referredUserId } = await req.json();
        if (!referredUserId) {
            return NextResponse.json({ message: 'referredUserId is required' }, { status: 400 });
        }

        await checkAndProcessReferral(referredUserId);
        const updated = await Referral.findOne({ referredUserId })
            .populate('referrerId', 'username email referralCode')
            .populate('referredUserId', 'username email emailVerified status');

        return NextResponse.json({
            success: true,
            referral: updated,
            message: updated?.status === 'COMPLETED'
                ? `Reward of $${updated.rewardAmount} credited to referrer.`
                : 'Requirements not yet met by referred user.',
        });
    } catch (err: any) {
        return NextResponse.json({ message: err.message }, { status: 500 });
    }
}
