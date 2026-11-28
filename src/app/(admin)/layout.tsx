"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    Users,
    Wallet,
    ShieldCheck,
    Settings,
    History,
    ShieldAlert,
    Bell,
    Globe,
    ChevronLeft,
    ChevronRight,
    Menu,
    X,
    Search,
    Gift,
    KeyRound
} from 'lucide-react';

import LogoutButton from '@/components/admin/LogoutButton';
import { adminService } from '@/services/admin.service';

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [platformName, setPlatformName] = useState('SwiftPay');
    const [logoUrl, setLogoUrl] = useState('/logo.png');
    const [searchQuery, setSearchQuery] = useState('');
    const [adminProfile, setAdminProfile] = useState<{ name: string; email: string; initials: string }>({
        name: 'Admin',
        email: '',
        initials: 'AD',
    });
    const [alerts, setAlerts] = useState<{ pendingKyc: number; pendingWithdrawals: number }>({
        pendingKyc: 0,
        pendingWithdrawals: 0,
    });

    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    useEffect(() => {
        // Load branding & live queue counts
        adminService.getSettings().then(res => {
            if (res.success && res.settings) {
                const s = res.settings;
                if (s.platformName) setPlatformName(s.platformName);
                const customLogo = s.logoDashboardUrl || s.logoUrl;
                if (customLogo) setLogoUrl(customLogo);
            }
            if (res.overview) {
                setAlerts({
                    pendingKyc: res.overview.pendingKycReviews || 0,
                    pendingWithdrawals: res.overview.pendingWithdrawals || 0,
                });
            }
        }).catch(() => {});

        // Load actual logged-in admin profile
        fetch('/api/user/profile')
            .then(r => r.ok ? r.json() : null)
            .then(data => {
                const u = data?.user || data;
                if (u?.email) {
                    const name = u.fullName || u.username || 'Admin';
                    const parts = name.trim().split(/\s+/);
                    const initials = parts.length >= 2
                        ? (parts[0][0] + parts[1][0]).toUpperCase()
                        : name.slice(0, 2).toUpperCase();
                    setAdminProfile({ name, email: u.email, initials });
                }
            })
            .catch(() => {});
    }, []);

    const handleGlobalSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const q = searchQuery.trim();
        if (!q) return;
        router.push(`/admin/users?search=${encodeURIComponent(q)}`);
    };

    const totalAlerts = alerts.pendingKyc + alerts.pendingWithdrawals;
    const currentSection = (pathname?.split('/').pop() || 'dashboard').replace(/-/g, ' ');

    return (
        <div className="flex h-screen bg-[#000000] text-[#F3F4F6] overflow-hidden font-sans">

            {/* Mobile Drawer Overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 bg-black/75 backdrop-blur-xs z-40 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#08080A] border-r border-[#1A1A1D] transition-all duration-200 ease-in-out lg:static
                    ${collapsed ? 'w-[72px]' : 'w-60'}
                    ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                `}
            >
                {/* Brand Header */}
                <div className="px-4 border-b border-[#1A1A1D] flex items-center justify-between h-14 shrink-0">
                    <Link href="/admin/dashboard" className="flex items-center gap-2.5 overflow-hidden">
                        <img src={logoUrl} alt={`${platformName} Logo`} className="w-8 h-8 object-contain rounded-lg shrink-0" />
                        {!collapsed && (
                            <div className="min-w-0">
                                <h1 className="text-sm font-bold text-white tracking-tight truncate leading-none">{platformName}</h1>
                                <p className="text-[10px] text-neutral-500 font-medium mt-0.5">Admin Console</p>
                            </div>
                        )}
                    </Link>

                    <button
                        onClick={() => setMobileOpen(false)}
                        className="p-1.5 text-neutral-400 hover:text-white lg:hidden rounded-lg hover:bg-[#141416]"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-0.5 custom-scrollbar">
                    <NavItem
                        href="/admin/dashboard"
                        icon={<LayoutDashboard size={17} />}
                        label="Dashboard"
                        active={pathname === '/admin/dashboard'}
                        collapsed={collapsed}
                    />

                    <SectionLabel label="Users & Growth" collapsed={collapsed} />
                    <NavItem
                        href="/admin/users"
                        icon={<Users size={17} />}
                        label="Users"
                        active={pathname?.startsWith('/admin/users') || false}
                        collapsed={collapsed}
                    />
                    <NavItem
                        href="/admin/kyc"
                        icon={<ShieldCheck size={17} />}
                        label="KYC Queue"
                        badge={alerts.pendingKyc > 0 ? alerts.pendingKyc : undefined}
                        active={pathname?.startsWith('/admin/kyc') || false}
                        collapsed={collapsed}
                    />
                    <NavItem
                        href="/admin/referrals"
                        icon={<Gift size={17} />}
                        label="Referrals"
                        active={pathname?.startsWith('/admin/referrals') || false}
                        collapsed={collapsed}
                    />

                    <SectionLabel label="Finance & Risk" collapsed={collapsed} />
                    <NavItem
                        href="/admin/finance"
                        icon={<Wallet size={17} />}
                        label="Financial Ledger"
                        badge={alerts.pendingWithdrawals > 0 ? alerts.pendingWithdrawals : undefined}
                        active={pathname?.startsWith('/admin/finance') || false}
                        collapsed={collapsed}
                    />
                    <NavItem
                        href="/admin/disputes"
                        icon={<ShieldAlert size={17} />}
                        label="Disputes & Holds"
                        active={pathname?.startsWith('/admin/disputes') || false}
                        collapsed={collapsed}
                    />
                    <NavItem
                        href="/admin/rates"
                        icon={<Globe size={17} />}
                        label="Rates & Currencies"
                        active={pathname?.startsWith('/admin/rates') || false}
                        collapsed={collapsed}
                    />

                    <SectionLabel label="System" collapsed={collapsed} />
                    <NavItem
                        href="/admin/notifications"
                        icon={<Bell size={17} />}
                        label="Notifications"
                        active={pathname?.startsWith('/admin/notifications') || false}
                        collapsed={collapsed}
                    />
                    <NavItem
                        href="/admin/sessions"
                        icon={<KeyRound size={17} />}
                        label="Sessions"
                        active={pathname?.startsWith('/admin/sessions') || false}
                        collapsed={collapsed}
                    />
                    <NavItem
                        href="/admin/audit"
                        icon={<History size={17} />}
                        label="Audit Logs"
                        active={pathname?.startsWith('/admin/audit') || false}
                        collapsed={collapsed}
                    />
                    <NavItem
                        href="/admin/settings"
                        icon={<Settings size={17} />}
                        label="Settings"
                        active={pathname?.startsWith('/admin/settings') || false}
                        collapsed={collapsed}
                    />
                </nav>

                {/* Collapse Toggle */}
                <div className="hidden lg:flex p-2.5 border-t border-[#1A1A1D]">
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="w-full py-2 px-2.5 hover:bg-[#141416] text-neutral-400 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-2 text-xs font-medium cursor-pointer"
                        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        {collapsed ? <ChevronRight size={16} /> : (
                            <>
                                <ChevronLeft size={15} />
                                <span>Collapse</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Logout */}
                <div className="p-2.5 border-t border-[#1A1A1D]">
                    <LogoutButton collapsed={collapsed} />
                </div>
            </aside>

            {/* Main Workspace */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#000000]">

                {/* Clean Enterprise Topbar */}
                <header className="h-14 border-b border-[#1A1A1D] bg-[#08080A]/90 backdrop-blur-md flex items-center justify-between px-4 sm:px-6 z-30 shrink-0">

                    {/* Left: Mobile Menu + Breadcrumb */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="p-2 text-neutral-400 hover:text-white lg:hidden rounded-lg border border-[#1F1F22] bg-[#111113] cursor-pointer"
                        >
                            <Menu size={17} />
                        </button>

                        <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
                            <span className="hidden sm:inline">Admin</span>
                            <span className="hidden sm:inline text-neutral-700">/</span>
                            <span className="text-white font-semibold capitalize">{currentSection}</span>
                        </div>
                    </div>

                    {/* Center: Functional User Quick Search */}
                    <form onSubmit={handleGlobalSearch} className="hidden md:flex relative w-72 lg:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" size={14} />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search users by name, email..."
                            className="w-full pl-9 pr-3 py-1.5 bg-[#000000] border border-[#1F1F22] rounded-lg text-xs text-neutral-200 placeholder:text-neutral-600 focus:outline-none focus:border-[#FF7A00] transition-colors"
                        />
                    </form>

                    {/* Right: Alerts + Admin Identity */}
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="relative p-2 text-neutral-400 hover:text-white rounded-lg border border-[#1F1F22] bg-[#111113] hover:border-[#2E2E32] transition-colors cursor-pointer"
                                title="Pending Actions"
                            >
                                <Bell size={16} />
                                {totalAlerts > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-[#FF7A00] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                        {totalAlerts}
                                    </span>
                                )}
                            </button>

                            {showNotifications && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                                    <div className="absolute right-0 top-full mt-2 w-72 bg-[#0B0B0D] border border-[#1F1F22] rounded-xl shadow-2xl z-50 p-3.5">
                                        <div className="flex items-center justify-between pb-2.5 border-b border-[#1A1A1D]">
                                            <h4 className="text-xs font-semibold text-white">Action Queue</h4>
                                            <span className="text-[11px] font-medium text-neutral-400">{totalAlerts} pending</span>
                                        </div>
                                        <div className="py-2 space-y-1.5">
                                            <Link
                                                href="/admin/kyc"
                                                onClick={() => setShowNotifications(false)}
                                                className="flex items-center justify-between p-2 rounded-lg hover:bg-[#141416] transition-colors"
                                            >
                                                <span className="text-xs text-neutral-300">Pending KYC Reviews</span>
                                                <span className={`text-xs font-mono font-semibold ${alerts.pendingKyc > 0 ? 'text-[#FF7A00]' : 'text-neutral-500'}`}>
                                                    {alerts.pendingKyc}
                                                </span>
                                            </Link>
                                            <Link
                                                href="/admin/finance"
                                                onClick={() => setShowNotifications(false)}
                                                className="flex items-center justify-between p-2 rounded-lg hover:bg-[#141416] transition-colors"
                                            >
                                                <span className="text-xs text-neutral-300">Pending Withdrawals</span>
                                                <span className={`text-xs font-mono font-semibold ${alerts.pendingWithdrawals > 0 ? 'text-[#FF7A00]' : 'text-neutral-500'}`}>
                                                    {alerts.pendingWithdrawals}
                                                </span>
                                            </Link>
                                        </div>
                                        <div className="pt-2 border-t border-[#1A1A1D] text-center">
                                            <Link
                                                href="/admin/audit"
                                                onClick={() => setShowNotifications(false)}
                                                className="text-xs font-medium text-neutral-400 hover:text-[#FF7A00] transition-colors"
                                            >
                                                View Audit Logs
                                            </Link>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="flex items-center gap-2.5 pl-3 border-l border-[#1A1A1D]">
                            <div className="text-right hidden xl:block">
                                <p className="text-xs font-semibold text-white leading-none">{adminProfile.name}</p>
                                {adminProfile.email && (
                                    <p className="text-[11px] text-neutral-500 mt-0.5">{adminProfile.email}</p>
                                )}
                            </div>
                            <div className="w-8 h-8 rounded-lg bg-[#FF7A00]/15 border border-[#FF7A00]/30 text-[#FF7A00] flex items-center justify-center font-bold text-xs">
                                {adminProfile.initials}
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <div className="flex-1 overflow-y-auto p-5 md:p-7 custom-scrollbar">
                    {children}
                </div>
            </main>
        </div>
    );
}

function SectionLabel({ label, collapsed }: { label: string; collapsed: boolean }) {
    return (
        <div className={`pt-5 pb-1.5 px-2.5 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider ${collapsed ? 'text-center px-0' : ''}`}>
            {collapsed ? '—' : label}
        </div>
    );
}

function NavItem({
    href,
    icon,
    label,
    badge,
    active,
    collapsed,
}: {
    href: string;
    icon: React.ReactNode;
    label: string;
    badge?: number;
    active: boolean;
    collapsed: boolean;
}) {
    return (
        <Link
            href={href}
            className={`flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors text-[13px] font-medium
                ${collapsed ? 'justify-center' : ''}
                ${active
                    ? 'bg-[#141416] text-white border border-[#242428]'
                    : 'text-neutral-400 hover:text-white hover:bg-[#111113] border border-transparent'
                }
            `}
            title={collapsed ? label : undefined}
        >
            <span className="flex items-center gap-2.5 min-w-0">
                <span className={`shrink-0 ${active ? 'text-[#FF7A00]' : 'text-neutral-500'}`}>
                    {icon}
                </span>
                {!collapsed && <span className="truncate">{label}</span>}
            </span>
            {!collapsed && badge !== undefined && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#FF7A00]/15 text-[#FF7A00]">
                    {badge}
                </span>
            )}
        </Link>
    );
}
