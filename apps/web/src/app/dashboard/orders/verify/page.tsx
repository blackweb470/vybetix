'use client';

import React, { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '../../../../lib/api';
import { Disc, CheckCircle2, AlertTriangle, Mail, QrCode, Compass } from 'lucide-react';
import { useAuthStore } from '../../../../store/authStore';
import Link from 'next/link';

function OrderVerifyContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get('reference') || searchParams.get('trxref');
  const { token } = useAuthStore();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your transaction with Paystack...');
  const [tickets, setTickets] = useState<any[]>([]);
  const [retryCount, setRetryCount] = useState(0);
  const verificationStarted = useRef(false);

  const handleRetry = () => {
    verificationStarted.current = false;
    setStatus('verifying');
    setMessage('Re-checking your transaction with Paystack...');
    setRetryCount((c) => c + 1);
  };

  useEffect(() => {
    if (!reference) {
      setStatus('error');
      setMessage('No transaction reference found in redirect URL.');
      return;
    }

    if (verificationStarted.current) return;
    verificationStarted.current = true;

    async function verifyPayment() {
      try {
        const res = await api.get(`/api/payments/verify/${reference}`);
        const data = res.data?.data;
        const generatedTickets = data?.tickets || [];
        setTickets(generatedTickets);

        const isFree = data?.order?.total_amount === 0;
        setStatus('success');
        setMessage(
          token
            ? isFree
              ? 'Your free admission pass has been added to your Ticket Vault!'
              : 'Your admission pass has been confirmed and added to your Ticket Vault!'
            : isFree
              ? 'Free passes confirmed! Your permanent QR passes are ready below.'
              : 'Payment confirmed! Your permanent QR passes are ready below.'
        );

        if (token) {
          setTimeout(() => {
            window.location.href = '/tickets';
          }, 3500);
        }
      } catch (err: any) {
        setStatus('error');
        setMessage(
          err.response?.data?.message ||
            'Failed to verify transaction status. Please retry or check your email.'
        );
      }
    }

    verifyPayment();
  }, [reference, token, retryCount]);

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="w-full min-h-[85vh] bg-[#1d3013] text-[#23251d] flex flex-col items-center justify-center p-5 sm:p-8"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="w-full max-w-[460px] rounded-[18px] bg-[#fff9ed] border border-[#24261e]/20 p-7 sm:p-9 shadow-2xl flex flex-col items-center text-center gap-5">
        <span className="text-[11px] uppercase tracking-wider text-[#59594e]" style={monoStyle}>
          VYBETIX / ORDER CONFIRMATION
        </span>

        {status === 'verifying' && (
          <div className="w-16 h-16 rounded-full bg-[#d7ef00] text-[#23251d] flex items-center justify-center">
            <Disc className="h-8 w-8 animate-spin" />
          </div>
        )}
        {status === 'success' && (
          <div className="w-16 h-16 rounded-full bg-[#1d3013] text-[#d7ef00] flex items-center justify-center">
            <CheckCircle2 className="h-8 w-8" />
          </div>
        )}
        {status === 'error' && (
          <div className="w-16 h-16 rounded-full bg-red-100 text-red-700 flex items-center justify-center">
            <AlertTriangle className="h-8 w-8" />
          </div>
        )}

        <div>
          <h1 className="text-3xl uppercase tracking-tight text-[#23251d]">
            {status === 'verifying'
              ? 'Verifying payment'
              : status === 'success'
                ? 'You’re in!'
                : 'Verification pending'}
          </h1>
          <p className="text-sm text-[#59594e] mt-2 leading-relaxed">{message}</p>
        </div>

        {status === 'success' && (
          <div className="w-full flex flex-col gap-2.5 pt-2">
            {tickets.map((t, idx) => (
              <Link
                key={t.id || idx}
                href={`/tickets/view?id=${t.id}&token=${encodeURIComponent(t.qr_token || '')}`}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-xs uppercase tracking-wider transition-colors"
                style={monoStyle}
              >
                <QrCode className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {tickets.length > 1
                    ? `VIEW PASS #${idx + 1}${t.holder_name ? ` — ${t.holder_name}` : ''} ↗`
                    : 'VIEW ENTRY PASS NOW ↗'}
                </span>
              </Link>
            ))}

            {token ? (
              <Link
                href="/tickets"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#d7ef00] text-[#23251d] text-xs uppercase tracking-wider"
                style={monoStyle}
              >
                Open Ticket Vault ↗
              </Link>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <span className="text-xs text-[#59594e] flex items-center justify-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#1d3013]" />
                  A permanent copy of your pass was emailed to you.
                </span>
                <Link
                  href="/events"
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-[#24261e]/30 text-[#23251d] text-xs uppercase tracking-wider mt-1"
                  style={monoStyle}
                >
                  <Compass className="h-3.5 w-3.5" />
                  Explore More Events ↗
                </Link>
              </div>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="w-full flex flex-col gap-2.5 pt-2">
            {reference && (
              <button
                type="button"
                onClick={handleRetry}
                className="w-full py-3.5 px-4 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase tracking-wider"
                style={monoStyle}
              >
                RETRY VERIFICATION ↺
              </button>
            )}
            <Link
              href="/events"
              className="w-full py-3 px-4 rounded-full border border-[#24261e]/30 text-[#23251d] text-xs uppercase tracking-wider"
              style={monoStyle}
            >
              RETURN TO EVENTS ↗
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen bg-[#1d3013] text-[#d7ef00] flex items-center justify-center text-xs uppercase">
          Verifying Order...
        </div>
      }
    >
      <OrderVerifyContent />
    </Suspense>
  );
}
