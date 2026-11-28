import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Transaction from '@/models/Transaction';
import User from '@/models/User';
import { validateAdmin } from '@/lib/adminAuth';
import { PERMISSIONS } from '@/lib/rbac';

export async function GET(req: NextRequest) {
    const { error } = await validateAdmin(req, PERMISSIONS.VIEW_TRANSACTIONS);
    if (error) return error;

    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');
    const type = searchParams.get('type');
    const status = searchParams.get('status');
    const currency = searchParams.get('currency');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const disputesOnly = searchParams.get('disputesOnly') === 'true';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    try {
        await dbConnect();

        const query: any = {};

        if (disputesOnly && !status) {
            query.$or = [
                { isFlagged: true },
                { status: { $in: ['HOLD', 'ESCALATED', 'REVERSED'] } }
            ];
        }

        // 1. Unified Search (q)
        if (q) {
            const searchRegex = new RegExp(q, 'i');

            // Find users matching search
            const users = await User.find({
                $or: [
                    { username: searchRegex },
                    { email: searchRegex },
                    { fullName: searchRegex },
                    { phone: searchRegex }
                ]
            }, '_id');
            const userIds = users.map(u => u._id.toString());

            const searchOr: any[] = [
                { userId: { $in: userIds } },
                { mpesaReceiptNumber: searchRegex },
                { toAddress: searchRegex },
                { checkoutRequestID: searchRegex }
            ];

            // If it's a valid MongoDB ID, search by ID too
            if (q.match(/^[0-9a-fA-F]{24}$/)) {
                searchOr.push({ _id: q });
            }

            if (query.$or) {
                query.$and = [{ $or: query.$or }, { $or: searchOr }];
                delete query.$or;
            } else {
                query.$or = searchOr;
            }
        }

        // 2. Filters
        if (type) query.type = type;
        if (status) query.status = status;
        if (currency) query.currency = currency;

        // 3. Date Range
        if (from || to) {
            query.createdAt = {};
            if (from) query.createdAt.$gte = new Date(from);
            if (to) query.createdAt.$lte = new Date(to);
        }

        const [transactions, total, holdsCount, reversedCount, flaggedCount] = await Promise.all([
            Transaction.find(query)
                .populate('userId', 'username email fullName profilePhotoUrl phone')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Transaction.countDocuments(query),
            disputesOnly ? Transaction.countDocuments({ status: 'HOLD' }) : Promise.resolve(0),
            disputesOnly ? Transaction.countDocuments({ status: 'REVERSED' }) : Promise.resolve(0),
            disputesOnly ? Transaction.countDocuments({ isFlagged: true }) : Promise.resolve(0)
        ]);

        return NextResponse.json({
            items: transactions,
            total,
            page,
            limit,
            pages: Math.ceil(total / limit),
            ...(disputesOnly ? { summary: { holdsCount, reversedCount, flaggedCount } } : {})
        });

    } catch (err: any) {
        return NextResponse.json({ message: err.message }, { status: 500 });
    }
}
