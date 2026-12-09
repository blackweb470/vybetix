'use client';

export const dynamic = 'force-dynamic';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../components/ui/toast';
import Link from 'next/link';

function getRoleHome(role?: string): string {
  if (role === 'admin') return '/admin';
  if (role === 'organizer') return '/dashboard';
  if (role === 'gate_staff') return '/scan';
  return '/tickets';
}

function LoginContent() {
  const searchParams = useSearchParams();
  const { login, isLoggingIn, isAuthenticated, user } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const rawRedirect = searchParams.get('redirect') || '';
  const redirectUrl = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '';
  const sessionExpired = searchParams.get('expired') === 'true';

  React.useEffect(() => {
    if (isAuthenticated && user && !isSubmitting) {
      const dest = redirectUrl && redirectUrl !== '/' ? redirectUrl : getRoleHome(user.role);
      window.location.href = dest;
    }
  }, [isAuthenticated, user, redirectUrl, isSubmitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({ title: 'Credentials required', description: 'Please enter your email and password', variant: 'destructive' });
      return;
    }
    setIsSubmitting(true);
    try {
      const session = await login({ email, password });
      toast({ title: 'Welcome Back!', description: `Signed in as ${session.user.full_name}`, variant: 'success' });
      const targetUrl = redirectUrl && redirectUrl !== '/' ? redirectUrl : getRoleHome(session.user.role);
      window.location.href = targetUrl;
    } catch (err: any) {
      setIsSubmitting(false);
      toast({
        title: 'Login failed',
        description: err.response?.data?.message || err.message || 'Invalid email or password',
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
            href="/register"
            className="text-[12px] sm:text-[13px] uppercase text-[#23251d] border border-[#333333] rounded-[30px] px-4 sm:px-5 py-2 leading-none hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors"
          >
            CREATE ACCOUNT
          </Link>
        </nav>
      </header>

      {/* Main Lime Hero Canvas + Floating #fff9ed Ticket Card */}
      <main className="relative flex-1 flex items-center px-5 sm:px-9 py-10 sm:py-14">
        {/* Halftone dot pattern behind card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-[12%] w-[360px] h-[300px] opacity-40"
          style={{
            backgroundImage: 'radial-gradient(circle, #9db000 1px, transparent 1px)',
            backgroundSize: '8px 8px',
          }}
        />

        <div className="mx-auto max-w-[1360px] w-full grid grid-cols-1 lg:grid-cols-[1.1fr_440px] gap-10 lg:gap-14 items-center relative z-10">
          {/* Left Editorial Display Headline */}
          <div>
            <span className="text-xs sm:text-sm uppercase tracking-wider block mb-3 text-[#23251d]" style={monoStyle}>
              SIGN IN / YOUR VYBETIX PASS
            </span>
            <h1 className="text-[64px] sm:text-[108px] xl:text-[140px] leading-[0.86] tracking-[-0.045em] uppercase font-normal text-[#23251d]">
              <span className="inline-block">
                <span className="block text-right italic font-normal text-[38px] sm:text-[62px] xl:text-[76px] leading-none mb-1" style={serifStyle}>
                  welcome
                </span>
                BACK TO
              </span>
              <br />
              THE LIVE
              <br />
              SCENE
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#23251d]/80 max-w-md leading-snug">
              Open your Ticket Vault, manage your hosted events, or launch the zero-signal gate scanner.
            </p>
          </div>

          {/* Right Floating #fff9ed Ticket Card */}
          <div className="w-full rounded-[18px] bg-[#fff9ed] text-[#23251d] p-7 sm:p-8 shadow-[0_24px_60px_rgba(35,37,29,0.16)]">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#24261e]">
              <div>
                <span className="text-[11px] uppercase text-[#59594e] block" style={monoStyle}>
                  MEMBER ACCESS
                </span>
                <h2 className="text-[30px] leading-[1.05] tracking-[-1px] uppercase text-[#272722] mt-1">
                  SIGN IN
                </h2>
              </div>
              <Link
                href="/register"
                className="text-[11px] uppercase border border-[#333333] rounded-[20px] px-3 py-1.5 text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors shrink-0"
                style={monoStyle}
              >
                NEW? JOIN ↗
              </Link>
            </div>

            {sessionExpired && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#24261e]/30 bg-[#d7ef00]/45 px-4 py-2.5 text-xs text-[#23251d]"
                style={monoStyle}
              >
                SESSION EXPIRED — PLEASE SIGN IN AGAIN.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="auth-email" className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  EMAIL ADDRESS
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] px-4 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-12 rounded-xl border border-[#24261e]/30 bg-[#f5f0e6] px-4 pr-16 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] uppercase text-[#59594e] hover:text-[#23251d]"
                    style={monoStyle}
                  >
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 pb-2 border-b border-[#24261e]/20 text-[11px] uppercase" style={monoStyle}>
                <span className="text-[#59594e]">INSTANT ACCESS</span>
                <Link href="/forgot-password" className="text-[#23251d] underline hover:opacity-75">
                  FORGOT PASSWORD?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn || isSubmitting}
                className="w-full h-[58px] rounded-[30px] bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[13px] uppercase tracking-wider transition-colors disabled:opacity-55"
                style={monoStyle}
              >
                {isLoggingIn || isSubmitting ? 'SIGNING IN...' : 'SIGN IN'}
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#d7ef00] flex items-center justify-center text-[#23251d] text-xs uppercase">
          Loading...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
