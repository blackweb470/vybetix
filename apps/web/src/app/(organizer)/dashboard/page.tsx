'use client';

import React, { useMemo, useState } from 'react';
import { useOrganizerEvents } from '../../../hooks/useEvents';
import { useAuth, useMe } from '../../../hooks/useAuth';
import { formatNaira, formatDate } from '../../../lib/utils';
import Link from 'next/link';
import {
  Plus,
  QrCode,
  Calendar,
  Disc,
  Users,
  ArrowUpRight,
  Edit3,
  Share2,
  Ticket,
  AlertCircle,
  Building,
  LayoutDashboard,
  Settings,
  Search,
  CheckCircle2,
} from 'lucide-react';
import { useToast } from '../../../components/ui/toast';

export default function OrganizerDashboardPage() {
  const { user } = useAuth();
  const { data: me } = useMe();
  const { data: events, isLoading, error, refetch } = useOrganizerEvents();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'live' | 'past'>('live');
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleShare = async (slug: string) => {
    const url = `${window.location.origin}/events/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link Copied', description: 'Event link copied to clipboard.', variant: 'success' });
    } catch {
      toast({ title: 'Copy failed', description: `Share manually: ${url}`, variant: 'destructive' });
    }
  };

  const isPayoutVerified = Boolean(
    me?.organizerProfile?.paystack_subaccount_code &&
      me.organizerProfile.account_number !== '0000000000' &&
      me.organizerProfile.bank_name !== 'Settlement Bank'
  );
  const needsPayoutSetup = mounted && me?.role === 'organizer' && !isPayoutVerified;

  const now = new Date();
  const liveEvents = useMemo(
    () => (events || []).filter((ev) => new Date(ev.end_date || ev.event_date) > now),
    [events]
  );
  const pastEvents = useMemo(
    () => (events || []).filter((ev) => new Date(ev.end_date || ev.event_date) <= now),
    [events]
  );

  const displayedEvents = useMemo(() => {
    const base = activeTab === 'live' ? liveEvents : pastEvents;
    if (!searchQuery.trim()) return base;
    const q = searchQuery.toLowerCase();
    return base.filter(
      (ev) =>
        (ev.title || '').toLowerCase().includes(q) ||
        (ev.venue || '').toLowerCase().includes(q) ||
        (ev.city || '').toLowerCase().includes(q)
    );
  }, [activeTab, liveEvents, pastEvents, searchQuery]);

  const totalCapacity =
    events?.reduce(
      (sum, ev) => sum + (ev.ticket_tiers?.reduce((s: number, t: any) => s + (t.quantity || 0), 0) || 0),
      0
    ) || 0;
  const totalSold =
    events?.reduce(
      (sum, ev) => sum + (ev.ticket_tiers?.reduce((s: number, t: any) => s + (t.sold || 0), 0) || 0),
      0
    ) || 0;
  const grossRevenueKobo =
    events?.reduce(
      (sum, ev) =>
        sum + (ev.ticket_tiers?.reduce((s: number, t: any) => s + (t.sold || 0) * (t.price || 0), 0) || 0),
      0
    ) || 0;
  const fillRate = totalCapacity > 0 ? Math.round((totalSold / totalCapacity) * 100) : 0;

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="w-full min-h-screen bg-[#242222] text-[#f4f0e5] pb-24 lg:pb-0"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="mx-auto max-w-[1440px] flex flex-col lg:flex-row min-h-[calc(100vh-76px)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-[240px] shrink-0 flex-col justify-between bg-[#1b1a1a] p-6 border-r border-white/10">
          <div className="space-y-6">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-[#d7ef00] block" style={monoStyle}>
                ORGANIZER STUDIO
              </span>
              <p className="text-base font-bold text-[#f4f0e5] truncate mt-1">
                {mounted ? me?.organizerProfile?.business_name || user?.full_name || 'Organizer' : 'Organizer'}
              </p>
            </div>

            <nav className="flex flex-col gap-1" style={monoStyle}>
              <Link
                href="/dashboard"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#d7ef00] text-[#23251d] text-xs uppercase font-bold"
              >
                <LayoutDashboard className="h-4 w-4" /> Overview
              </Link>
              <Link
                href="/events/create"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[#f4f0e5]/80 hover:bg-white/10 text-xs uppercase transition-colors"
              >
                <Plus className="h-4 w-4 text-[#d7ef00]" /> New Event
              </Link>
              <Link
                href="/dashboard/tickets"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[#f4f0e5]/80 hover:bg-white/10 text-xs uppercase transition-colors"
              >
                <Ticket className="h-4 w-4 text-[#d7ef00]" /> Sales Roster
              </Link>
              <Link
                href="/scan"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[#f4f0e5]/80 hover:bg-white/10 text-xs uppercase transition-colors"
              >
                <QrCode className="h-4 w-4 text-[#d7ef00]" /> Gate Scanner
              </Link>
              <Link
                href="/profile?tab=business"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[#f4f0e5]/80 hover:bg-white/10 text-xs uppercase transition-colors"
              >
                <Building className="h-4 w-4 text-[#d7ef00]" /> Payouts
              </Link>
              <Link
                href="/profile"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[#f4f0e5]/70 hover:bg-white/10 text-xs uppercase transition-colors"
              >
                <Settings className="h-4 w-4" /> Settings
              </Link>
            </nav>
          </div>

          <div className="p-3.5 rounded-xl bg-[#1d3013] border border-[#d7ef00]/20">
            <span className="text-[10px] uppercase text-[#d7ef00] block mb-1" style={monoStyle}>
              PAYOUTS
            </span>
            {isPayoutVerified ? (
              <div className="flex items-center gap-1.5 text-xs text-[#f4f0e5]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#d7ef00] shrink-0" />
                <span>Verified</span>
              </div>
            ) : (
              <Link href="/profile?tab=business" className="text-xs text-[#d7ef00] underline">
                Connect Bank →
              </Link>
            )}
          </div>
        </aside>

        {/* Main Console */}
        <main className="flex-1 p-4 sm:p-8 lg:p-10 space-y-6 min-w-0">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-[#d7ef00] block" style={monoStyle}>
                ORGANIZER STUDIO
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#f4f0e5] mt-1">
                {mounted && user?.full_name ? `${user.full_name.split(' ')[0]}’s Console` : 'Console'}
              </h1>
            </div>

            <div className="hidden sm:flex items-center gap-2" style={monoStyle}>
              <Link
                href="/scan"
                className="h-10 px-4 rounded-full border border-white/20 text-xs uppercase text-[#f4f0e5] hover:border-[#d7ef00] hover:text-[#d7ef00] flex items-center gap-1.5 transition-colors"
              >
                <QrCode className="h-3.5 w-3.5" /> Scanner
              </Link>
              <Link
                href="/events/create"
                className="h-10 px-5 rounded-full bg-[#d7ef00] text-[#23251d] text-xs uppercase font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity"
              >
                <Plus className="h-4 w-4" /> New Event
              </Link>
            </div>
          </div>

          {/* Payout Setup Notice (Only when unverified) */}
          {needsPayoutSetup && (
            <div className="p-4 rounded-2xl bg-[#1d3013] border border-[#d7ef00]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 text-[#d7ef00] shrink-0" />
                <p className="text-xs sm:text-sm text-[#f4f0e5]">
                  Connect your Nigerian bank account to enable automatic Paystack payouts.
                </p>
              </div>
              <Link
                href="/profile?tab=business"
                className="px-4 py-2 rounded-full bg-[#d7ef00] text-[#23251d] text-[11px] uppercase font-bold w-fit shrink-0"
                style={monoStyle}
              >
                Setup Banking →
              </Link>
            </div>
          )}

          {/* Minimalist 2x2 / 4-Column KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: 'Revenue', value: formatNaira(grossRevenueKobo), lime: true },
              { label: 'Sold', value: `${totalSold}/${totalCapacity}`, lime: false },
              { label: 'Fill Rate', value: `${fillRate}%`, lime: false },
              { label: 'Live', value: `${liveEvents.length}`, lime: false },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className={`p-4 sm:p-5 rounded-2xl ${
                  kpi.lime
                    ? 'bg-[#d7ef00] text-[#23251d]'
                    : 'bg-[#fff9ed] text-[#23251d]'
                }`}
              >
                <span className="text-[10px] uppercase opacity-70 block" style={monoStyle}>
                  {kpi.label}
                </span>
                <p className="text-xl sm:text-3xl font-bold tracking-tight mt-1 truncate">{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* Events Panel */}
          <div className="rounded-2xl bg-[#fff9ed] text-[#23251d] overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 sm:p-5 border-b border-[#24261e]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2" style={monoStyle}>
                <button
                  type="button"
                  onClick={() => setActiveTab('live')}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] uppercase transition-colors ${
                    activeTab === 'live' ? 'bg-[#20211f] text-[#d9ed00]' : 'bg-[#f5f0e6] text-[#59594e]'
                  }`}
                >
                  Live ({liveEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('past')}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] uppercase transition-colors ${
                    activeTab === 'past' ? 'bg-[#20211f] text-[#d9ed00]' : 'bg-[#f5f0e6] text-[#59594e]'
                  }`}
                >
                  Past ({pastEvents.length})
                </button>
              </div>

              <div className="relative w-full sm:w-60">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#59594e]" />
                <input
                  type="search"
                  placeholder="Filter events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-9 pr-4 rounded-full border border-[#24261e]/20 bg-[#f5f0e6] text-sm text-[#23251d] placeholder-[#59594e] focus:border-[#23251d] focus:outline-none"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="py-16 flex flex-col items-center gap-3">
                <Disc className="h-7 w-7 text-[#23251d] animate-spin" />
                <span className="text-[11px] uppercase text-[#59594e]" style={monoStyle}>
                  Loading events...
                </span>
              </div>
            ) : error ? (
              <div className="py-14 text-center px-5">
                <p className="text-xs uppercase text-red-600 mb-3" style={monoStyle}>
                  Failed to load events.
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="px-5 py-2.5 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase"
                  style={monoStyle}
                >
                  Retry
                </button>
              </div>
            ) : displayedEvents.length === 0 ? (
              <div className="py-16 text-center px-5 flex flex-col items-center gap-3">
                <Calendar className="h-7 w-7 text-[#59594e]" />
                <p className="text-base font-bold text-[#23251d]">No {activeTab} events</p>
                {activeTab === 'live' && !searchQuery && (
                  <Link
                    href="/events/create"
                    className="mt-1 px-5 py-2.5 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase"
                    style={monoStyle}
                  >
                    + Create Event
                  </Link>
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#24261e]/10">
                {displayedEvents.map((event) => {
                  const soldQty = event.ticket_tiers?.reduce((s: number, t: any) => s + (t.sold || 0), 0) || 0;
                  const totalQty = event.ticket_tiers?.reduce((s: number, t: any) => s + (t.quantity || 0), 0) || 0;
                  const pct = totalQty > 0 ? Math.round((soldQty / totalQty) * 100) : 0;
                  const revenue =
                    event.ticket_tiers?.reduce((s: number, t: any) => s + (t.sold || 0) * (t.price || 0), 0) || 0;

                  return (
                    <div key={event.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4">
                      {/* Event Info */}
                      <div className="flex items-center gap-3.5 flex-1 min-w-0">
                        <div className="h-14 w-14 rounded-xl overflow-hidden bg-[#1d3013] shrink-0">
                          {event.cover_image_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={event.cover_image_url}
                              alt={event.title}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-[#d7ef00] text-[10px] uppercase" style={monoStyle}>
                              LIVE
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-bold text-[#23251d] truncate">{event.title}</h3>
                          <p className="text-xs text-[#59594e] truncate mt-0.5">
                            {formatDate(event.event_date)} · {event.venue || event.city || 'Nigeria'}
                          </p>
                          <div className="flex items-center gap-3 mt-1.5 text-[11px] uppercase" style={monoStyle}>
                            <span className="text-[#1d3013] font-bold">
                              {soldQty}/{totalQty} ({pct}%)
                            </span>
                            <span className="text-[#23251d] font-bold">{formatNaira(revenue)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Responsive Mobile-Friendly Action Grid */}
                      <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-1.5 sm:gap-2 shrink-0" style={monoStyle}>
                        <button
                          type="button"
                          onClick={() => handleShare(event.slug)}
                          className="h-10 px-2.5 sm:px-3 rounded-xl border border-[#24261e]/20 text-[10px] uppercase text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] flex items-center justify-center gap-1 transition-colors"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Share</span>
                        </button>
                        <Link
                          href={`/scan/${event.id}`}
                          className="h-10 px-2.5 sm:px-3 rounded-xl bg-[#20211f] text-[#d9ed00] text-[10px] uppercase flex items-center justify-center gap-1"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          <span>Gate</span>
                        </Link>
                        <Link
                          href={`/events/${event.id}/staff`}
                          className="h-10 px-2.5 sm:px-3 rounded-xl border border-[#24261e]/20 text-[10px] uppercase text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] flex items-center justify-center gap-1 transition-colors"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Staff</span>
                        </Link>
                        <Link
                          href={`/events/${event.slug}/edit`}
                          className="h-10 px-2.5 sm:px-3 rounded-xl border border-[#24261e]/20 text-[10px] uppercase text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] flex items-center justify-center gap-1 transition-colors"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Link>
                        <Link
                          href={`/events/${event.slug}`}
                          className="hidden sm:flex h-10 w-10 rounded-xl border border-[#24261e]/20 text-[#59594e] hover:text-[#23251d] items-center justify-center"
                          title="View public page"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Organizer mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1b1a1a]/95 backdrop-blur-md border-t border-white/10 px-3 py-2 grid grid-cols-4 gap-1"
        style={monoStyle}
      >
        <Link
          href="/dashboard"
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl bg-[#d7ef00] text-[#23251d] text-[10px] uppercase font-bold"
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>Overview</span>
        </Link>
        <Link
          href="/dashboard/tickets"
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[#f4f0e5]/75 text-[10px] uppercase"
        >
          <Ticket className="h-4 w-4" />
          <span>Sales</span>
        </Link>
        <Link
          href="/scan"
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[#f4f0e5]/75 text-[10px] uppercase"
        >
          <QrCode className="h-4 w-4" />
          <span>Scan</span>
        </Link>
        <Link
          href="/events/create"
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[#d7ef00] text-[10px] uppercase"
        >
          <Plus className="h-4 w-4" />
          <span>Create</span>
        </Link>
      </nav>
    </div>
  );
}
