'use client';

export const dynamic = 'force-dynamic';

import React, { useState, Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../components/ui/toast';
import Link from 'next/link';

function RegisterContent() {
  const searchParams = useSearchParams();
  const { register, isRegistering, isAuthenticated, user } = useAuth();
  const { toast } = useToast();

  const rawRedirect = searchParams.get('redirect') || '';
  const redirectUrl = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '';
  const roleParam = searchParams.get('role');

  const [role, setRole] = useState<'buyer' | 'organizer'>(roleParam === 'organizer' ? 'organizer' : 'buyer');
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user && !isSubmitting) {
      let dest = redirectUrl && redirectUrl !== '/' ? redirectUrl : '/tickets';
      if (user.role === 'admin') dest = '/admin';
      else if (user.role === 'organizer') dest = redirectUrl && redirectUrl !== '/' ? redirectUrl : '/dashboard';
      else if (user.role === 'gate_staff') dest = '/scan';
      window.location.href = dest;
    }
  }, [isAuthenticated, user, redirectUrl, isSubmitting]);

  useEffect(() => {
    if (roleParam === 'organizer') setRole('organizer');
  }, [roleParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast({ title: 'Passwords do not match', description: 'Please make sure your passwords match', variant: 'destructive' });
      return;
    }

    if (password.length < 8) {
      toast({ title: 'Password too weak', description: 'Password must be at least 8 characters long', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      let normalizedPhone = '';
      if (phone?.trim()) {
        let d = phone.replace(/\D/g, '');
        if (d.startsWith('234')) d = d.slice(3);
        d = d.replace(/^0+/, '');
        if (d) normalizedPhone = `+234${d}`;
      }

      await register({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: normalizedPhone || '+2348000000000',
        role,
        business_name: role === 'organizer' ? businessName.trim() || fullName.trim() : undefined,
      });

      toast({
        title: 'Account created!',
        description:
          role === 'organizer'
            ? 'Welcome to Vybetix! You can add your payout bank anytime in Profile.'
            : 'Welcome to Vybetix! Taking you to your Ticket Vault.',
        variant: 'success',
      });

      let target = redirectUrl && redirectUrl !== '/' ? redirectUrl : '/tickets';
      if (role === 'organizer') target = redirectUrl && redirectUrl !== '/' ? redirectUrl : '/dashboard';
      window.location.href = target;
    } catch (err: any) {
      setIsSubmitting(false);
      toast({
        title: 'Registration failed',
        description: err.response?.data?.message || err.message || 'Could not complete registration',
        variant: 'destructive',
      });
    }
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };
  const serifStyle = { fontFamily: "var(--font-instrument-serif), 'Instrument Serif', serif" };

  return (
    <div
      className="min-h-screen w-full bg-[#d7ef00] text-[#23251d] flex flex-col justify-between overflow-x-hidden"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      {/* 76px Lime Header matching Landing Page */}
      <header className="h-[76px] px-5 sm:px-9 flex items-center justify-between relative z-10">
        <Link href="/" className="text-[26px] sm:text-[28px] tracking-[-1px] text-[#23251d] leading-none">
          vybetix
        </Link>
        <nav className="flex items-center gap-5 sm:gap-7" style={monoStyle}>
          <Link href="/events" className="text-[12px] sm:text-[13px] uppercase text-[#23251d] hover:underline">
            EVENTS
          </Link>
          <Link
            href="/login"
            className="text-[12px] sm:text-[13px] uppercase text-[#23251d] border border-[#333333] rounded-[30px] px-4 sm:px-5 py-2 leading-none hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors"
          >
            SIGN IN
          </Link>
        </nav>
      </header>

      {/* Main Lime Hero Canvas + Floating #fff9ed Create Account Card */}
      <main className="relative flex-1 flex items-center px-5 sm:px-9 py-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-[10%] w-[380px] h-[340px] opacity-40"
          style={{
            backgroundImage: 'radial-gradient(circle, #9db000 1px, transparent 1px)',
            backgroundSize: '8px 8px',
          }}
        />

        <div className="mx-auto max-w-[1360px] w-full grid grid-cols-1 lg:grid-cols-[1.05fr_470px] gap-10 lg:gap-14 items-center relative z-10">
          {/* Left Editorial Display Headline */}
          <div>
            <span className="text-xs sm:text-sm uppercase tracking-wider block mb-3 text-[#23251d]" style={monoStyle}>
              {role === 'organizer' ? 'FOR ORGANIZERS & HOSTS' : 'JOIN VYBETIX'}
            </span>
            <h1 className="text-[58px] sm:text-[98px] xl:text-[132px] leading-[0.86] tracking-[-0.045em] uppercase font-normal text-[#23251d]">
              {role === 'organizer' ? (
                <>
                  <span className="inline-block">
                    <span className="block text-right italic font-normal text-[36px] sm:text-[58px] xl:text-[72px] leading-none mb-1" style={serifStyle}>
                      sell
                    </span>
                    YOUR
                  </span>
                  <br />
                  EVENTS ON
                  <br />
                  VYBETIX
                </>
              ) : (
                <>
                  <span className="inline-block">
                    <span className="block text-right italic font-normal text-[36px] sm:text-[58px] xl:text-[72px] leading-none mb-1" style={serifStyle}>
                      tickets
                    </span>
                    FOR
                  </span>
                  <br />
                  EVERYONE
                </>
              )}
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#23251d]/80 max-w-md leading-snug">
              {role === 'organizer'
                ? 'Launch events in minutes with automatic Paystack split payouts, HMAC QR security, and zero-signal gate scanning.'
                : 'Discover concerts, comedy nights, tech events, and festivals across Nigeria with instant verified passes.'}
            </p>
          </div>

          {/* Right Floating #fff9ed Create Account Card */}
          <div className="w-full rounded-[18px] bg-[#fff9ed] text-[#23251d] p-7 sm:p-8 shadow-[0_24px_60px_rgba(35,37,29,0.16)]">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#24261e]">
              <div>
                <span className="text-[11px] uppercase text-[#59594e] block" style={monoStyle}>
                  GET STARTED
                </span>
                <h2 className="text-[28px] leading-[1.05] tracking-[-1px] uppercase text-[#272722] mt-1">
                  CREATE ACCOUNT
                </h2>
              </div>
              <Link
                href="/login"
                className="text-[11px] uppercase border border-[#333333] rounded-[20px] px-3 py-1.5 text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors shrink-0"
                style={monoStyle}
              >
                SIGN IN ↗
              </Link>
            </div>

            {/* Role Toggle */}
            <div className="grid grid-cols-2 gap-2.5 mt-5" style={monoStyle}>
              <button
                type="button"
                onClick={() => setRole('buyer')}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  role === 'buyer'
                    ? 'bg-[#20211f] text-[#d9ed00] border-[#20211f]'
                    : 'bg-[#f5f0e6] text-[#23251d] border-[#24261e]/25 hover:border-[#23251d]'
                }`}
              >
                <span className="text-xs uppercase block font-bold">ATTENDEE</span>
                <span className="text-[10px] opacity-75 block mt-0.5">Buy &amp; hold passes</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('organizer')}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  role === 'organizer'
                    ? 'bg-[#20211f] text-[#d9ed00] border-[#20211f]'
                    : 'bg-[#f5f0e6] text-[#23251d] border-[#24261e]/25 hover:border-[#23251d]'
                }`}
              >
                <span className="text-xs uppercase block font-bold">ORGANIZER</span>
                <span className="text-[10px] opacity-75 block mt-0.5">Host &amp; sell events</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reg-name" className="text-[11px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                  FULL NAME
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  placeholder="e.g. Samuel Adebayo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] px-4 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                />
              </div>

              {role === 'organizer' && (
                <div>
                  <label htmlFor="reg-biz" className="text-[11px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                    BRAND / ORGANIZATION NAME
                  </label>
                  <input
                    id="reg-biz"
                    type="text"
                    placeholder="e.g. Lagos Live Collective"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] px-4 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="reg-email" className="text-[11px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                  EMAIL ADDRESS
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] px-4 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="text-[11px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                  PHONE NUMBER (OPTIONAL)
                </label>
                <div className="flex items-center rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] overflow-hidden focus-within:border-[#23251d]">
                  <span className="px-3 text-xs text-[#59594e] border-r border-[#24261e]/20" style={monoStyle}>
                    +234
                  </span>
                  <input
                    id="reg-phone"
                    type="tel"
                    maxLength={10}
                    placeholder="801 234 5678"
                    value={phone}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, '');
                      if (val.startsWith('234')) val = val.slice(3);
                      val = val.replace(/^0+/, '');
                      setPhone(val);
                    }}
                    className="w-full h-11 bg-transparent px-3 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-pw" className="text-[11px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                    PASSWORD
                  </label>
                  <div className="relative">
                    <input
                      id="reg-pw"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="8+ chars"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] px-3.5 pr-12 text-sm text-[#23251d] focus:border-[#23251d] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] uppercase text-[#59594e]"
                      style={monoStyle}
                    >
                      {showPassword ? 'HIDE' : 'SHOW'}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="reg-cpw" className="text-[11px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                    CONFIRM
                  </label>
                  <div className="relative">
                    <input
                      id="reg-cpw"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      placeholder="Repeat"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] px-3.5 pr-12 text-sm text-[#23251d] focus:border-[#23251d] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] uppercase text-[#59594e]"
                      style={monoStyle}
                    >
                      {showConfirmPassword ? 'HIDE' : 'SHOW'}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isRegistering || isSubmitting}
                className="mt-2 w-full h-[58px] rounded-[30px] bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[13px] uppercase tracking-wider transition-colors disabled:opacity-55"
                style={monoStyle}
              >
                {isRegistering || isSubmitting ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Bottom Forest Green Trust Bar */}
      <footer className="bg-[#1d3013] text-[#f4f0e5] px-5 sm:px-9 py-5">
        <div
          className="mx-auto max-w-[1360px] flex flex-wrap items-center justify-between gap-4 text-[11px] uppercase tracking-wider"
          style={monoStyle}
        >
          <span>SAFE AND SECURE · VYBETIX</span>
          <div className="flex items-center gap-6">
            <span>TRUSTED</span>
            <span>VERIFIED</span>
            <span>SECURE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#d7ef00] flex items-center justify-center text-[#23251d] text-xs uppercase">
          Loading...
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
