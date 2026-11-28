"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
    Gift,
    Users,
    CheckCircle2,
    Clock,
    RefreshCw,
    Search,
    Settings,
    DollarSign,
    Loader2
} from 'lucide-react';

export default function AdminReferralsPage() {
    const [referrals, setReferrals] = useState<any[]>([]);
    const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0, totalRewardsUsd: 0 });
    const [config, setConfig] = useState<any>(null);
    const [statusFilter, setStatusFilter] = useState('');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [checkingId, setCheckingId] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const loadReferrals = async () => {
        try {
            setLoading(true);
            const url = statusFilter ? `/api/admin/referrals?status=${statusFilter}` : '/api/admin/referrals';
            const res = await fetch(url);
            const data = await res.json();
            if (data.success) {
                setReferrals(data.referrals || []);
                setStats(data.stats || { total: 0, completed: 0, pending: 0, totalRewardsUsd: 0 });
                setConfig(data.config || null);
            }
        } catch (err) {
            console.error('Failed to load referrals:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReferrals();
    }, [statusFilter]);

    const handleReevaluate = async (referredUserId: string) => {
        setCheckingId(referredUserId);
        setFeedback(null);
        try {
            const res = await fetch('/api/admin/referrals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ referredUserId }),
            });
            const data = await res.json();
            setFeedback(data.message || 'Checked referral status');
            await loadReferrals();
        } catch {
            setFeedback('Failed to re-evaluate referral.');
        } finally {
            setCheckingId(null);
        }
    };

    const filtered = referrals.filter((r) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        const referrer = r.referrerId || {};
        const referred = r.referredUserId || {};
        return (
            (referrer.username || '').toLowerCase().includes(q) ||
            (referrer.email || '').toLowerCase().includes(q) ||
            (referrer.referralCode || '').toLowerCase().includes(q) ||
            (referred.username || '').toLowerCase().includes(q) ||
            (referred.email || '').toLowerCase().includes(q)
        );
    });

    return (
        <div className="space-y-6 max-w-[1440px] mx-auto pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1A1A1D] pb-5">
                <div>
                    <h1 className="text-2xl font-bold text-white tracking-tight">Referrals</h1>
                    <p className="text-xs text-neutral-400 mt-1">Track invited users, qualification progress, and reward payouts.</p>
                </div>
                <div className="flex items-center gap-2.5">
                    <button
                        onClick={loadReferrals}
                        className="px-3.5 py-2 bg-[#111113] hover:bg-[#18181B] border border-[#242428] rounded-lg text-xs font-medium text-neutral-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <RefreshCw size={14} />
                        <span>Refresh</span>
                    </button>
                    <Link
                        href="/admin/settings"
                        className="px-3.5 py-2 bg-[#FF7A00] hover:bg-[#E66E00] rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                    >
                        <Settings size={14} />
                        <span>Reward Rules</span>
                    </Link>
                </div>
            </div>

            {/* Active Rules Summary Strip */}
            {config && (
                <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-[#0A0A0C] border border-[#1A1A1D] rounded-lg text-xs">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-neutral-400">
                        <span>
                            Program:{' '}
                            <strong className={config.referralEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                                {config.referralEnabled ? 'Active' : 'Disabled'}
                            </strong>
                        </span>
                        <span>
                            Reward:{' '}
                            <strong className="text-white font-mono">
                                ${config.minRewardUsd === config.maxRewardUsd
                                    ? config.minRewardUsd.toFixed(2)
                                    : `${config.minRewardUsd.toFixed(2)} – $${config.maxRewardUsd.toFixed(2)}`}
                            </strong>
                        </span>
                        <span>
                            Spend Req:{' '}
                            <strong className="text-white font-mono">${config.cardSpendUsd} in {config.cardSpendDays}d</strong>
                        </span>
                        <span>
                            Deposit Req:{' '}
                            <strong className="text-white font-mono">${config.depositUsd}</strong>
                        </span>
                    </div>
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatBox icon={<Users size={16} />} label="Total Referrals" value={stats.total.toLocaleString()} />
                <StatBox icon={<CheckCircle2 size={16} className="text-emerald-400" />} label="Completed" value={stats.completed.toLocaleString()} />
                <StatBox icon={<Clock size={16} className="text-amber-400" />} label="Pending" value={stats.pending.toLocaleString()} />
                <StatBox icon={<DollarSign size={16} className="text-[#FF7A00]" />} label="Rewards Paid" value={`$${stats.totalRewardsUsd.toFixed(2)}`} />
            </div>

            {feedback && (
                <div className="px-4 py-3 bg-[#111113] border border-[#FF7A00]/30 rounded-lg text-xs text-neutral-200 flex items-center justify-between">
                    <span>{feedback}</span>
                    <button onClick={() => setFeedback(null)} className="text-neutral-500 hover:text-white text-xs cursor-pointer">Dismiss</button>
                </div>
            )}

            {/* Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by username, email, or code..."
                        className="w-full pl-9 pr-3 py-2 bg-[#0A0A0C] border border-[#1F1F22] rounded-lg text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-[#FF7A00]"
                    />
                </div>
                <div className="flex items-center gap-1.5 bg-[#0A0A0C] border border-[#1A1A1D] rounded-lg p-1">
                    {['', 'PENDING', 'COMPLETED'].map((st) => (
                        <button
                            key={st || 'ALL'}
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                statusFilter === st
                                    ? 'bg-[#1C1C20] text-white'
                                    : 'text-neutral-400 hover:text-white'
                            }`}
                        >
                            {st || 'All'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            <div className="bg-[#0A0A0C] border border-[#1A1A1D] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[#1A1A1D] text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                                <th className="py-3 px-4">Referrer</th>
                                <th className="py-3 px-4">Referred User</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4">Reward</th>
                                <th className="py-3 px-4">Joined</th>
                                <th className="py-3 px-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#161619] text-xs">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-neutral-500">
                                        <Loader2 className="animate-spin mx-auto mb-2 text-[#FF7A00]" size={20} />
                                        Loading referrals...
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-neutral-500">
                                        <Gift className="mx-auto mb-2 text-neutral-600" size={22} />
                                        No referral records found.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((r) => {
                                    const referrer = r.referrerId || {};
                                    const referred = r.referredUserId || {};
                                    return (
                                        <tr key={r._id} className="hover:bg-[#101013] transition-colors">
                                            <td className="py-3.5 px-4">
                                                <p className="font-semibold text-white">{referrer.username || 'Unknown'}</p>
                                                <p className="text-[11px] text-neutral-500 font-mono">{referrer.referralCode || referrer.email || '—'}</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="font-medium text-neutral-200">{referred.username || 'Unknown'}</p>
                                                <p className="text-[11px] text-neutral-500">{referred.email || '—'}</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                                    r.status === 'COMPLETED'
                                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                                }`}>
                                                    {r.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 font-mono font-semibold text-white">
                                                {r.status === 'COMPLETED' ? `$${Number(r.rewardAmount || 0).toFixed(2)}` : '—'}
                                            </td>
                                            <td className="py-3.5 px-4 text-neutral-400 font-mono">
                                                {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                {r.status === 'PENDING' && referred._id ? (
                                                    <button
                                                        onClick={() => handleReevaluate(referred._id)}
                                                        disabled={checkingId === referred._id}
                                                        className="px-2.5 py-1 bg-[#141416] hover:bg-[#1E1E22] border border-[#26262A] rounded-md text-[11px] font-medium text-neutral-200 disabled:opacity-50 cursor-pointer"
                                                    >
                                                        {checkingId === referred._id ? 'Checking...' : 'Evaluate'}
                                                    </button>
                                                ) : (
                                                    <span className="text-neutral-600">—</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function StatBox({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="p-4 bg-[#0A0A0C] border border-[#1A1A1D] rounded-xl space-y-2">
            <div className="flex items-center justify-between text-neutral-500">
                <span className="text-xs font-medium">{label}</span>
                {icon}
            </div>
            <p className="text-2xl font-bold text-white tracking-tight font-mono">{value}</p>
        </div>
    );
}
