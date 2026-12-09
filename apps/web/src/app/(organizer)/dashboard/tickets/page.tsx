'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useOrganizerTickets } from '../../../../hooks/useTickets';
import { Disc, Ticket, CheckCircle2, XCircle, Search, ArrowLeft, Download } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function OrganizerTicketsPage() {
  const { data: tickets, isLoading, error, refetch } = useOrganizerTickets();
  const [filter, setFilter] = useState<'all' | 'active' | 'used' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTickets = useMemo(() => {
    if (!tickets) return [];
    return tickets.filter((ticket) => {
      if (filter !== 'all' && ticket.status !== filter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = (ticket.holder_name || '').toLowerCase().includes(query);
        const matchesEmail = (ticket.holder_email || '').toLowerCase().includes(query);
        const matchesEvent = (ticket.ticket_tiers?.events?.title || '').toLowerCase().includes(query);
        const matchesId = (ticket.id || '').toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesEvent && !matchesId) return false;
      }
      return true;
    });
  }, [tickets, filter, searchQuery]);

  const totalSold = tickets?.length || 0;
  const activeCount = (tickets || []).filter((t) => t.status === 'active').length;
  const usedCount = (tickets || []).filter((t) => t.status === 'used').length;
  const checkInRate = totalSold > 0 ? Math.round((usedCount / totalSold) * 100) : 0;

  const handleExportCsv = () => {
    if (!filteredTickets.length) return;
    const headers = ['Ticket ID', 'Attendee Name', 'Email', 'Phone', 'Event', 'Tier', 'Status', 'Purchased At', 'Scanned At'];
    const rows = filteredTickets.map((t) => [
      t.id,
      t.holder_name || '',
      t.holder_email || '',
      t.holder_phone || '',
      t.ticket_tiers?.events?.title || '',
      t.ticket_tiers?.name || '',
      t.status || '',
      t.created_at || '',
      t.scanned_at || '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vybetix-tickets-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="w-full min-h-screen bg-[#f5f0e6] text-[#23251d] px-5 sm:px-9 py-8 sm:py-10"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="mx-auto max-w-[1360px] space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#24261e]/15">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs uppercase text-[#59594e] hover:text-[#23251d] mb-3"
              style={monoStyle}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
            </Link>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#23251d]">
              Ticket Sales &amp; Attendee Roster
            </h1>
            <p className="text-sm text-[#59594e] mt-1">
              Track every pass sold and checked in across your hosted events.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!filteredTickets.length}
            className="px-5 py-2.5 rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-xs uppercase flex items-center gap-2 w-fit disabled:opacity-45 transition-colors"
            style={monoStyle}
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        {/* Summary KPIs */}
        {!isLoading && tickets && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Sold', value: totalSold },
              { label: 'Active (Unscanned)', value: activeCount },
              { label: 'Checked In', value: usedCount },
              { label: 'Check-In Rate', value: `${checkInRate}%` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-[#fff9ed] border border-[#24261e]/15 p-5 shadow-sm"
              >
                <span className="text-[11px] uppercase text-[#59594e] block" style={monoStyle}>
                  {stat.label}
                </span>
                <p className="text-3xl font-bold text-[#23251d] mt-1.5">{stat.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Table Card */}
        <div className="rounded-2xl bg-[#fff9ed] border border-[#24261e]/15 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-[#24261e]/15 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto" style={monoStyle}>
              {[
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'used', label: 'Checked In' },
                { id: 'cancelled', label: 'Cancelled' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as any)}
                  className={`px-4 py-2 rounded-full text-xs uppercase whitespace-nowrap transition-colors border ${
                    filter === tab.id
                      ? 'bg-[#20211f] text-[#d9ed00] border-[#20211f]'
                      : 'bg-[#f5f0e6] text-[#23251d] border-[#24261e]/15 hover:border-[#23251d]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#59594e]" />
              <input
                type="search"
                placeholder="Search attendee, email, or event..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-9 pr-4 rounded-full border border-[#24261e]/20 bg-[#f5f0e6] text-sm text-[#23251d] placeholder-[#59594e] focus:border-[#23251d] focus:outline-none"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <Disc className="h-8 w-8 text-[#23251d] animate-spin" />
              <span className="text-xs uppercase text-[#59594e]" style={monoStyle}>
                Loading ticket roster...
              </span>
            </div>
          ) : error ? (
            <div className="text-center py-20 px-6 flex flex-col items-center gap-4">
              <p className="text-xs uppercase text-red-600" style={monoStyle}>
                Failed to load tickets.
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
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#24261e]/15 bg-[#f5f0e6]" style={monoStyle}>
                    <th className="p-4 text-[10px] uppercase text-[#59594e]">Attendee</th>
                    <th className="p-4 text-[10px] uppercase text-[#59594e]">Event &amp; Tier</th>
                    <th className="p-4 text-[10px] uppercase text-[#59594e]">Status</th>
                    <th className="p-4 text-[10px] uppercase text-[#59594e]">Timestamp</th>
                    <th className="p-4 text-[10px] uppercase text-[#59594e] text-right">Pass Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#24261e]/10">
                  {filteredTickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-[#f5f0e6]/60 transition-colors">
                      <td className="p-4">
                        <p className="text-sm font-bold text-[#23251d]">{ticket.holder_name || 'Guest'}</p>
                        <p className="text-xs text-[#59594e]">{ticket.holder_email}</p>
                        {ticket.holder_phone && (
                          <p className="text-[11px] text-[#59594e]" style={monoStyle}>
                            {ticket.holder_phone}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        <p className="text-sm font-bold text-[#23251d] line-clamp-1">
                          {ticket.ticket_tiers?.events?.title || 'Event'}
                        </p>
                        <span
                          className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#f5f0e6] border border-[#24261e]/15 text-[10px] uppercase text-[#23251d]"
                          style={monoStyle}
                        >
                          {ticket.ticket_tiers?.name || 'General'}
                        </span>
                      </td>
                      <td className="p-4" style={monoStyle}>
                        {ticket.status === 'used' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1d3013] text-[#d7ef00] text-[10px] uppercase">
                            <CheckCircle2 className="h-3 w-3" /> Checked In
                          </span>
                        ) : ticket.status === 'cancelled' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[10px] uppercase">
                            <XCircle className="h-3 w-3" /> Cancelled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#d7ef00] text-[#23251d] text-[10px] uppercase">
                            <Ticket className="h-3 w-3" /> Active
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-[11px] text-[#59594e]" style={monoStyle}>
                        <div>Bought: {formatDate(ticket.created_at)}</div>
                        {ticket.status === 'used' && ticket.scanned_at && (
                          <div className="text-[#1d3013] font-bold">
                            Scanned: {formatDate(ticket.scanned_at, 'MMM d, h:mm a')}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <span
                          className="text-xs px-2.5 py-1 rounded-lg bg-[#f5f0e6] border border-[#24261e]/15 text-[#23251d]"
                          style={monoStyle}
                        >
                          #{ticket.id.split('-')[0]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-20 text-center flex flex-col items-center gap-3 px-6">
              <Ticket className="h-8 w-8 text-[#59594e]" />
              <p className="text-sm font-bold text-[#23251d]">No tickets found</p>
              <p className="text-xs text-[#59594e]">
                {searchQuery ? 'Try adjusting your search query.' : 'Sold tickets will appear here automatically.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
