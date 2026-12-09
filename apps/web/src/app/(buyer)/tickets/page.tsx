'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo } from 'react';
import { useMyTickets } from '../../../hooks/useTickets';
import { useAuth } from '../../../hooks/useAuth';
import TicketCard from '../../../components/tickets/TicketCard';
import { downloadTicketPassPng } from '../../../lib/downloadTicket';
import Link from 'next/link';
import {
  Ticket,
  Disc,
  Compass,
  User,
  Search,
  Download,
} from 'lucide-react';

export default function BuyerTicketsPage() {
  const { user } = useAuth();
  const { data: tickets, isLoading, error, refetch } = useMyTickets();
  const [filter, setFilter] = useState<'active' | 'used' | 'ended' | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [savingAll, setSavingAll] = useState(false);

  const isTicketEnded = (ticket: any) => {
    const event = ticket.ticket_tiers?.events;
    if (!event) return false;
    return Boolean(event.is_ended || (event.end_date && new Date(event.end_date) < new Date()));
  };

  const activeCount = useMemo(
    () => (tickets || []).filter((t) => t.status === 'active' && !isTicketEnded(t)).length,
    [tickets]
  );
  const usedCount = useMemo(() => (tickets || []).filter((t) => t.status === 'used').length, [tickets]);
  const totalCount = tickets?.length || 0;

  const filteredTickets = useMemo(() => {
    if (!tickets) return [];
    return tickets.filter((ticket) => {
      const ended = isTicketEnded(ticket);
      if (filter === 'active' && !(ticket.status === 'active' && !ended)) return false;
      if (filter === 'used' && ticket.status !== 'used') return false;
      if (filter === 'ended' && !ended) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const title = (ticket.ticket_tiers?.events?.title || '').toLowerCase();
        const venue = (ticket.ticket_tiers?.events?.venue || '').toLowerCase();
        const holder = (ticket.holder_name || '').toLowerCase();
        if (!title.includes(q) && !venue.includes(q) && !holder.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, filter, searchQuery]);

  const handleSaveAll = async () => {
    if (savingAll || filteredTickets.length === 0) return;
    setSavingAll(true);
    try {
      for (const ticket of filteredTickets) {
        const cardEl = document.querySelector(`[data-ticket-card-id="${ticket.id}"]`);
        const svgEl = cardEl?.querySelector('svg') as SVGSVGElement | null;
        await downloadTicketPassPng(ticket, svgEl);
        await new Promise((r) => setTimeout(r, 220));
      }
    } finally {
      setSavingAll(false);
    }
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="w-full min-h-screen bg-[#f5f0e6] text-[#23251d] pb-24 lg:pb-12"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8 pt-7 sm:pt-10 space-y-6">
        {/* Minimalist Wallet Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#24261e]/15">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#59594e] block" style={monoStyle}>
              PASS WALLET · OFFLINE READY
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#23251d] mt-1">
              {user?.full_name ? `${user.full_name.split(' ')[0]}’s Passes` : 'My Passes'}
            </h1>
          </div>

          <div className="flex items-center gap-2" style={monoStyle}>
            {filteredTickets.length > 0 && (
              <button
                type="button"
                onClick={handleSaveAll}
                disabled={savingAll}
                className="flex-1 sm:flex-none h-10 px-4 rounded-full border border-[#24261e]/25 bg-[#fff9ed] hover:bg-[#d7ef00] hover:border-[#23251d] text-[#23251d] text-[11px] uppercase flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {savingAll ? <Disc className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                <span>Save All ({filteredTickets.length})</span>
              </button>
            )}
            <Link
              href="/events"
              className="flex-1 sm:flex-none h-10 px-4 rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[11px] uppercase flex items-center justify-center transition-colors"
            >
              Find Events ↗
            </Link>
          </div>
        </div>

        {/* Compact 3-Column Summary Strip (Mobile Friendly) */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {[
            { label: 'Upcoming', value: activeCount, highlight: true },
            { label: 'Used', value: usedCount, highlight: false },
            { label: 'Total', value: totalCount, highlight: false },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl p-3.5 sm:p-5 border ${
                stat.highlight
                  ? 'bg-[#d7ef00] border-[#23251d]/15 text-[#23251d]'
                  : 'bg-[#fff9ed] border-[#24261e]/15 text-[#23251d]'
              }`}
            >
              <span className="text-[10px] uppercase opacity-75 block" style={monoStyle}>
                {stat.label}
              </span>
              <p className="text-2xl sm:text-3xl font-bold mt-0.5">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filter Pills & Search */}
        {!isLoading && !error && totalCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1" style={monoStyle}>
              {[
                { id: 'active', label: `Upcoming (${activeCount})` },
                { id: 'used', label: 'Used' },
                { id: 'ended', label: 'Past' },
                { id: 'all', label: 'All' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as any)}
                  className={`px-3.5 py-2 rounded-full text-[11px] uppercase whitespace-nowrap transition-colors border ${
                    filter === tab.id
                      ? 'bg-[#20211f] text-[#d9ed00] border-[#20211f]'
                      : 'bg-[#fff9ed] text-[#23251d] border-[#24261e]/15'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#59594e]" />
              <input
                type="search"
                placeholder="Search passes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-4 rounded-full border border-[#24261e]/20 bg-[#fff9ed] text-sm text-[#23251d] placeholder-[#59594e] focus:border-[#23251d] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Tickets Grid */}
        {isLoading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Disc className="h-7 w-7 text-[#23251d] animate-spin" />
            <span className="text-[11px] uppercase text-[#59594e]" style={monoStyle}>
              Loading passes...
            </span>
          </div>
        ) : error ? (
          <div className="py-14 text-center rounded-2xl bg-[#fff9ed] border border-[#24261e]/15">
            <p className="text-xs uppercase text-red-600 mb-3" style={monoStyle}>
              Could not load passes.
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
        ) : filteredTickets.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-start">
            {filteredTickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))}
          </div>
        ) : totalCount > 0 ? (
          <div className="py-14 text-center rounded-2xl bg-[#fff9ed] border border-[#24261e]/15">
            <p className="text-xs uppercase text-[#59594e]" style={monoStyle}>
              No passes in this filter.
            </p>
          </div>
        ) : (
          <div className="py-16 text-center rounded-2xl bg-[#fff9ed] border border-[#24261e]/15 flex flex-col items-center gap-4 px-5">
            <div className="w-14 h-14 rounded-full bg-[#d7ef00] text-[#23251d] flex items-center justify-center">
              <Ticket className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#23251d]">No tickets yet</h2>
              <p className="text-sm text-[#59594e] mt-1">
                Book an event and your QR passes will appear here automatically.
              </p>
            </div>
            <Link
              href="/events"
              className="px-6 py-3 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase"
              style={monoStyle}
            >
              Explore Events ↗
            </Link>
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Buyer mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#fff9ed]/95 backdrop-blur-md border-t border-[#24261e]/15 px-4 py-2 grid grid-cols-3 gap-1"
        style={monoStyle}
      >
        <Link
          href="/tickets"
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl bg-[#d7ef00] text-[#23251d] text-[10px] uppercase font-bold"
        >
          <Ticket className="h-4 w-4" />
          <span>Passes</span>
        </Link>
        <Link
          href="/events"
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[#59594e] hover:text-[#23251d] text-[10px] uppercase"
        >
          <Compass className="h-4 w-4" />
          <span>Explore</span>
        </Link>
        <Link
          href="/profile"
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[#59594e] hover:text-[#23251d] text-[10px] uppercase"
        >
          <User className="h-4 w-4" />
          <span>Profile</span>
        </Link>
      </nav>
    </div>
  );
}
