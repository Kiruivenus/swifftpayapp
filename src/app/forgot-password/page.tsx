'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowRight, Loader2, AlertCircle, CheckCircle2, ShieldCheck, ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            const data = await res.json();
            if (data.ok) {
                setSuccess(true);
            } else {
                setError(data.message || 'Something went wrong');
            }
        } catch (err) {
            setError('Failed to request password reset. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#000000] text-[#F3F4F6] flex flex-col lg:flex-row relative font-sans selection:bg-[#FF6B00]/30">

            {/* Split Left Column: Independent Scrollable Brand Panel */}
            <aside className="hidden lg:flex lg:w-[44%] xl:w-[42%] lg:h-screen lg:overflow-y-auto custom-scrollbar bg-[#050505] p-12 xl:p-16 flex-col justify-between gap-12 border-r border-[#1A1A1A] relative shrink-0">
                <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#FF6B00]/10 blur-3xl rounded-full pointer-events-none" />
                <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#FF6B00]/5 blur-3xl rounded-full pointer-events-none" />

                <Link href="/" className="flex items-center gap-3 relative z-10 w-fit">
                    <img src="/logo.png" alt="SwiftPay Logo" className="w-10 h-10 object-contain rounded-xl shadow-lg shadow-[#FF6B00]/15" />
                    <span className="text-xl font-extrabold tracking-tight text-white">SwiftPay</span>
                </Link>

                <div className="space-y-6 max-w-md my-auto relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/25 text-[#FF7A00] text-[11px] font-bold tracking-wide">
                        <ShieldCheck size={12} />
                        <span>Protected Account Recovery</span>
                    </div>
                    <h2 className="text-4xl xl:text-[42px] font-extrabold tracking-tight text-white leading-[1.12]">
                        Recover your <span className="text-[#FF6B00]">wallet access</span> safely.
                    </h2>
                    <p className="text-neutral-400 text-sm xl:text-[15px] leading-relaxed font-normal">
                        We verify your identity with a time-limited 6-digit code sent directly to your registered email address so your funds stay protected.
                    </p>
                </div>

                <div className="space-y-3 border-t border-[#1A1A1A] pt-8 text-[11px] font-semibold text-neutral-500 uppercase tracking-widest relative z-10">
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>One-Time Email Verification</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Zero-Knowledge Password Hashing</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Instant Session Protection</span>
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
                    <Link href="/login" className="text-xs font-bold text-[#FF7A00] hover:text-orange-400 bg-[#121212] px-3.5 py-2 rounded-xl border border-[#222222] transition-colors">
                        Sign In
                    </Link>
                </header>

                {/* Desktop Top Bar */}
                <div className="hidden lg:flex justify-between items-center px-10 pt-8 shrink-0">
                    <Link href="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors">
                        <ArrowLeft size={15} />
                        <span>Back to Sign In</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-neutral-500 font-medium">Remembered it?</span>
                        <Link href="/login" className="text-xs font-bold text-[#FF7A00] hover:text-orange-400 transition-colors bg-[#0E0E10] px-4 py-2 rounded-xl border border-[#222222] hover:border-[#FF6B00]/40">
                            Sign In
                        </Link>
                    </div>
                </div>

                {/* Cardless Centered Form */}
                <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-10 lg:py-12">
                    <div className="w-full max-w-[420px] space-y-7">

                        <div className="space-y-2 text-center lg:text-left">
                            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Forgot password?</h1>
                            <p className="text-neutral-400 text-sm leading-relaxed">
                                Enter your registered email address and we&apos;ll send you a 6-digit code to reset your password.
                            </p>
                        </div>

                        {error && (
                            <div className="p-4 bg-rose-500/10 border border-rose-500/25 rounded-xl flex items-center gap-3 text-rose-400 text-xs font-semibold animate-in fade-in zoom-in-95">
                                <AlertCircle size={18} className="shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        {!success ? (
                            <form onSubmit={handleSubmit} className="space-y-5 text-left">
                                <div className="space-y-2">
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

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-3.5 bg-gradient-to-r from-[#FF6B00] to-[#FF8500] hover:brightness-110 disabled:opacity-50 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B00]/20 transition-all active:scale-[0.99] cursor-pointer"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="animate-spin" size={18} />
                                            <span>Sending reset code...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Send Reset Code</span>
                                            <ArrowRight size={18} />
                                        </>
                                    )}
                                </button>

                                <p className="text-center text-sm text-neutral-500 font-medium lg:hidden pt-2">
                                    Remembered your password? <Link href="/login" className="text-[#FF7A00] hover:text-orange-400 font-bold transition-colors">Sign In</Link>
                                </p>
                            </form>
                        ) : (
                            <div className="space-y-6 py-2 text-center lg:text-left animate-in zoom-in-95">
                                <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto lg:mx-0 border border-emerald-500/25">
                                    <CheckCircle2 size={28} className="text-emerald-400" />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="font-bold text-white text-xl">Check your email</h3>
                                    <p className="text-neutral-400 text-sm leading-relaxed">
                                        A 6-digit reset code has been sent to{' '}
                                        <span className="text-white font-semibold">{email}</span>.
                                    </p>
                                </div>
                                <Link
                                    href={`/verify-reset-code?email=${encodeURIComponent(email)}`}
                                    className="w-full py-3.5 bg-gradient-to-r from-[#FF6B00] to-[#FF8500] hover:brightness-110 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B00]/20 transition-all"
                                >
                                    <span>Enter Reset Code</span>
                                    <ArrowRight size={18} />
                                </Link>
                            </div>
                        )}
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
