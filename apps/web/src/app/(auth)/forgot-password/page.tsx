'use client';

export const dynamic = 'force-dynamic';

import React, { useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../components/ui/toast';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const { forgotPassword, isForgottingPassword } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      await forgotPassword(email);
      setIsSent(true);
      toast({ title: 'Email Sent', description: 'Check your inbox for the reset link', variant: 'success' });
    } catch (err: any) {
      toast({ title: 'Request failed', description: err.response?.data?.message || err.message || 'Could not send reset email', variant: 'destructive' });
    }
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="min-h-[82vh] w-full bg-[#f5f0e6] text-[#23251d] flex items-center justify-center px-5 py-14"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="w-full max-w-[460px] rounded-[18px] bg-[#fff9ed] border border-[#24261e]/15 p-8 sm:p-10 shadow-xl">
        <Link href="/login" className="text-xs uppercase text-[#59594e] hover:text-[#23251d] inline-block mb-6" style={monoStyle}>
          ← Back to sign in
        </Link>

        {isSent ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-full bg-[#1d3013] text-[#d7ef00] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="text-3xl uppercase tracking-tight text-[#23251d]">Check your inbox</h1>
            <p className="text-sm text-[#59594e] mt-2 leading-relaxed">
              We sent a password recovery link to <strong>{email}</strong>. Click the link in your email to set a new password.
            </p>
            <Link
              href="/login"
              className="mt-6 w-full h-12 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase flex items-center justify-center"
              style={monoStyle}
            >
              RETURN TO SIGN IN
            </Link>
          </div>
        ) : (
          <>
            <span className="text-[11px] uppercase tracking-wider text-[#59594e] block" style={monoStyle}>
              ACCOUNT RECOVERY
            </span>
            <h1 className="text-[34px] leading-[1] tracking-[-1.2px] uppercase text-[#23251d] mt-2">
              Reset password
            </h1>
            <p className="text-sm text-[#59594e] mt-2">
              Enter the email linked to your Vybetix account and we’ll send a secure recovery link.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="fp-email" className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  Email Address
                </label>
                <input
                  id="fp-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#24261e]/25 bg-[#f5f0e6]/70 px-4 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isForgottingPassword}
                className="w-full h-[54px] rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[13px] uppercase tracking-wider transition-colors disabled:opacity-55"
                style={monoStyle}
              >
                {isForgottingPassword ? 'SENDING LINK...' : 'SEND RESET LINK ↗'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
