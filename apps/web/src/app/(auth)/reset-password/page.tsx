'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, Suspense } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../components/ui/toast';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';

function ResetPasswordContent() {
  const { resetPassword, isResettingPassword } = useAuth();
  const { toast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');
      if (accessToken) setToken(accessToken);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast({ title: 'Invalid Link', description: 'Recovery token is missing. Please request a new link.', variant: 'destructive' });
      return;
    }
    if (password.length < 8) {
      toast({ title: 'Password too short', description: 'Password must be at least 8 characters long.', variant: 'destructive' });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: 'Passwords mismatch', description: 'Ensure both passwords are exactly the same', variant: 'destructive' });
      return;
    }
    try {
      await resetPassword({ password, token });
      setIsSuccess(true);
      toast({ title: 'Password updated', description: 'Your password has been successfully changed.', variant: 'success' });
      window.history.replaceState(null, '', window.location.pathname);
    } catch (err: any) {
      toast({ title: 'Update failed', description: err.response?.data?.message || err.message || 'The link may have expired.', variant: 'destructive' });
    }
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="min-h-[82vh] w-full bg-[#f5f0e6] text-[#23251d] flex items-center justify-center px-5 py-14"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="w-full max-w-[460px] rounded-[18px] bg-[#fff9ed] border border-[#24261e]/15 p-8 sm:p-10 shadow-xl">
        {isSuccess ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-full bg-[#1d3013] text-[#d7ef00] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="text-3xl uppercase tracking-tight text-[#23251d]">Password updated</h1>
            <p className="text-sm text-[#59594e] mt-2">
              Your password has been changed. You can now sign in with your new credentials.
            </p>
            <Link
              href="/login"
              className="mt-6 w-full h-12 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase flex items-center justify-center"
              style={monoStyle}
            >
              SIGN IN NOW ↗
            </Link>
          </div>
        ) : (
          <>
            <span className="text-[11px] uppercase tracking-wider text-[#59594e] block" style={monoStyle}>
              SET NEW PASSWORD
            </span>
            <h1 className="text-[34px] leading-[1] tracking-[-1.2px] uppercase text-[#23251d] mt-2">
              Update password
            </h1>
            <p className="text-sm text-[#59594e] mt-2">
              Choose a strong new password (at least 8 characters).
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="rp-pw" className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  New Password
                </label>
                <input
                  id="rp-pw"
                  type="password"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#24261e]/25 bg-[#f5f0e6]/70 px-4 text-sm text-[#23251d] focus:border-[#23251d] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rp-cpw" className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  Confirm Password
                </label>
                <input
                  id="rp-cpw"
                  type="password"
                  required
                  minLength={8}
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#24261e]/25 bg-[#f5f0e6]/70 px-4 text-sm text-[#23251d] focus:border-[#23251d] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isResettingPassword}
                className="w-full h-[54px] rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[13px] uppercase tracking-wider transition-colors disabled:opacity-55"
                style={monoStyle}
              >
                {isResettingPassword ? 'UPDATING...' : 'UPDATE PASSWORD ↗'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f5f0e6] flex items-center justify-center text-[#23251d] text-xs uppercase">
          Loading...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
