'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useEvents } from '../../../hooks/useEvents';
import { formatNaira, formatDate } from '../../../lib/utils';
import { EventDetail } from '../../../types';
import CheckoutModal from '../../../components/tickets/CheckoutModal';
import { SearchableSelect } from '../../../components/ui/searchable-select';

const EVENT_CATEGORIES = [
  { name: 'All', value: 'all' },
  { name: 'Music', value: 'music' },
  { name: 'Tech', value: 'tech' },
  { name: 'Comedy', value: 'comedy' },
  { name: 'Church', value: 'church' },
  { name: 'Sports', value: 'sports' },
  { name: 'Food', value: 'food' },
  { name: 'Other', value: 'other' },
];

const CITIES = ['all', 'Lagos', 'Abuja', 'Port Harcourt', 'Ibadan', 'Enugu'];

function getMinPrice(event: EventDetail): number {
  const tiers = event.ticket_tiers || event.tiers || [];
  if (tiers.length === 0) return 0;
  return Math.min(...tiers.map((t) => t.price || 0));
}

function getSoldCount(event: EventDetail): number {
  const tiers = event.ticket_tiers || event.tiers || [];
  return tiers.reduce((sum, t) => sum + (t.sold || 0), 0);
}

export default function EventsExplorePage() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [category, setCategory] = useState('all');
  const [checkoutEvent, setCheckoutEvent] = useState<EventDetail | null>(null);

  // Support category/city/search deep-links from the landing page (e.g. /events?category=music)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('category');
    const cityParam = params.get('city');
    const qParam = params.get('search');
    if (catParam && EVENT_CATEGORIES.some((c) => c.value === catParam.toLowerCase())) {
      setCategory(catParam.toLowerCase());
    }
    if (cityParam) setCity(cityParam);
    if (qParam) setQuery(qParam);
  }, []);

  const { data: realEvents = [], isLoading, error, refetch } = useEvents({
    search: query || undefined,
    city: city === 'all' ? undefined : city,
    category: category === 'all' ? undefined : category,
    limit: 50,
  });

  const resetFilters = () => {
    setQuery('');
    setCity('all');
    setCategory('all');
  };

  const activeEvents = useMemo(() => realEvents.filter((e) => !e.is_ended), [realEvents]);
  const pastEvents = useMemo(() => realEvents.filter((e) => e.is_ended), [realEvents]);
  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="w-full min-h-screen bg-[#242222] text-[#f4f0e5]"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      {/* Simplified Minimalist Header & Filter Bar */}
      <section className="bg-[#d7ef00] text-[#23251d] px-5 sm:px-9 py-8 border-b border-[#24261e]/15">
        <div className="mx-auto max-w-[1360px] flex flex-col gap-5">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <h1 className="text-[40px] sm:text-[56px] leading-none tracking-[-0.04em] uppercase font-normal">
              EVENTS
            </h1>
            <span className="text-xs uppercase text-[#23251d]/75" style={monoStyle}>
              {isLoading ? 'LOADING...' : `${realEvents.length} LIVE`}
            </span>
          </div>

          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_200px_190px_auto] gap-2.5"
          >
            <input
              type="search"
              placeholder="Search events or venues..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 rounded-xl border border-[#24261e]/25 bg-[#fff9ed] px-4 text-sm text-[#23251d] placeholder-[#59594e] focus:border-[#23251d] focus:outline-none"
            />
            <SearchableSelect
              variant="light"
              searchable={false}
              value={category}
              onChange={setCategory}
              placeholder="All Categories"
              triggerClassName="h-11 rounded-xl border-[#24261e]/25 bg-[#fff9ed] px-4 text-xs uppercase"
              options={EVENT_CATEGORIES.map((c) => ({
                value: c.value,
                label: c.value === 'all' ? 'All Categories' : c.name,
              }))}
            />
            <SearchableSelect
              variant="light"
              searchable={false}
              value={city}
              onChange={setCity}
              placeholder="All Cities"
              triggerClassName="h-11 rounded-xl border-[#24261e]/25 bg-[#fff9ed] px-4 text-xs uppercase"
              options={CITIES.map((c) => ({
                value: c,
                label: c === 'all' ? 'All Cities' : c,
              }))}
            />
            {(query || city !== 'all' || category !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-11 px-4 rounded-xl border border-[#23251d] text-xs uppercase text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors"
                style={monoStyle}
              >
                Reset
              </button>
            )}
          </form>
        </div>
      </section>

      {/* Charcoal Live Events Grid */}
      <section className="mx-auto max-w-[1360px] px-5 sm:px-9 py-10">

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-[15px] bg-[#fff9ed]/10 h-[440px] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-white/15 bg-white/5 p-10 text-center">
            <p className="text-sm uppercase text-red-300 mb-4" style={monoStyle}>
              Could not load events. Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-6 py-3 rounded-full bg-[#d6ed00] text-[#25271e] text-xs uppercase"
              style={monoStyle}
            >
              RETRY
            </button>
          </div>
        ) : realEvents.length === 0 ? (
          <div className="rounded-2xl border border-white/15 bg-white/5 p-12 text-center">
            <h2 className="text-2xl uppercase tracking-tight text-[#f4f0e5]">No events match your filters</h2>
            <p className="text-sm text-[#f4f0e5]/65 mt-2 mb-6">
              Try clearing your filters or check back soon for new drops.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-3 rounded-full bg-[#d6ed00] text-[#25271e] text-xs uppercase"
              style={monoStyle}
            >
              RESET FILTERS ↺
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {(activeEvents.length > 0 ? activeEvents : realEvents).map((event) => {
                const minPrice = getMinPrice(event);
                const soldCount = getSoldCount(event);
                const eventHref = `/events/${event.slug || event.id}`;
                return (
                  <article
                    key={event.id}
                    className="rounded-[15px] bg-[#fff9ed] text-[#25271e] p-4 flex flex-col transition-transform duration-200 hover:-translate-y-1"
                  >
                    <Link
                      href={eventHref}
                      className="block w-full aspect-[4/3] rounded-[10px] overflow-hidden bg-[#1d3013] relative"
                    >
                      {event.cover_image_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={event.cover_image_url}
                          alt={event.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover object-top transition-transform duration-300 hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-end p-5 text-[#d7ef00] text-2xl uppercase leading-none">
                          {event.title}
                        </div>
                      )}
                      <span
                        className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#20211f]/90 text-[#d9ed00] text-[10px] uppercase"
                        style={monoStyle}
                      >
                        {(event.category || 'EVENT').toUpperCase()}
                      </span>
                    </Link>

                    <div className="mt-4 flex-1 flex flex-col">
                      <Link href={eventHref}>
                        <h2 className="text-[24px] leading-[1.06] tracking-[-0.8px] uppercase text-[#25271e] line-clamp-2">
                          {event.title}
                        </h2>
                      </Link>
                      <p className="text-[15px] text-[#5d5d52] mt-2 line-clamp-1">
                        {event.venue || event.city || 'Nigeria'} · {formatDate(event.event_date)}
                      </p>

                      <div
                        className="mt-3 pt-3 border-t border-[#24261e]/15 flex items-center justify-between text-[11px] uppercase text-[#1d3013]"
                        style={monoStyle}
                      >
                        <span>{soldCount} SOLD</span>
                        <span className="font-bold text-[#25271e]">
                          {minPrice > 0 ? `FROM ${formatNaira(minPrice)}` : 'FREE ENTRY'}
                        </span>
                      </div>

                      <div className="mt-4 flex gap-2">
                        {event.is_ended ? (
                          <Link
                            href={eventHref}
                            className="w-full h-12 rounded-full border border-[#24261e]/30 text-[#5d5d52] text-xs uppercase flex items-center justify-center"
                            style={monoStyle}
                          >
                            EVENT ENDED
                          </Link>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setCheckoutEvent(event)}
                              className="flex-1 h-12 rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-xs uppercase transition-colors"
                              style={monoStyle}
                            >
                              GET TICKETS
                            </button>
                            <Link
                              href={eventHref}
                              className="px-4 h-12 rounded-full border border-[#24261e]/35 text-[#25271e] hover:bg-[#25271e] hover:text-[#d7ef00] text-xs uppercase flex items-center justify-center transition-colors"
                              style={monoStyle}
                            >
                              INFO ↗
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {activeEvents.length > 0 && pastEvents.length > 0 && (
              <div className="mt-16 pt-12 border-t border-white/10">
                <h2 className="text-3xl sm:text-5xl uppercase tracking-tight text-[#f4f0e5]/60 mb-6">
                  PAST EVENTS
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 opacity-75">
                  {pastEvents.map((event) => {
                    const soldCount = getSoldCount(event);
                    const eventHref = `/events/${event.slug || event.id}`;
                    return (
                      <Link
                        key={event.id}
                        href={eventHref}
                        className="rounded-[15px] bg-[#fff9ed] text-[#25271e] p-4 flex flex-col"
                      >
                        <div className="w-full h-[200px] rounded-[8px] overflow-hidden bg-[#1d3013]">
                          {event.cover_image_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={event.cover_image_url}
                              alt={event.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover grayscale"
                            />
                          ) : (
                            <div className="w-full h-full flex items-end p-4 text-[#d7ef00] text-xl uppercase">
                              {event.title}
                            </div>
                          )}
                        </div>
                        <h3 className="text-xl uppercase tracking-tight mt-3 line-clamp-1">{event.title}</h3>
                        <p className="text-xs text-[#5d5d52] mt-1" style={monoStyle}>
                          {formatDate(event.event_date)} · {soldCount} SOLD · ENDED
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {checkoutEvent && (
        <CheckoutModal
          isOpen={Boolean(checkoutEvent)}
          onClose={() => setCheckoutEvent(null)}
          event={checkoutEvent}
        />
      )}
    </div>
  );
}
