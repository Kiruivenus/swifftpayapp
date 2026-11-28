"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
    Mail,
    Lock,
    ArrowRight,
    CheckCircle2,
    ShieldCheck,
    ArrowLeft,
    Loader2,
    AlertCircle,
    Eye,
    EyeOff
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        countryName: '',
        countryCode: '',
        currency: '',
        dialCode: '',
        email: '',
        username: '',
        phone: '',
        password: '',
        confirmPassword: '',
        inviteCode: '',
    });
    const [countries, setCountries] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const router = useRouter();

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const codeFromUrl = params.get('inviteCode') || params.get('ref');
            if (codeFromUrl) {
                setFormData(prev => ({ ...prev, inviteCode: codeFromUrl.trim().toUpperCase() }));
            }
        }
        const fetchCountries = async () => {
            try {
                const res = await fetch('/api/public/regions');
                const data = await res.json();
                if (data.success) {
                    setCountries(data.regions);
                    const defaultRegion = data.regions.find((r: any) => r.isDefault);
                    if (defaultRegion) {
                        setFormData(prev => ({
                            ...prev,
                            countryName: defaultRegion.countryName,
                            countryCode: defaultRegion.countryCode,
                            currency: defaultRegion.defaultCurrency,
                            dialCode: defaultRegion.dialCode
                        }));
                    }
                }
            } catch (err) {
                console.error("Failed to fetch regions", err);
            } finally {
                setLoading(false);
            }
        };
        fetchCountries();
    }, []);

    const handleSelectCountry = (c: any) => {
        setFormData({
            ...formData,
            countryName: c.countryName,
            countryCode: c.countryCode,
            currency: c.defaultCurrency,
            dialCode: c.dialCode
        });
    };

    const handleNext = async () => {
        setError('');
        if (step === 1) {
            if (!formData.countryCode) {
                setError('Please select a country');
                return;
            }
            setStep(2);
        } else if (step === 2) {
            // Validation
            if (!formData.username || !formData.email || !formData.phone || !formData.password) {
                setError('All fields are required');
                return;
            }
            if (formData.password !== formData.confirmPassword) {
                setError('Passwords do not match');
                return;
            }
            if (formData.password.length < 8) {
                setError('Password must be at least 8 characters');
                return;
            }

            setSubmitting(true);
            try {
                const res = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: formData.username,
                        email: formData.email,
                        phone: formData.phone,
                        password: formData.password,
                        countryCode: formData.countryCode,
                        currency: formData.currency,
                        inviteCode: formData.inviteCode.trim() || undefined
                    }),
                });

                const data = await res.json();
                if (data.ok) {
                    setStep(3);
                } else {
                    setError(data.message || 'Registration failed');
                }
            } catch (err) {
                setError('Service unavailable. Please try again later.');
            } finally {
                setSubmitting(false);
            }
        }
    };

    const handleVerify = async () => {
        setError('');
        setSubmitting(true);
        try {
            const res = await fetch('/api/auth/email/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email.trim().toLowerCase(),
                    code: verificationCode
                }),
            });

            const data = await res.json();
            if (data.token) {
                router.push('/mobile-only');
            } else {
                setError(data.message || 'Verification failed');
            }
        } catch (err) {
            setError('Verification failed. Use the code sent to your email.');
        } finally {
            setSubmitting(false);
        }
    };

    const resendCode = async () => {
        setError('');
        setSubmitting(true);
        try {
            const res = await fetch('/api/auth/resend-email-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: formData.email.trim().toLowerCase() }),
            });
            const data = await res.json();
            if (data.ok) {
                // Code resent successfully
            } else {
                setError(data.message || 'Failed to resend code');
            }
        } catch (err) {
            setError('Failed to resend code. Please try again later.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleBack = () => {
        if (step > 1 && step < 3) setStep(step - 1);
    };

    const filteredCountries = countries.filter(c => 
        c.countryName.toLowerCase().includes(searchQuery.toLowerCase()) || 
        c.countryCode.toLowerCase().includes(searchQuery.toLowerCase())
    );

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
                        <ShieldCheck size={12} />
                        <span>Multi-Currency Account</span>
                    </div>
                    <h2 className="text-4xl xl:text-[42px] font-extrabold tracking-tight text-white leading-[1.12]">
                        Join the future of payments <span className="text-[#FF6B00]">across Africa</span>.
                    </h2>
                    <p className="text-neutral-400 text-sm xl:text-[15px] leading-relaxed font-normal">
                        Set up your secure, multi-currency wallet in minutes. Access low-fee conversions, instant settlements, and secure global payouts.
                    </p>
                </div>

                {/* Trust Indicators */}
                <div className="space-y-3 border-t border-[#1A1A1A] pt-8 text-[11px] font-semibold text-neutral-500 uppercase tracking-widest relative z-10">
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Region Localization Support</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Device Multi-Factor Authentication</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                        <span>Automated Compliance Safeguards</span>
                    </div>
                </div>
            </aside>

            {/* Split Right Column: Independent Scrollable Form Area (Cardless) */}
            <main className="w-full lg:w-[56%] xl:w-[58%] min-h-screen lg:h-screen lg:overflow-y-auto custom-scrollbar flex flex-col bg-[#000000] relative">
                
                {/* Mobile Header */}
                <header className="sticky top-0 flex lg:hidden items-center justify-between w-full h-16 px-5 bg-[#000000]/85 backdrop-blur-xl border-b border-[#1A1A1A] z-40 shrink-0">
                    <div className="flex items-center gap-2.5">
                        {step === 2 && (
                            <button 
                                onClick={handleBack}
                                className="flex items-center justify-center text-neutral-400 hover:text-white bg-[#121212] w-8 h-8 rounded-lg border border-[#222222]"
                                title="Back to Step 1"
                            >
                                <ArrowLeft size={16} />
                            </button>
                        )}
                        <Link href="/" className="flex items-center gap-2.5">
                            <img src="/logo.png" alt="SwiftPay Logo" className="w-8 h-8 object-contain rounded-xl" />
                            <span className="text-lg font-extrabold tracking-tight text-white">SwiftPay</span>
                        </Link>
                    </div>
                    {step === 1 && (
                        <Link href="/login" className="text-xs font-bold text-[#FF7A00] hover:text-orange-400 bg-[#121212] px-3.5 py-2 rounded-xl border border-[#222222] transition-colors">
                            Sign In
                        </Link>
                    )}
                </header>

                {/* Desktop Top Bar */}
                <div className="hidden lg:flex justify-between items-center px-10 pt-8 shrink-0">
                    <div>
                        {step === 2 && (
                            <button 
                                onClick={handleBack}
                                className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white bg-[#0E0E10] px-4 py-2 rounded-xl border border-[#222222] transition-colors cursor-pointer"
                            >
                                <ArrowLeft size={14} />
                                <span>Back</span>
                            </button>
                        )}
                    </div>
                    {step < 3 && (
                        <div className="flex items-center gap-3">
                            <span className="text-xs text-neutral-500 font-medium">Already have an account?</span>
                            <Link href="/login" className="text-xs font-bold text-[#FF7A00] hover:text-orange-400 transition-colors bg-[#0E0E10] px-4 py-2 rounded-xl border border-[#222222] hover:border-[#FF6B00]/40">
                                Sign In
                            </Link>
                        </div>
                    )}
                </div>

                {/* Cardless Centered Onboarding Container */}
                <div className="flex-1 flex flex-col justify-center items-center px-5 sm:px-8 py-8 lg:py-10 max-w-[480px] mx-auto w-full space-y-6">
                    
                    {/* Heading */}
                    <div className="text-center lg:text-left space-y-1.5 w-full">
                        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Create your account</h1>
                        <p className="text-neutral-400 text-sm">Set up your account and access borderless payments</p>
                    </div>

                    {/* Progress Stepper */}
                    <div className="flex items-center justify-between w-full px-1 select-none">
                        <div className="flex flex-col items-center">
                            <span className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${step >= 1 ? 'text-[#FF7A00]' : 'text-neutral-600'}`}>Region</span>
                            <div className={`w-2.5 h-2.5 rounded-full mt-1.5 border-2 transition-all ${step >= 1 ? 'bg-[#FF7A00] border-[#FF7A00] shadow-md shadow-[#FF6B00]/30' : 'bg-[#0B0B0C] border-[#262626]'}`} />
                        </div>
                        <div className={`flex-1 h-0.5 mx-3 -mt-1 transition-colors ${step > 1 ? 'bg-[#FF7A00]' : 'bg-[#1A1A1A]'}`} />
                        
                        <div className="flex flex-col items-center">
                            <span className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${step >= 2 ? 'text-[#FF7A00]' : 'text-neutral-600'}`}>Profile</span>
                            <div className={`w-2.5 h-2.5 rounded-full mt-1.5 border-2 transition-all ${step >= 2 ? 'bg-[#FF7A00] border-[#FF7A00] shadow-md shadow-[#FF6B00]/30' : 'bg-[#0B0B0C] border-[#262626]'}`} />
                        </div>
                        <div className={`flex-1 h-0.5 mx-3 -mt-1 transition-colors ${step > 2 ? 'bg-[#FF7A00]' : 'bg-[#1A1A1A]'}`} />
                        
                        <div className="flex flex-col items-center">
                            <span className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${step >= 3 ? 'text-[#FF7A00]' : 'text-neutral-600'}`}>Verify</span>
                            <div className={`w-2.5 h-2.5 rounded-full mt-1.5 border-2 transition-all ${step >= 3 ? 'bg-[#FF7A00] border-[#FF7A00] shadow-md shadow-[#FF6B00]/30' : 'bg-[#0B0B0C] border-[#262626]'}`} />
                        </div>
                    </div>

                    {/* Cardless Step Content */}
                    <div className="w-full space-y-5">
                        
                        {error && (
                            <div className="p-4 bg-rose-500/10 border border-rose-500/25 rounded-xl flex items-center gap-3 text-rose-400 text-xs font-semibold animate-in fade-in zoom-in-95">
                                <AlertCircle size={18} className="shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Step 1: Localization */}
                        {step === 1 && (
                            <div className="space-y-4 animate-in fade-in duration-300 text-left">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-[#FF7A00] uppercase tracking-wider">Step 1 • Region Selection</label>
                                    <h3 className="text-base font-bold text-white">Select your country of residence</h3>
                                </div>

                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search country..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full px-4 py-3.5 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all text-sm font-medium"
                                    />
                                </div>

                                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1 custom-scrollbar">
                                    {loading ? (
                                        <div className="flex justify-center py-8">
                                            <Loader2 className="animate-spin text-[#FF7A00]" size={28} />
                                        </div>
                                    ) : (
                                        filteredCountries.map((c) => (
                                            <button
                                                key={c.countryCode}
                                                onClick={() => handleSelectCountry(c)}
                                                className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer ${formData.countryCode === c.countryCode ? 'bg-[#FF6B00]/10 border-[#FF7A00]/60 text-white' : 'bg-[#0B0B0C] border-[#1F1F1F] text-neutral-400 hover:border-[#333333]'}`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-[#141416] border border-[#222222] flex items-center justify-center font-bold text-xs text-[#FF7A00] font-mono">
                                                        {c.countryCode}
                                                    </div>
                                                    <span className="font-semibold text-sm text-white">{c.countryName}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] font-bold uppercase bg-[#141416] border border-[#222222] px-2 py-1 rounded-md text-neutral-400 font-mono">{c.defaultCurrency}</span>
                                                    {formData.countryCode === c.countryCode && <CheckCircle2 size={16} className="text-[#FF7A00]" />}
                                                </div>
                                            </button>
                                        ))
                                    )}
                                    {!loading && filteredCountries.length === 0 && (
                                        <p className="text-center text-neutral-500 text-xs py-6">No matching countries found.</p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Step 2: Personal Profile */}
                        {step === 2 && (
                            <div className="space-y-4 text-left animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-[#FF7A00] uppercase tracking-wider">Step 2 • Profile Setup</label>
                                    <h3 className="text-base font-bold text-white">Enter your credentials</h3>
                                </div>

                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-neutral-300 pl-0.5">Username</label>
                                            <input
                                                type="text"
                                                placeholder="johndoe"
                                                value={formData.username}
                                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                                className="w-full px-4 py-3 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-medium text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-neutral-300 pl-0.5">Phone number</label>
                                            <div className="relative flex">
                                                <div className="bg-[#121214] border border-[#222222] text-neutral-400 px-3 py-3 rounded-l-xl text-xs font-bold font-mono flex items-center shrink-0 border-r-0">
                                                    {formData.dialCode}
                                                </div>
                                                <input
                                                    type="tel"
                                                    placeholder="712345678"
                                                    value={formData.phone}
                                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                                                    className="w-full px-3 py-3 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-r-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-medium text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-neutral-300 pl-0.5">Email address</label>
                                        <div className="relative group">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-[#FF7A00] transition-colors" size={18} />
                                            <input
                                                type="email"
                                                placeholder="name@example.com"
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                className="w-full pl-11 pr-4 py-3.5 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-medium text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-neutral-300 pl-0.5">Password</label>
                                            <div className="relative group">
                                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-[#FF7A00] transition-colors" size={16} />
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="••••••••"
                                                    value={formData.password}
                                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                                    className="w-full pl-10 pr-10 py-3 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-medium text-sm"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition-colors"
                                                >
                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-neutral-300 pl-0.5">Confirm password</label>
                                            <div className="relative group">
                                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-[#FF7A00] transition-colors" size={16} />
                                                <input
                                                    type={showConfirmPassword ? "text" : "password"}
                                                    placeholder="••••••••"
                                                    value={formData.confirmPassword}
                                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                                    className="w-full pl-10 pr-10 py-3 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-medium text-sm"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition-colors"
                                                >
                                                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-neutral-300 pl-0.5">Invitation code <span className="text-neutral-500 font-normal">(optional)</span></label>
                                        <input
                                            type="text"
                                            placeholder="Enter referral code"
                                            value={formData.inviteCode}
                                            onChange={(e) => setFormData({ ...formData, inviteCode: e.target.value.toUpperCase() })}
                                            className="w-full px-4 py-3 bg-[#0B0B0C] border border-[#222222] hover:border-[#333333] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-600 focus:outline-none transition-all font-mono font-semibold tracking-wider text-sm"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Verification */}
                        {step === 3 && (
                            <div className="space-y-5 text-left animate-in zoom-in-95 duration-300">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-[#FF7A00] uppercase tracking-wider">Step 3 • Verification</label>
                                    <h3 className="text-base font-bold text-white">Check your email</h3>
                                </div>
                                <div className="text-center lg:text-left py-1">
                                    <p className="text-neutral-400 text-sm leading-relaxed">
                                        We sent a 6-digit verification code to <span className="text-white font-semibold">{formData.email}</span>
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    <input
                                        type="text"
                                        maxLength={6}
                                        placeholder="000000"
                                        value={verificationCode}
                                        onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                                        className="w-full px-4 py-4 bg-[#0B0B0C] border border-[#222222] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 rounded-xl text-white placeholder:text-neutral-700 focus:outline-none transition-all font-mono font-bold text-2xl tracking-[0.5em] text-center"
                                    />

                                    <button
                                        onClick={resendCode}
                                        disabled={submitting}
                                        className="w-full text-[#FF7A00] text-xs font-semibold hover:text-orange-400 transition-colors disabled:text-neutral-600 text-center cursor-pointer"
                                    >
                                        Didn&apos;t receive a code? Resend
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Action Button */}
                        <div className="pt-2">
                            <button
                                onClick={step === 3 ? handleVerify : handleNext}
                                disabled={
                                    (step === 1 && !formData.countryCode) ||
                                    (step === 2 && (!formData.email || !formData.password || !formData.username || !formData.phone)) ||
                                    (step === 3 && verificationCode.length !== 6) ||
                                    submitting
                                }
                                className="w-full py-3.5 bg-gradient-to-r from-[#FF6B00] to-[#FF8500] hover:brightness-110 disabled:opacity-40 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B00]/20 transition-all active:scale-[0.99] cursor-pointer"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="animate-spin" size={18} />
                                        <span>Processing...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>{step === 3 ? 'Verify & Finish' : 'Continue'}</span>
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </div>

                    </div>

                    {/* Mobile Switch Link */}
                    {step < 3 && (
                        <p className="text-center text-sm text-neutral-500 font-medium lg:hidden pt-1">
                            Already have an account? <Link href="/login" className="text-[#FF7A00] hover:text-orange-400 font-bold transition-colors">Sign In</Link>
                        </p>
                    )}

                </div>

                {/* Footer */}
                <div className="px-6 py-5 text-center text-[10px] text-neutral-600 font-medium font-mono uppercase tracking-widest shrink-0">
                    SwiftPay Security Protocol v1.2
                </div>
            </main>
        </div>
    );
}
