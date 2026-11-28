"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import {
    Mail,
    Lock,
    ArrowRight,
    ShieldCheck,
    AlertCircle,
    Smartphone,
    Loader2,
    Eye,
    EyeOff,
    Zap
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [show2FA, setShow2FA] = useState(false);
    const [twoFactorCode, setTwoFactorCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();

            if (data.status === '2FA_REQUIRED') {
                setShow2FA(true);
                setLoading(false);
                return;
            }

            if (data.token) {
                const userRole = (data.role || '').toLowerCase();
                if (userRole === 'admin' || userRole === 'superadmin' || userRole === 'manager') {
                    window.location.href = '/admin/dashboard';
                } else {
                    window.location.href = '/mobile-only';
                }
            } else {
                setError(data.message || 'Invalid credentials');
                setLoading(false);
            }
        } catch (err) {
            setError('Something went wrong. Please try again.');
            setLoading(false);
        }
    };

    const handleVerify2FA = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/auth/verify-2fa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    code: twoFactorCode,
                    deviceInfo: {
                        name: typeof window !== 'undefined' ? navigator.userAgent : 'Web Browser',
                        platform: typeof window !== 'undefined' ? navigator.platform : 'Web'
                    }
                }),
            });

            const data = await res.json();
            if (data.ok) {
                const userRole = (data.role || '').toLowerCase();
                if (userRole === 'admin' || userRole === 'superadmin' || userRole === 'manager') {
                    window.location.href = '/admin/dashboard';
                } else {
                    window.location.href = '/mobile-only';
                }
            } else {
                setError(data.message || 'Invalid 2FA code');
                setLoading(false);
            }
        } catch (err) {
            setError('2FA verification failed');
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#000000] text-[#F3F4F6] flex flex-col lg:flex-row relative font-sans selection:bg-[#FF6B00]/30">
            
            {/* Split Left Column: Independent Scrollable Brand Panel */}
            <aside className="hidden lg:flex lg:w-[44%] xl:w-[42%] lg:h-screen lg:overflow-y-auto custom-scrollbar bg-[#050505] p-12 xl:p-16 flex-col justify-between gap-12 border-r border-[#1A1A1A] relative shrink-0">
                {/* Ambient lights */}
                <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#FF6B00]/10 blur-3xl rounded-full pointer-events-none" />
                <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#FF6B00]/5 blur-3xl rounded-full pointer-events-none" />

                {/* Branding Logo */}
                <Link href="/" className="flex items-center gap-3 relative z-10 w-fit">
                    <img src="/logo.png" alt="SwiftPay Logo" className="w-10 h-10 object-contain rounded-xl shadow-lg shadow-[#FF6B00]/15" />
                    <span className="text-xl font-extrabold tracking-tight text-white">SwiftPay</span>
                </Link>

                {/* Promotional Value Text */}
                <div className="space-y-6 max-w-md my-auto relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/25 text-[#FF7A00] text-[11px] font-bold tracking-wide">
                        <Zap size={12} />
                        <span>Instant Multi-Currency Wallet</span>
                    </div>
                    <h2 className="text-4xl xl:text-[42px] font-extrabold tracking-tight text-white leading-[1.12]">
                        The fastest way to <span className="text-[#FF6B00]">move money</span> across Africa.
                    </h2>
                    <p className="text-neutral-400 text-sm xl:text-[15px] leading-relaxed font-normal">
                        Send, receive, convert and spend KES, USD and USDT from one secure financial platform built for modern African businesses, creators, and remote teams.
                    </p>
                </div>

                {/* Trust Indicators */}
                <div className="space-y-3 border-t border-[#1A1A1A] pt-8 text-[11px] font-semibold text-neutral-500 uppercase tracking-widest relative z-10">
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Bank-Level Security</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Encrypted Authentication</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Instant Settlements</span>
                    </div>
                </div>
            </aside>

            {/* Split Right Column: Independent Scrollable Form Area (Cardless) */}
            <main className="w-full lg:w-[56%] xl:w-[58%] min-h-screen lg:h-screen lg:overflow-y-auto custom-scrollbar flex flex-col bg-[#000000] relative">
                
                {/* Mobile Header */}
                <header className="sticky top-0 flex lg:hidden items-center justify-between w-full h-16 px-5 bg-[#000000]/85 backdrop-blur-xl border-b border-[#1A1A1A] z-40 shrink-0">
                    <Link href="/" className="flex items-center gap-2.5">
                        <img src="/logo.png" alt="SwiftPay Logo" className="w-8 h-8 object-contain rounded-xl" />
                        <span className="text-lg font-extrabold tracking-tight text-white">SwiftPay</span>
                    </Link>
                    <Link href="/register" className="text-xs font-bold text-[#FF7A00] hover:text-orange-400 bg-[#121212] px-3.5 py-2 rounded-xl border border-[#222222] transition-colors">
                        Create Account
                    </Link>
                </header>

                {/* Desktop Top Bar */}
                <div className="hidden lg:flex justify-end items-center px-10 pt-8 shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-neutral-500 font-medium">Don&apos;t have an account?</span>
                        <Link href="/register" className="text-xs font-bold text-[#FF7A00] hover:text-orange-400 transition-colors bg-[#0E0E10] px-4 py-2 rounded-xl border border-[#222222] hover:border-[#FF6B00]/40">
                            Create Account
                        </Link>
                    </div>
                </div>

                {/* Cardless Centered Form */}
                <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-10 lg:py-12">
                    <div className="w-full max-w-[420px] space-y-7">
                        
                        {/* Heading */}
                        <div className="space-y-2 text-center lg:text-left">
                            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Welcome back</h1>
                            <p className="text-neutral-400 text-sm">Sign in to your SwiftPay account to continue</p>
                        </div>

                        {error && (
                            <div className="p-4 bg-rose-500/10 border border-rose-500/25 rounded-xl flex items-center gap-3 text-rose-400 text-xs font-semibold animate-in fade-in zoom-in-95">
                                <AlertCircle size={18} className="shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        {!show2FA ? (
                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div className="space-y-4">
                                    
                                    {/* Email Address */}
                                    <div className="space-y-2 text-left">
                                        <label className="text-xs font-semibold text-neutral-300 pl-0.5">Email address</label>
                                        <div className="relative group">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-[#FF7A00] transition-colors" size={18} />
                                            <input
                                                type="email"
                                                placeholder="name@example.com"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full pl-11 pr-4 py-3.5 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-medium text-sm"
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Password Field */}
                                    <div className="space-y-2 text-left">
                                        <div className="flex items-center justify-between pl-0.5">
                                            <label className="text-xs font-semibold text-neutral-300">Password</label>
                                            <Link href="/forgot-password" className="text-xs font-semibold text-[#FF7A00] hover:text-orange-400 transition-colors">
                                                Forgot password?
                                            </Link>
                                        </div>
                                        <div className="relative group">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-[#FF7A00] transition-colors" size={18} />
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                placeholder="••••••••"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                className="w-full pl-11 pr-11 py-3.5 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-medium text-sm"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition-colors"
                                            >
                                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                    </div>

                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-3.5 mt-2 bg-gradient-to-r from-[#FF6B00] to-[#FF8500] hover:brightness-110 disabled:opacity-50 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B00]/20 transition-all active:scale-[0.99] cursor-pointer"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="animate-spin" size={18} />
                                            <span>Signing in...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Sign In</span>
                                            <ArrowRight size={18} />
                                        </>
                                    )}
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleVerify2FA} className="space-y-6">
                                <div className="space-y-2 text-center lg:text-left">
                                    <div className="w-12 h-12 bg-[#FF6B00]/10 rounded-2xl flex items-center justify-center mx-auto lg:mx-0 mb-3 border border-[#FF6B00]/25">
                                        <Smartphone size={24} className="text-[#FF7A00]" />
                                    </div>
                                    <h3 className="font-bold text-white text-lg">Two-Factor Verification</h3>
                                    <p className="text-neutral-400 text-sm leading-relaxed">
                                        Enter the 6-digit code sent to your email to verify this device.
                                    </p>
                                </div>

                                <input
                                    type="text"
                                    maxLength={6}
                                    placeholder="000000"
                                    value={twoFactorCode}
                                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                                    className="w-full px-4 py-4 bg-[#0B0B0C] border border-[#222222] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-700 focus:outline-none transition-all font-mono font-bold text-2xl tracking-[0.5em] text-center"
                                    required
                                />

                                <button
                                    type="submit"
                                    disabled={loading || twoFactorCode.length !== 6}
                                    className="w-full py-3.5 bg-gradient-to-r from-[#FF6B00] to-[#FF8500] hover:brightness-110 disabled:opacity-40 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B00]/20 transition-all cursor-pointer"
                                >
                                    {loading ? <Loader2 className="animate-spin" size={18} /> : 'Verify & Continue'}
                                </button>

                                <button type="button" onClick={() => setShow2FA(false)} className="w-full text-neutral-400 text-xs font-semibold hover:text-white transition-colors">
                                    Back to Login
                                </button>
                            </form>
                        )}

                        {/* Mobile Switch Link */}
                        <p className="text-center text-sm text-neutral-500 font-medium lg:hidden pt-2">
                            Don&apos;t have an account? <Link href="/register" className="text-[#FF7A00] hover:text-orange-400 font-bold transition-colors">Create account</Link>
                        </p>

                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-5 text-center text-[10px] text-neutral-600 font-medium font-mono uppercase tracking-widest shrink-0">
                    SwiftPay Security Protocol v1.2
                </div>
            </main>
        </div>
    );
}
