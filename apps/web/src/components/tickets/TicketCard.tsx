'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { BuyerTicket } from '../../types';
import { formatDate } from '../../lib/utils';
import { downloadTicketPassPng } from '../../lib/downloadTicket';
import { MapPin, QrCode, Download, ArrowUpRight, CheckCircle2, Calendar, Disc } from 'lucide-react';

interface TicketCardProps {
  ticket: BuyerTicket;
}

export default function TicketCard({ ticket }: TicketCardProps) {
  const [showQR, setShowQR] = useState(false);
  const [saving, setSaving] = useState(false);
  const hiddenQrRef = useRef<HTMLDivElement | null>(null);

  const event = ticket.ticket_tiers?.events;
  const tierName = ticket.ticket_tiers?.name || 'General';
  const eventTitle = event?.title || 'Vybetix Event';
  const coverImage = event?.cover_image_url;
  const venue = event?.venue || 'Venue confirmed';
  const qrValue = ticket.qr_token || ticket.id;

  const viewPassUrl = `/tickets/view?id=${ticket.id}${
    ticket.qr_token ? `&token=${encodeURIComponent(ticket.qr_token)}` : ''
  }`;

  const isUsed = ticket.status === 'used';
  const isCancelled = ticket.status === 'cancelled';
  const isActive = ticket.status === 'active';

  const handleSaveTicket = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const svgEl = hiddenQrRef.current?.querySelector('svg') as SVGSVGElement | null;
      await downloadTicketPassPng(ticket, svgEl);
    } finally {
      setSaving(false);
    }
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <article
      data-ticket-card-id={ticket.id}
      className="flex flex-col rounded-2xl bg-[#fff9ed] text-[#23251d] border border-[#24261e]/15 shadow-sm overflow-hidden"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      {/* Hidden QR SVG used for instant one-tap PNG export even when QR panel is collapsed */}
      <div ref={hiddenQrRef} className="sr-only" aria-hidden="true">
        <QRCodeSVG value={qrValue} size={240} level="H" fgColor="#000000" bgColor="#FFFFFF" />
      </div>

      {/* Compact Event Header */}
      <div className="p-4 flex items-center gap-3.5 border-b border-[#24261e]/10">
        <div className="h-14 w-14 rounded-xl overflow-hidden bg-[#1d3013] shrink-0">
          {coverImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={coverImage} alt={eventTitle} loading="lazy" decoding="async" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-[#d7ef00] text-[10px] uppercase" style={monoStyle}>
              PASS
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1" style={monoStyle}>
            <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#f5f0e6] text-[#23251d] border border-[#24261e]/15 truncate max-w-[130px]">
              {tierName}
            </span>
            {isActive && (
              <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#d7ef00] text-[#23251d] font-bold">
                ACTIVE
              </span>
            )}
            {isUsed && (
              <span className="inline-flex items-center gap-1 text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#1d3013] text-[#d7ef00]">
                <CheckCircle2 className="h-2.5 w-2.5" /> USED
              </span>
            )}
            {isCancelled && (
              <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                CANCELLED
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-[#23251d] leading-tight line-clamp-1">{eventTitle}</h3>
          <p className="text-xs text-[#59594e] mt-0.5 truncate flex items-center gap-1">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{venue}</span>
          </p>
        </div>
      </div>

      {/* Key Pass Info */}
      <div className="p-4 flex flex-col gap-3.5 flex-1">
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#f5f0e6] p-3">
          <div className="min-w-0">
            <span className="text-[9px] uppercase text-[#59594e] block" style={monoStyle}>
              ATTENDEE
            </span>
            <span className="text-xs font-bold text-[#23251d] truncate block mt-0.5">
              {ticket.holder_name}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[9px] uppercase text-[#59594e] block" style={monoStyle}>
              DATE / REF
            </span>
            <span className="text-xs font-bold text-[#23251d] block mt-0.5 truncate">
              {event?.event_date ? formatDate(event.event_date, 'MMM d') : `#${ticket.id.slice(0, 6)}`}
            </span>
          </div>
        </div>

        {/* Inline Expandable QR */}
        {showQR && isActive && (
          <div className="rounded-xl bg-white border border-[#24261e]/15 p-4 flex flex-col items-center gap-2">
            <QRCodeSVG value={qrValue} size={196} level="H" fgColor="#000000" bgColor="#FFFFFF" />
            <span className="text-[10px] uppercase text-[#59594e]" style={monoStyle}>
              REF #{ticket.id.slice(0, 8).toUpperCase()}
            </span>
          </div>
        )}

        {/* Clean Action Bar */}
        <div className="mt-auto grid grid-cols-2 gap-2" style={monoStyle}>
          {isActive ? (
            <button
              type="button"
              onClick={() => setShowQR(!showQR)}
              className="h-11 rounded-xl bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>{showQR ? 'Hide QR' : 'Show QR'}</span>
            </button>
          ) : (
            <Link
              href={viewPassUrl}
              className="h-11 rounded-xl border border-[#24261e]/20 text-[#23251d] text-[11px] uppercase flex items-center justify-center gap-1.5"
            >
              <span>View</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}

          <button
            type="button"
            onClick={handleSaveTicket}
            disabled={saving}
            className="h-11 rounded-xl border border-[#24261e]/25 bg-[#f5f0e6] hover:bg-[#d7ef00] hover:border-[#23251d] text-[#23251d] text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {saving ? <Disc className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>Save Pass</span>
          </button>
        </div>

        {isActive && (
          <Link
            href={viewPassUrl}
            target="_blank"
            className="text-center text-[10px] uppercase text-[#59594e] hover:text-[#23251d] flex items-center justify-center gap-1 pt-0.5"
            style={monoStyle}
          >
            <Calendar className="h-3 w-3" />
            <span>Open Full Printable Pass ↗</span>
          </Link>
        )}
      </div>
    </article>
  );
}
