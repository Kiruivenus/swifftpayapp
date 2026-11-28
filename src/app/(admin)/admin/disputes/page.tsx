"use client";

import React, { useState, useEffect, useCallback } from 'react';
import {
    ShieldAlert,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Search,
    Filter,
    RefreshCcw,
    ChevronLeft,
    ChevronRight,
    Loader2,
    ArrowUpRight,
    ArrowDownRight,
    User,
    Cpu,
    Calendar,
    Wallet,
    Info,
    Check,
    X,
    MessageSquare,
    Undo,
    Eye
} from 'lucide-react';
import { adminService } from '@/services/admin.service';

export default function AdminDisputesPage() {
    // Core States
    const [loading, setLoading] = useState(true);
    const [txLoading, setTxLoading] = useState(true);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [summary, setSummary] = useState({ holdsCount: 0, reversedCount: 0, flaggedCount: 0 });
    
    // Filters & Pagination
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState({
        status: '',
        currency: '',
        page: 1,
        limit: 20
    });
    
    // Overlay / Detail States
    const [selectedTx, setSelectedTx] = useState<any | null>(null);
    const [senderProfile, setSenderProfile] = useState<any | null>(null);
    const [recipientProfile, setRecipientProfile] = useState<any | null>(null);
    const [senderIntel, setSenderIntel] = useState<any | null>(null);
    const [recipientIntel, setRecipientIntel] = useState<any | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    
    // Decision / Confirm Modal States
    const [confirmModal, setConfirmModal] = useState<{
        show: boolean;
        action: 'HOLD' | 'REVERSE' | 'RESOLVE_FAVOR_RECEIVER';
        txId: string;
        amount: string;
        currency: string;
    } | null>(null);
    const [actionReason, setActionReason] = useState('');
    const [processingAction, setProcessingAction] = useState(false);
    const [blockConfirmModal, setBlockConfirmModal] = useState<{
        show: boolean;
        userId: string;
        username: string;
    } | null>(null);

    // Fetch real disputed/flagged transactions directly from MongoDB
    const fetchDisputesList = useCallback(async () => {
        try {
            setTxLoading(true);
            const res = await adminService.getTransactions({
                q: search || undefined,
                page: filters.page,
                limit: filters.limit,
                currency: filters.currency || undefined,
                status: filters.status || undefined,
                disputesOnly: true
            });
            
            setTransactions(res.items || []);
            if (res.summary) {
                setSummary(res.summary);
            }
        } catch (err) {
            console.error('Failed to load disputes ledger:', err);
        } finally {
            setTxLoading(false);
            setLoading(false);
        }
    }, [search, filters]);

    useEffect(() => {
        const timer = setTimeout(() => fetchDisputesList(), 400);
        return () => clearTimeout(timer);
    }, [fetchDisputesList]);

    // Handle selecting a dispute to pull Fraud Intelligence data
    const handleSelectDispute = async (tx: any) => {
        setSelectedTx(tx);
        setSenderProfile(null);
        setRecipientProfile(null);
        setSenderIntel(null);
        setRecipientIntel(null);
        setDetailLoading(true);

        try {
            // Fetch detailed sender & recipient profile intelligence
            if (tx.senderId) {
                const sProfile = await adminService.getUserSummary(tx.senderId).catch(() => null);
                setSenderProfile(sProfile?.user || null);
                
                const sIntel = await adminService.getUserIntelligence(tx.senderId).catch(() => null);
                setSenderIntel(sIntel || null);
            }
            
            if (tx.recipientId) {
                const rProfile = await adminService.getUserSummary(tx.recipientId).catch(() => null);
                setRecipientProfile(rProfile?.user || null);

                const rIntel = await adminService.getUserIntelligence(tx.recipientId).catch(() => null);
                setRecipientIntel(rIntel || null);
            }
        } catch (err) {
            console.error('Failed to fetch profiles or intelligence details:', err);
        } finally {
            setDetailLoading(false);
        }
    };

    // Confirm Resolution Handler
    const triggerConfirmModal = (action: 'HOLD' | 'REVERSE' | 'RESOLVE_FAVOR_RECEIVER', tx: any) => {
        setConfirmModal({
            show: true,
            action,
            txId: tx._id || tx.id,
            amount: tx.amount.toLocaleString(),
            currency: tx.currency
        });
        setActionReason('');
    };

    const processAction = async () => {
        if (!confirmModal) return;
        const { action, txId } = confirmModal;

        if (!actionReason.trim() || actionReason.trim().length < 5) {
            alert('A detailed explanation is required to resolve this dispute (minimum 5 characters).');
            return;
        }

        try {
            setProcessingAction(true);
            const res = await adminService.submitTransactionAction(txId, action, actionReason);
            alert(res.message || 'Dispute action processed successfully.');
            
            // Clean up states
            setConfirmModal(null);
            setSelectedTx(null);
            fetchDisputesList();
        } catch (err: any) {
            alert(err.message || 'Operation failed.');
        } finally {
            setProcessingAction(false);
        }
    };

    const handleBlockUser = async () => {
        if (!blockConfirmModal) return;
        const { userId } = blockConfirmModal;

        try {
            setProcessingAction(true);
            // 1. Mark status as BLOCKED via admin user update API
            await adminService.updateUser(userId, { status: 'BLOCKED' });
            
            // 2. Force logout user sessions to revoke active tokens immediately
            await adminService.forceUserLogout(userId).catch(() => null);
            
            alert('The user account has been successfully BLOCKED and all sessions revoked.');
            setBlockConfirmModal(null);
            
            // Reload transaction profiles
            if (selectedTx) {
                handleSelectDispute(selectedTx);
            }
        } catch (err: any) {
            alert(err.message || 'Failed to complete user block action.');
        } finally {
            setProcessingAction(false);
        }
    };

    // Real DB-backed KPIs
    const { holdsCount, reversedCount, flaggedCount } = summary;

    return (
        <div className="space-y-5 text-zinc-100 font-sans pb-16">
            {/* Compact Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A1A1D] pb-4">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Disputes & Holds</h2>
                    <p className="text-zinc-400 mt-0.5 text-xs sm:text-sm">Inspect flagged transfers, review risk alerts, and resolve holds.</p>
                </div>
                <button 
                    onClick={fetchDisputesList}
                    className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#FF7A00] hover:bg-[#e56c00] text-white font-semibold text-xs rounded-lg transition-colors"
                >
                    <RefreshCcw size={14} />
                    Refresh
                </button>
            </div>

            {/* Compact KPI Strip */}
            <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#0A0A0C] border border-[#1A1A1D] rounded-lg px-3 py-2.5">
                    <span className="text-[11px] font-medium text-zinc-400 block truncate">Held Funds</span>
                    <p className="text-lg font-bold font-mono text-white mt-0.5">{holdsCount}</p>
                </div>
                <div className="bg-[#0A0A0C] border border-[#1A1A1D] rounded-lg px-3 py-2.5">
                    <span className="text-[11px] font-medium text-zinc-400 block truncate">Reversed</span>
                    <p className="text-lg font-bold font-mono text-rose-400 mt-0.5">{reversedCount}</p>
                </div>
                <div className="bg-[#0A0A0C] border border-[#1A1A1D] rounded-lg px-3 py-2.5">
                    <span className="text-[11px] font-medium text-zinc-400 block truncate">Flagged</span>
                    <p className="text-lg font-bold font-mono text-amber-400 mt-0.5">{flaggedCount}</p>
                </div>
            </div>

            {/* Split Screen Layout: Disputes Ledger + Intelligence Panel */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                
                {/* Ledger Panel (Left 2 Columns, flat on canvas) */}
                <div className="xl:col-span-2 flex flex-col space-y-3">
                    {/* Search & Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={14} />
                            <input 
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search TxID or user..."
                                className="w-full pl-9 pr-3 py-2 bg-[#0A0A0C] border border-[#1A1A1D] rounded-lg text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-[#FF7A00]"
                            />
                        </div>
                        
                        <select 
                            value={filters.status}
                            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))}
                            className="bg-[#0A0A0C] border border-[#1A1A1D] text-zinc-200 rounded-lg px-3 py-2 text-xs font-medium outline-none focus:border-[#FF7A00] cursor-pointer"
                        >
                            <option value="">Disputes Queue (All)</option>
                            <option value="HOLD">Held</option>
                            <option value="ESCALATED">Escalated</option>
                            <option value="REVERSED">Reversed</option>
                            <option value="SUCCESS">Success (Released)</option>
                        </select>

                        <select 
                            value={filters.currency}
                            onChange={(e) => setFilters(prev => ({ ...prev, currency: e.target.value, page: 1 }))}
                            className="bg-[#0A0A0C] border border-[#1A1A1D] text-zinc-200 rounded-lg px-3 py-2 text-xs font-medium outline-none focus:border-[#FF7A00] cursor-pointer"
                        >
                            <option value="">All Currencies</option>
                            <option value="KES">KES</option>
                            <option value="USDT">USDT</option>
                        </select>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto border-t border-b border-[#1A1A1D]">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider border-b border-[#1A1A1D]">
                                    <th className="py-3 pr-4">Tx ID</th>
                                    <th className="py-3 px-4">Parties</th>
                                    <th className="py-3 px-4">Amount</th>
                                    <th className="py-3 px-4">Reason</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 pl-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1A1A1D]">
                                {txLoading ? (
                                    <tr>
                                        <td colSpan={6} className="py-16 text-center">
                                            <Loader2 className="animate-spin text-[#FF7A00] mx-auto" size={24} />
                                        </td>
                                    </tr>
                                ) : transactions.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-16 text-center text-zinc-500 text-xs">
                                            No disputed or flagged transactions found.
                                        </td>
                                    </tr>
                                ) : transactions.map(tx => {
                                    const senderName = tx.userId?.username || 'Unknown';
                                    const receiverName = tx.recipientUsername || tx.recipientId || 'N/A';
                                    
                                    return (
                                        <tr key={tx._id} className={`hover:bg-white/[0.02] transition-colors ${selectedTx?._id === tx._id ? 'bg-[#FF7A00]/[0.05]' : ''}`}>
                                            <td className="py-3 pr-4">
                                                <p className="text-xs font-semibold text-white font-mono">{tx._id.slice(-10)}</p>
                                                <p className="text-[11px] text-zinc-500 font-mono">{new Date(tx.createdAt).toLocaleDateString()}</p>
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="text-xs font-medium text-white">{senderName}</p>
                                                <p className="text-[11px] text-zinc-500">To: {receiverName}</p>
                                            </td>
                                            <td className="py-3 px-4 font-mono text-xs font-semibold text-white whitespace-nowrap">
                                                {tx.currency} {tx.amount?.toLocaleString()}
                                            </td>
                                            <td className="py-3 px-4 max-w-[180px] truncate text-xs text-zinc-400">
                                                {tx.flagReason || tx.description || 'N/A'}
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase border
                                                    ${tx.status === 'SUCCESS' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                                                      tx.status === 'HOLD' ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' :
                                                      tx.status === 'ESCALATED' ? 'text-purple-400 bg-purple-500/10 border-purple-500/20' :
                                                      tx.status === 'REVERSED' ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' :
                                                      'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'}
                                                `}>
                                                    {tx.status}
                                                </span>
                                            </td>
                                            <td className="py-3 pl-4 text-right">
                                                <button 
                                                    onClick={() => handleSelectDispute(tx)}
                                                    className="px-3 py-1.5 bg-[#0A0A0C] hover:bg-white/[0.04] text-zinc-200 hover:text-white border border-[#1A1A1D] text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1"
                                                >
                                                    <Eye size={12} />
                                                    Inspect
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Flat List (No horizontal cutoff!) */}
                    <div className="block md:hidden divide-y divide-[#1A1A1D] border-t border-b border-[#1A1A1D]">
                        {txLoading ? (
                            <div className="py-12 text-center">
                                <Loader2 className="animate-spin text-[#FF7A00] mx-auto" size={24} />
                            </div>
                        ) : transactions.length === 0 ? (
                            <div className="py-12 text-center text-zinc-500 text-xs">
                                No disputed or flagged transactions found.
                            </div>
                        ) : transactions.map(tx => {
                            const senderName = tx.userId?.username || 'Unknown';
                            const receiverName = tx.recipientUsername || tx.recipientId || 'N/A';
                            return (
                                <div key={tx._id} className={`py-3.5 space-y-2 ${selectedTx?._id === tx._id ? 'bg-[#FF7A00]/[0.04]' : ''}`}>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-mono font-semibold text-white">{tx._id.slice(-10)}</span>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border
                                            ${tx.status === 'SUCCESS' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                                              tx.status === 'HOLD' ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' :
                                              tx.status === 'ESCALATED' ? 'text-purple-400 bg-purple-500/10 border-purple-500/20' :
                                              tx.status === 'REVERSED' ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' :
                                              'text-zinc-400 bg-zinc-500/10 border-zinc-500/20'}
                                        `}>
                                            {tx.status}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="text-zinc-300 truncate">{senderName} → {receiverName}</span>
                                        <span className="font-mono font-semibold text-white shrink-0">{tx.currency} {tx.amount?.toLocaleString()}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] text-zinc-500 truncate">{tx.flagReason || tx.description || new Date(tx.createdAt).toLocaleDateString()}</span>
                                        <button
                                            onClick={() => handleSelectDispute(tx)}
                                            className="px-3 py-1 bg-[#FF7A00] text-white text-xs font-medium rounded-lg shrink-0"
                                        >
                                            Inspect
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Fraud Intelligence Console (Right 1 Column) */}
                <div className="bg-[#0A0A0A]/80 border border-[#1F1F1F] rounded-xl p-6 backdrop-blur-md shadow-2xl flex flex-col justify-between min-h-[600px]">
                    {!selectedTx ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-20 text-slate-500">
                            <ShieldAlert className="text-slate-700 mb-3" size={40} />
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Dispute Console Idle</p>
                            <p className="text-[11px] mt-1.5 text-slate-600 max-w-[200px] leading-relaxed">Select a flagged transaction from the ledger to load fraud intelligence profiles.</p>
                        </div>
                    ) : detailLoading ? (
                        <div className="flex-1 flex items-center justify-center">
                            <Loader2 className="animate-spin text-[#FF6B00]" size={32} />
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col justify-between h-full space-y-6">
                            
                            {/* Intelligence Data Cards */}
                            <div className="space-y-6 overflow-y-auto max-h-[500px] pr-1 custom-scrollbar">
                                <div>
                                    <div className="flex justify-between items-start">
                                        <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                            Dispute Intelligence Context
                                        </h3>
                                        <span className="text-[9px] font-bold font-mono text-slate-400">{selectedTx._id.slice(-10)}</span>
                                    </div>
                                    <div className="mt-3 p-3.5 bg-[#000000] border border-[#1F1F1F] rounded-lg space-y-2 text-xs">
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Disputed Amount</span>
                                            <span className="font-bold text-white font-mono">{selectedTx.currency} {selectedTx.amount.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Timestamp</span>
                                            <span className="text-slate-300 font-mono">{new Date(selectedTx.createdAt).toLocaleString()}</span>
                                        </div>
                                        <div className="pt-2 border-t border-white/[0.03] text-slate-400">
                                            <span className="font-bold text-[10px] uppercase text-rose-400 block mb-1">Disputed Statement:</span>
                                            <p className="text-[11px] leading-relaxed italic">"{selectedTx.flagReason || selectedTx.description || 'No reason specified'}"</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Scam Heuristics & Risk Analysis Panel */}
                                {(() => {
                                    const senderRiskScore = senderIntel?.securitySummary?.riskScore || 0;
                                    const recipientRiskScore = recipientIntel?.securitySummary?.riskScore || 0;
                                    const hasWarnings = 
                                        (recipientIntel?.accountAgeDays !== undefined && recipientIntel.accountAgeDays < 15) ||
                                        (recipientIntel?.scamReportsReceivedCount !== undefined && recipientIntel.scamReportsReceivedCount > 0) ||
                                        (recipientIntel?.averageTransferSizeKES !== undefined && recipientIntel.averageTransferSizeKES > 0 && selectedTx.currency === 'KES' && selectedTx.amount > recipientIntel.averageTransferSizeKES * 5) ||
                                        (senderIntel?.reportedScamsCount !== undefined && senderIntel.reportedScamsCount > 5) ||
                                        ((senderIntel?.deviceMismatches || 0) > 0 || (recipientIntel?.deviceMismatches || 0) > 0);

                                    return (
                                        <div className="space-y-2">
                                            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                                                <ShieldAlert size={12} className="text-[#FF6B00]" />
                                                Scam Heuristics & Risk Analysis
                                            </h4>
                                            <div className="p-3.5 bg-[#000000] border border-[#1F1F1F] rounded-lg space-y-3 text-xs">
                                                {/* Risk Scores Grid */}
                                                <div className="grid grid-cols-2 gap-2 text-center">
                                                    <div className="p-2.5 bg-white/[0.01] border border-[#1F1F1F] rounded-xl">
                                                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Sender Risk</span>
                                                        <span className={`text-base font-black block mt-1 ${
                                                            senderRiskScore > 75 ? 'text-rose-500' :
                                                            senderRiskScore > 45 ? 'text-orange-500' :
                                                            senderRiskScore > 25 ? 'text-amber-500' :
                                                            'text-emerald-500'
                                                        }`}>{senderRiskScore}/100</span>
                                                        <span className="text-[9px] font-bold text-slate-400 capitalize">
                                                            {senderRiskScore > 75 ? 'Critical' :
                                                             senderRiskScore > 45 ? 'High' :
                                                             senderRiskScore > 25 ? 'Medium' :
                                                             'Low'}
                                                        </span>
                                                    </div>
                                                    <div className="p-2.5 bg-white/[0.01] border border-[#1F1F1F] rounded-xl">
                                                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Recipient Risk</span>
                                                        <span className={`text-base font-black block mt-1 ${
                                                            recipientRiskScore > 75 ? 'text-rose-500' :
                                                            recipientRiskScore > 45 ? 'text-orange-500' :
                                                            recipientRiskScore > 25 ? 'text-amber-500' :
                                                            'text-emerald-500'
                                                        }`}>{recipientRiskScore}/100</span>
                                                        <span className="text-[9px] font-bold text-slate-400 capitalize">
                                                            {recipientRiskScore > 75 ? 'Critical' :
                                                             recipientRiskScore > 45 ? 'High' :
                                                             recipientRiskScore > 25 ? 'Medium' :
                                                             'Low'}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Dynamic Alerts List */}
                                                {hasWarnings ? (
                                                    <div className="pt-2 border-t border-white/[0.03] space-y-2 text-left">
                                                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-widest block">Active Risk Flags:</span>
                                                        
                                                        {recipientIntel?.accountAgeDays !== undefined && recipientIntel.accountAgeDays < 15 && (
                                                            <div className="flex items-start gap-1.5 text-[10px] text-amber-400 font-medium">
                                                                <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                                                                <span>New Recipient: Account active only {recipientIntel.accountAgeDays} days. High money mule risk.</span>
                                                            </div>
                                                        )}

                                                        {recipientIntel?.scamReportsReceivedCount !== undefined && recipientIntel.scamReportsReceivedCount > 0 && (
                                                            <div className="flex items-start gap-1.5 text-[10px] text-rose-400 font-bold">
                                                                <ShieldAlert size={12} className="mt-0.5 shrink-0" />
                                                                <span>Serial Defendant: {recipientIntel.scamReportsReceivedCount} active scam disputes filed against them.</span>
                                                            </div>
                                                        )}

                                                        {recipientIntel?.averageTransferSizeKES !== undefined && recipientIntel.averageTransferSizeKES > 0 && selectedTx.currency === 'KES' && selectedTx.amount > recipientIntel.averageTransferSizeKES * 5 && (
                                                            <div className="flex items-start gap-1.5 text-[10px] text-amber-400 font-medium">
                                                                <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                                                                <span>Anomalous Value: Transfer size is 5x larger than recipient's average transfer size ({Math.round(recipientIntel.averageTransferSizeKES).toLocaleString()} KES).</span>
                                                            </div>
                                                        )}

                                                        {senderIntel?.reportedScamsCount !== undefined && senderIntel.reportedScamsCount > 5 && (
                                                            <div className="flex items-start gap-1.5 text-[10px] text-purple-400 font-medium">
                                                                <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                                                                <span>Dispute Abuse: Sender has filed {senderIntel.reportedScamsCount} disputes. Check for first-party fraud.</span>
                                                            </div>
                                                        )}

                                                        {((senderIntel?.deviceMismatches || 0) > 0 || (recipientIntel?.deviceMismatches || 0) > 0) && (
                                                            <div className="flex items-start gap-1.5 text-[10px] text-orange-400 font-medium">
                                                                <Cpu size={12} className="mt-0.5 shrink-0" />
                                                                <span>Session Mismatch: Multiple active or untrusted device sessions detected.</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="pt-2 border-t border-white/[0.03] text-center text-slate-500 text-[9px] font-bold uppercase tracking-wider py-1">
                                                        No high-confidence risk flags triggered
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}

                                {/* Sender Profile */}
                                <div className="space-y-2">
                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Sender Profile (Plaintiff)</h4>
                                    <div className="p-3.5 bg-[#000000] border border-[#1F1F1F] rounded-lg space-y-2.5 text-xs">
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-white capitalize">{senderProfile?.username || 'Unknown'}</span>
                                            <span className={`text-[8px] px-1.5 py-0.5 rounded font-black tracking-widest uppercase border ${
                                                senderProfile?.kycStatus === 'APPROVED' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-slate-500 bg-slate-500/10 border-slate-500/20'
                                            }`}>
                                                KYC {senderProfile?.kycStatus || 'N/A'}
                                            </span>
                                        </div>
                                        <div className="space-y-1 text-[11px] text-slate-400 font-mono">
                                            <p>{senderProfile?.email}</p>
                                            <p>{senderProfile?.phone || 'No phone registered'}</p>
                                        </div>
                                        {senderIntel && (
                                            <div className="pt-2 border-t border-white/[0.03] grid grid-cols-2 gap-2 text-[10px]">
                                                <div>
                                                    <span className="text-slate-500 block">Total Volume</span>
                                                    <span className="font-bold text-slate-300">KES {Math.round(senderIntel.totalTransferVolumeKES || 0).toLocaleString()}</span>
                                                </div>
                                                <div>
                                                    <span className="text-slate-500 block">Disputes Filed</span>
                                                    <span className="font-bold text-slate-300">{senderIntel.reportedScamsCount || 0} disputes</span>
                                                </div>
                                                <div className="col-span-2 mt-1 pt-1 border-t border-white/[0.01] flex justify-between text-[9px] text-slate-500 font-mono">
                                                    <span>Account Age: {senderIntel.accountAgeDays || 0} days</span>
                                                    <span>24h Velocity: {senderIntel.recentVelocity24h || 0} txs</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Recipient Profile */}
                                <div className="space-y-2">
                                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Recipient Profile (Defendant)</h4>
                                    <div className="p-3.5 bg-[#000000] border border-[#1F1F1F] rounded-lg space-y-2.5 text-xs">
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-white capitalize">{recipientProfile?.username || 'Unknown'}</span>
                                            <span className={`text-[8px] px-1.5 py-0.5 rounded font-black tracking-widest uppercase border ${
                                                recipientProfile?.kycStatus === 'APPROVED' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-slate-500 bg-slate-500/10 border-slate-500/20'
                                            }`}>
                                                KYC {recipientProfile?.kycStatus || 'N/A'}
                                            </span>
                                        </div>
                                        <div className="space-y-1 text-[11px] text-slate-400 font-mono">
                                            <p>{recipientProfile?.email}</p>
                                            <p>{recipientProfile?.phone || 'No phone registered'}</p>
                                        </div>
                                        {recipientIntel && (
                                            <div className="pt-2 border-t border-white/[0.03] grid grid-cols-2 gap-2 text-[10px]">
                                                <div>
                                                    <span className="text-slate-500 block">Recipient Balance</span>
                                                    <span className="font-bold text-emerald-400">KES {Math.round(recipientProfile?.kesBalance || 0).toLocaleString()}</span>
                                                </div>
                                                <div>
                                                    <span className="text-slate-500 block">Avg. Transfer Size</span>
                                                    <span className="font-bold text-slate-300">KES {Math.round(recipientIntel.averageTransferSizeKES || 0).toLocaleString()}</span>
                                                </div>
                                                <div className="col-span-2 mt-1 pt-1 border-t border-white/[0.01] flex justify-between text-[9px] text-slate-500 font-mono">
                                                    <span>Account Age: {recipientIntel.accountAgeDays || 0} days</span>
                                                    <span>Disputes Against: {recipientIntel.scamReportsReceivedCount || 0}</span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Block Action Button */}
                                        {recipientProfile && recipientProfile.status !== 'BLOCKED' ? (
                                            <button
                                                onClick={() => setBlockConfirmModal({
                                                    show: true,
                                                    userId: recipientProfile._id || recipientProfile.id,
                                                    username: recipientProfile.username || 'Unknown'
                                                })}
                                                className="w-full mt-2.5 py-2 bg-rose-955/20 hover:bg-rose-900/40 border border-rose-500/20 hover:border-rose-500/50 text-rose-400 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                                            >
                                                <XCircle size={12} />
                                                Block Recipient Account
                                            </button>
                                        ) : recipientProfile && recipientProfile.status === 'BLOCKED' ? (
                                            <div className="w-full mt-2.5 py-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-center text-[10px] font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-1.5">
                                                <XCircle size={12} />
                                                Recipient Account Blocked
                                            </div>
                                        ) : null}
                                    </div>
                                </div>

                                {/* Device & IP context */}
                                {selectedTx.metadata && (
                                    <div className="space-y-2 font-mono text-[10px]">
                                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest font-sans">Request Context (Device / IP)</h4>
                                        <div className="p-3 bg-[#000000] border border-[#1F1F1F] rounded-lg space-y-1.5">
                                            <p className="truncate"><span className="text-slate-500">IP Address:</span> {selectedTx.metadata.ip || '127.0.0.1'}</p>
                                            <p className="truncate"><span className="text-slate-500">Client Agent:</span> {selectedTx.metadata.userAgent || 'Unknown Mobile App'}</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Resolution Buttons */}
                            <div className="pt-6 border-t border-[#1F1F1F] space-y-3">
                                {selectedTx.status === 'HOLD' ? (
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => triggerConfirmModal('REVERSE', selectedTx)}
                                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md"
                                        >
                                            <Undo size={12} />
                                            Refund Sender
                                        </button>
                                        <button 
                                            onClick={() => triggerConfirmModal('RESOLVE_FAVOR_RECEIVER', selectedTx)}
                                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md"
                                        >
                                            <CheckCircle2 size={12} />
                                            Release Hold
                                        </button>
                                    </div>
                                ) : (
                                    <div className="p-3.5 bg-slate-500/5 border border-slate-500/10 rounded-lg text-center">
                                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1">Resolution Status</span>
                                        <p className="text-xs font-bold text-slate-300">This dispute has already been resolved / {selectedTx.status}.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Decision Confirmation Modal Overlay */}
            {confirmModal && (
                <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-[#0A0A0A] border border-[#1A233A] rounded-xl max-w-md w-full p-6 space-y-6 shadow-2xl">
                        <div className="text-left">
                            <h3 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
                                <AlertTriangle className="text-[#FF6B00]" size={20} />
                                Confirm Resolution Action
                            </h3>
                            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                                You are resolving dispute transaction <span className="font-mono text-white font-bold">{confirmModal.txId.slice(-8)}</span>. 
                                Action: <span className="font-bold text-white bg-white/5 px-2 py-0.5 rounded tracking-wider">{confirmModal.action}</span>
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                Enter explanation reason for audit logs:
                            </div>
                            <textarea 
                                value={actionReason}
                                onChange={(e) => setActionReason(e.target.value)}
                                placeholder="Describe the fraud audit decision or scam evaluation logic (minimum 5 characters)..."
                                className="w-full bg-[#000000] border border-[#1F1F1F] rounded-lg p-4 text-xs text-slate-200 focus:outline-none focus:border-[#FF6B00] min-h-[100px]"
                                disabled={processingAction}
                            />
                        </div>

                        <div className="flex gap-3 justify-end pt-2">
                            <button
                                onClick={() => setConfirmModal(null)}
                                className="px-4 py-2 bg-transparent hover:bg-white/5 border border-white/10 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
                                disabled={processingAction}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={processAction}
                                className={`px-6 py-2 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-1.5 ${
                                    confirmModal.action === 'REVERSE' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                                }`}
                                disabled={processingAction}
                            >
                                {processingAction ? (
                                    <Loader2 className="animate-spin" size={12} />
                                ) : (
                                    'Submit Decision'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Block User Confirmation Modal Overlay */}
            {blockConfirmModal && (
                <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-[#0A0A0A] border border-[#1A233A] rounded-xl max-w-md w-full p-6 space-y-6 shadow-2xl">
                        <div className="text-left">
                            <h3 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
                                <AlertTriangle className="text-rose-500" size={20} />
                                Confirm Permanent Block
                            </h3>
                            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                                You are about to block user account <span className="font-mono text-white font-bold">{blockConfirmModal.username}</span>.
                                This will restrict them from depositing, withdrawing, or transferring any funds, and terminate all active login sessions immediately.
                            </p>
                        </div>

                        <div className="flex gap-3 justify-end pt-2">
                            <button
                                onClick={() => setBlockConfirmModal(null)}
                                className="px-4 py-2 bg-transparent hover:bg-white/5 border border-white/10 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
                                disabled={processingAction}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleBlockUser}
                                className="px-6 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-1.5"
                                disabled={processingAction}
                            >
                                {processingAction ? (
                                    <Loader2 className="animate-spin" size={12} />
                                ) : (
                                    'Block User'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Sub-components
function KpiTile({ label, value, subtext, icon }: { label: string; value: string; subtext: string; icon: React.ReactNode }) {
    return (
        <div className="bg-[#0A0A0A]/80 border border-[#1F1F1F] rounded-xl p-6 backdrop-blur-md shadow-lg flex justify-between items-start">
            <div className="space-y-1">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">{label}</span>
                <span className="text-2xl font-black text-white block">{value}</span>
                <span className="text-[10px] text-slate-400 font-medium block">{subtext}</span>
            </div>
            <div className="p-2 bg-white/[0.02] border border-white/5 rounded-xl">
                {icon}
            </div>
        </div>
    );
}

function TreasuryRow({ label, value, highlight = false, sub = false }: { label: string; value: string; highlight?: boolean; sub?: boolean }) {
    return (
        <div className={`flex justify-between py-2.5 border-b border-[#1F1F1F]/40 ${highlight ? 'text-white font-bold' : 'text-slate-400'}`}>
            <span className={`font-sans ${sub ? 'pl-4 text-slate-500' : ''}`}>{label}</span>
            <span className={highlight ? 'text-[#FF6B00]' : 'text-white'}>{value}</span>
        </div>
    );
}

function WithdrawalDetailRow({ label, value, isHighlight = false, isMonospace = false }: { label: string; value: string; isHighlight?: boolean; isMonospace?: boolean }) {
    return (
        <div className="flex justify-between py-1 text-[11px]">
            <span className="text-slate-500">{label}</span>
            <span className={`${isHighlight ? 'text-[#FF6B00] font-bold' : 'text-slate-300'} ${isMonospace ? 'font-mono' : ''}`}>{value}</span>
        </div>
    );
}
