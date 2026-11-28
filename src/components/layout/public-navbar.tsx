'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  Zap,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface PublicNavbarProps {
  onBack?: () => void;
}

const navItems = [
  { label: 'Features', href: '/#features', icon: Zap },
  { label: 'How It Works', href: '/#how-it-works', icon: RefreshCw },
  { label: 'Security', href: '/#security', icon: ShieldCheck },
  { label: 'Download', href: '/#download', icon: Smartphone },
];

export default function PublicNavbar({ onBack }: PublicNavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 h-16 px-5 sm:px-8 lg:px-10 bg-[#000000]/90 backdrop-blur-xl border-b border-[#1A1A1A] flex items-center justify-between z-50">
        {/* Left: Optional Back + Brand */}
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center justify-center text-neutral-400 hover:text-white bg-[#111113] w-8 h-8 rounded-lg border border-[#222222] transition-colors cursor-pointer"
              title="Back"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <Link href="/" className="flex items-center gap-2.5 group">
            <img
              src="/logo.png"
              alt="SwiftPay Logo"
              className="w-8 h-8 object-contain rounded-xl shadow-lg shadow-[#FF6B00]/15 group-hover:scale-105 transition-transform"
            />
            <span className="text-lg font-extrabold tracking-tight text-white">
              SwiftPay
            </span>
          </Link>
        </div>

        {/* Center: Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-7 lg:gap-8">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-sm font-semibold text-neutral-400 hover:text-white transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right: Desktop Auth CTAs */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/login"
            className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors ${
              pathname === '/login'
                ? 'text-[#FF7A00] bg-[#FF6B00]/10 border-[#FF6B00]/30'
                : 'text-neutral-300 hover:text-white bg-[#111113] border-[#222222] hover:border-[#333333]'
            }`}
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#FF6B00] to-[#FF8500] hover:brightness-110 rounded-xl shadow-lg shadow-[#FF6B00]/20 transition-all"
          >
            Get Started
          </Link>
        </div>

        {/* Right: Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          className="flex md:hidden items-center justify-center w-10 h-10 rounded-xl text-neutral-300 hover:text-white hover:bg-[#141416] transition-colors cursor-pointer"
        >
          <Menu size={22} />
        </button>
      </header>

      {/* Full-Screen Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-[100] bg-[#000000] flex flex-col md:hidden animate-in fade-in duration-200">
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-5 h-20 border-b border-[#1A1A1A] shrink-0">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3"
            >
              <img
                src="/logo.png"
                alt="SwiftPay Logo"
                className="w-9 h-9 object-contain rounded-xl shadow-lg shadow-[#FF6B00]/15"
              />
              <div>
                <div className="text-base font-extrabold tracking-tight text-white leading-tight">
                  SwiftPay
                </div>
                <div className="text-[11px] text-neutral-500 font-medium">
                  Borderless Payment Infrastructure
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              className="w-10 h-10 rounded-xl bg-[#141416] border border-[#222222] flex items-center justify-center text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Drawer Navigation Links */}
          <nav className="flex-1 overflow-y-auto px-5 py-6 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-4 rounded-2xl text-white hover:bg-[#111113] transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-xl bg-[#111113] border border-[#1F1F1F] flex items-center justify-center text-[#FF7A00]">
                      <Icon size={18} />
                    </div>
                    <span className="text-[15px] font-semibold text-white">
                      {item.label}
                    </span>
                  </div>
                  <ArrowRight
                    size={16}
                    className="text-neutral-500 group-hover:text-[#FF7A00] group-hover:translate-x-0.5 transition-all"
                  />
                </Link>
              );
            })}
          </nav>

          {/* Drawer Bottom Auth Actions + Footer */}
          <div className="px-5 pt-5 pb-6 border-t border-[#1A1A1A] space-y-3 shrink-0">
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="w-full py-3.5 rounded-xl bg-[#0D0D0F] border border-[#262626] text-white font-bold text-sm flex items-center justify-center hover:border-[#FF7A00]/40 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setMenuOpen(false)}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#FF8500] text-white font-bold text-sm flex items-center justify-center shadow-lg shadow-[#FF6B00]/20 hover:brightness-110 transition-all"
            >
              Get Started
            </Link>
            <div className="pt-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-neutral-600">
              <span>© SwiftPay</span>
              <span>v1.2.0</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
