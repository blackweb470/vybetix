'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEvent } from '../../../../hooks/useEvents';
import { formatNaira, formatDate } from '../../../../lib/utils';
import CheckoutModal from '../../../../components/tickets/CheckoutModal';
import { ShieldCheck, Calendar, MapPin, Ticket, ArrowLeft } from 'lucide-react';

export default function EventDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const { data: currentEvent, isLoading, error } = useEvent(id);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedCheckoutTierId, setSelectedCheckoutTierId] = useState<string | null>(null);

  const openCheckout = (tierId: string | null = null) => {
    setSelectedCheckoutTierId(tierId);
    setIsCheckoutOpen(true);
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  if (isLoading) {
    return (
      <div
        className="w-full min-h-screen bg-[#f5f0e6] text-[#23251d] flex flex-col items-center justify-center p-8"
        style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
      >
        <div className="w-8 h-8 rounded-full border-2 border-[#23251d]/20 border-t-[#23251d] animate-spin mb-4" />
        <p className="text-xs uppercase tracking-widest text-[#59594e]" style={monoStyle}>
          Loading event details...
        </p>
      </div>
    );
  }

  if (error || !currentEvent) {
    return (
      <div
        className="w-full min-h-screen bg-[#f5f0e6] text-[#23251d] flex flex-col items-center justify-center p-8 text-center"
        style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
      >
        <span className="text-xs uppercase text-[#59594e]" style={monoStyle}>
          404 / EVENT NOT FOUND
        </span>
        <h1 className="text-4xl sm:text-6xl uppercase tracking-tight mt-2">
          We couldn’t find that event.
        </h1>
        <p className="text-sm text-[#59594e] mt-3 max-w-md">
          This event may have been removed or the link may be incorrect.
        </p>
        <Link
          href="/events"
          className="mt-6 px-6 py-3 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase"
          style={monoStyle}
        >
          ← BACK TO LINEUP
        </Link>
      </div>
    );
  }

  const activeTiers = currentEvent.ticket_tiers || currentEvent.tiers || [];
  const startingPrice =
    activeTiers.length > 0 ? Math.min(...activeTiers.map((t: any) => t.price || 0)) : 0;
  const totalSold = activeTiers.reduce((sum: number, t: any) => sum + (t.sold || 0), 0);
  const totalCapacity = activeTiers.reduce((sum: number, t: any) => sum + (t.quantity || 0), 0);
  const totalRemaining = Math.max(0, totalCapacity - totalSold);
  const isSoldOut = totalCapacity > 0 && totalRemaining === 0;
  const isEnded = Boolean(currentEvent.is_ended);
  const coverImage = currentEvent.cover_image_url;

  return (
    <div
      className="w-full min-h-screen bg-[#f5f0e6] text-[#23251d]"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      {/* Top Breadcrumb Strip */}
      <div className="border-b border-[#24261e]/15 bg-[#f5f0e6]">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-9 py-4 flex items-center justify-between gap-4">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-xs uppercase text-[#23251d] hover:underline"
            style={monoStyle}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to lineup</span>
          </Link>
          <span className="text-[11px] uppercase text-[#59594e]" style={monoStyle}>
            {(currentEvent.category || 'EVENT').toUpperCase()} · {currentEvent.city || 'NIGERIA'}
          </span>
        </div>
      </div>

      {/* Hero Section */}
      <section className="mx-auto max-w-[1360px] px-5 sm:px-9 pt-10 pb-8">
        <div className="flex flex-wrap items-center gap-2.5 mb-4" style={monoStyle}>
          <span className="px-3 py-1 rounded-full bg-[#20211f] text-[#d9ed00] text-[11px] uppercase">
            {(currentEvent.category || 'LIVE EVENT').toUpperCase()}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#d7ef00] text-[#23251d] text-[11px] uppercase">
            {totalSold} TICKETS SOLD
          </span>
          {isEnded && (
            <span className="px-3 py-1 rounded-full bg-red-600 text-white text-[11px] uppercase">
              EVENT ENDED
            </span>
          )}
        </div>

        <h1 className="text-[32px] sm:text-[64px] lg:text-[84px] leading-[0.95] tracking-[-0.04em] uppercase font-normal text-[#23251d] break-words">
          {currentEvent.title}
        </h1>

        <p className="mt-4 text-xs sm:text-base text-[#59594e] uppercase break-words" style={monoStyle}>
          {formatDate(currentEvent.event_date)} &nbsp;/&nbsp; {currentEvent.venue || currentEvent.city || 'Lagos'}, Nigeria
        </p>

        {/* Real Event Cover Photo (un-cropped full poster with ambient backdrop) */}
        <div className="mt-6 sm:mt-8 relative w-full rounded-[18px] overflow-hidden bg-[#181b15] border border-[#24261e]/15 flex items-center justify-center min-h-[220px] sm:min-h-[360px] max-h-[420px] sm:max-h-[520px]">
          {coverImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35 pointer-events-none"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverImage}
                alt={currentEvent.title}
                className="relative z-10 max-w-full max-h-[420px] sm:max-h-[520px] w-auto h-auto object-contain"
              />
            </>
          ) : (
            <div className="w-full h-full flex flex-col justify-between p-8 sm:p-12 text-[#d7ef00]">
              <span className="text-xs uppercase" style={monoStyle}>
                VYBETIX OFFICIAL EVENT
              </span>
              <span className="text-3xl sm:text-6xl uppercase tracking-tight leading-none break-words">
                {currentEvent.title}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Main 2-Column Content */}
      <section className="mx-auto max-w-[1360px] px-5 sm:px-9 py-8 pb-20 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10 items-start">
        {/* Left: Story, Facts, Tiers, FAQs */}
        <div className="space-y-10">
          <div>
            <span className="text-xs uppercase text-[#59594e] block mb-2" style={monoStyle}>
              01 / ABOUT THIS EVENT
            </span>
            <p className="text-base sm:text-lg leading-relaxed text-[#23251d]/90 whitespace-pre-line">
              {currentEvent.description ||
                'Join us for an unforgettable live experience powered by Vybetix verified ticketing.'}
            </p>
          </div>

          {/* Key Facts Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-[#24261e]/20">
            <div className="p-5 rounded-2xl bg-[#fff9ed] border border-[#24261e]/15">
              <span className="text-[11px] uppercase text-[#59594e] flex items-center gap-1.5" style={monoStyle}>
                <Calendar className="h-3.5 w-3.5" /> WHEN
              </span>
              <p className="text-lg font-bold text-[#23251d] mt-1.5">{formatDate(currentEvent.event_date)}</p>
            </div>
            <div className="p-5 rounded-2xl bg-[#fff9ed] border border-[#24261e]/15">
              <span className="text-[11px] uppercase text-[#59594e] flex items-center gap-1.5" style={monoStyle}>
                <MapPin className="h-3.5 w-3.5" /> WHERE
              </span>
              <p className="text-lg font-bold text-[#23251d] mt-1.5">
                {currentEvent.venue || currentEvent.city || 'Lagos'}, Nigeria
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-[#fff9ed] border border-[#24261e]/15">
              <span className="text-[11px] uppercase text-[#59594e] flex items-center gap-1.5" style={monoStyle}>
                <Ticket className="h-3.5 w-3.5" /> TICKETS SOLD
              </span>
              <p className="text-lg font-bold text-[#1d3013] mt-1.5">
                {totalSold} sold{totalCapacity > 0 ? ` / ${totalCapacity} total` : ''}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-[#fff9ed] border border-[#24261e]/15">
              <span className="text-[11px] uppercase text-[#59594e] flex items-center gap-1.5" style={monoStyle}>
                <ShieldCheck className="h-3.5 w-3.5" /> ADMISSION
              </span>
              <p className="text-lg font-bold text-[#23251d] mt-1.5">Instant HMAC QR Gate Pass</p>
            </div>
          </div>

          {/* Ticket Tiers Breakdown */}
          {activeTiers.length > 0 && (
            <div className="pt-6 border-t border-[#24261e]/20">
              <span className="text-xs uppercase text-[#59594e] block mb-4" style={monoStyle}>
                02 / AVAILABLE TIERS
              </span>
              <div className="space-y-3">
                {activeTiers.map((tier: any) => {
                  const sold = tier.sold || 0;
                  const remaining = Math.max(0, (tier.quantity || 0) - sold);
                  const tierDisabled = isEnded || remaining === 0;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      disabled={tierDisabled}
                      onClick={() => openCheckout(tier.id)}
                      className="w-full text-left p-5 rounded-2xl bg-[#fff9ed] border border-[#24261e]/15 hover:border-[#23251d] transition-colors flex items-center justify-between gap-4 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      <div>
                        <h3 className="text-lg uppercase font-bold text-[#23251d]">{tier.name}</h3>
                        {tier.description && (
                          <p className="text-sm text-[#59594e] mt-0.5">{tier.description}</p>
                        )}
                        <p className="text-[11px] uppercase text-[#1d3013] mt-1.5" style={monoStyle}>
                          {sold} SOLD · {remaining === 0 ? 'SOLD OUT' : `${remaining} LEFT`}
                        </p>
                      </div>
                      <span className="text-xl font-bold text-[#23251d] shrink-0" style={monoStyle}>
                        {tier.price === 0 ? 'FREE' : formatNaira(tier.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FAQs */}
          <div className="pt-6 border-t border-[#24261e]/20">
            <span className="text-xs uppercase text-[#59594e] block mb-4" style={monoStyle}>
              03 / BEFORE YOU SHOW UP
            </span>
            <div className="space-y-3">
              <details className="rounded-2xl bg-[#fff9ed] border border-[#24261e]/15 p-5">
                <summary className="text-sm font-bold uppercase cursor-pointer text-[#23251d]" style={monoStyle}>
                  How do I receive my pass?
                </summary>
                <p className="text-sm text-[#59594e] mt-3 leading-relaxed">
                  Your pass is issued immediately after Paystack confirmation—sent to your email with a permanent QR code and saved in your Vybetix Ticket Vault (accessible offline at the venue).
                </p>
              </details>
              <details className="rounded-2xl bg-[#fff9ed] border border-[#24261e]/15 p-5">
                <summary className="text-sm font-bold uppercase cursor-pointer text-[#23251d]" style={monoStyle}>
                  What if my phone has low signal at the gate?
                </summary>
                <p className="text-sm text-[#59594e] mt-3 leading-relaxed">
                  You can download or screenshot your pass image, open your cached Ticket Vault offline, or show the QR pass from your confirmation email. Our gate scanner also supports zero-signal verification.
                </p>
              </details>
            </div>
          </div>
        </div>

        {/* Right: Sticky Ticket Stub */}
        <aside className="lg:sticky lg:top-24 rounded-[18px] bg-[#fff9ed] border border-[#24261e]/20 p-7 shadow-xl">
          <span className="text-[11px] uppercase tracking-wider text-[#59594e] block" style={monoStyle}>
            YOUR PASS TO THE NIGHT
          </span>
          <div className="mt-2 text-[44px] leading-none tracking-[-2px] font-bold text-[#23251d]">
            {startingPrice > 0 ? formatNaira(startingPrice) : 'FREE'}
          </div>
          <p className="text-sm text-[#59594e] mt-2">
            Starting tier per person.
          </p>

          <div
            className="mt-4 py-3 border-y border-[#24261e]/15 flex items-center justify-between text-xs uppercase text-[#1d3013]"
            style={monoStyle}
          >
            <span>{totalSold} SOLD</span>
            <span>{totalCapacity > 0 ? `${totalRemaining} LEFT` : 'OPEN ENTRY'}</span>
          </div>

          <button
            type="button"
            disabled={isEnded || isSoldOut}
            onClick={() => openCheckout(null)}
            className="mt-6 w-full h-[56px] rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[13px] uppercase tracking-wider transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            style={monoStyle}
          >
            {isEnded
              ? 'EVENT HAS ENDED'
              : isSoldOut
                ? 'SOLD OUT'
                : startingPrice > 0
                  ? 'GET TICKETS'
                  : 'CLAIM FREE PASSES'}
          </button>

          <div className="mt-5 p-4 rounded-xl bg-[#1d3013] text-[#f4f0e5]">
            <p className="text-[11px] uppercase tracking-wider flex items-center gap-1.5 text-[#d7ef00]" style={monoStyle}>
              <ShieldCheck className="h-4 w-4" /> SAFE & SECURE
            </p>
            <p className="text-xs text-[#f4f0e5]/80 mt-1 leading-relaxed">
              Verified Paystack checkout with instant HMAC-sealed QR gate passes.
            </p>
          </div>
        </aside>
      </section>

      {/* Live Paystack Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        event={currentEvent}
        initialTierId={selectedCheckoutTierId}
      />
    </div>
  );
}
