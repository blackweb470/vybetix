'use client';

import React from 'react';
import Link from 'next/link';
import { useEvents } from '../hooks/useEvents';
import { useAuth } from '../hooks/useAuth';
import { formatNaira, formatDate } from '../lib/utils';
import { EventDetail } from '../types';
import './landing.css';

const LANDING_CATEGORIES = [
  { label: 'Music', value: 'music' },
  { label: 'Tech', value: 'tech' },
  { label: 'Comedy', value: 'comedy' },
  { label: 'Sports', value: 'sports' },
  { label: 'Food & Drinks', value: 'food' },
];

function getEventMinPrice(event: EventDetail): number {
  const tiers = event.ticket_tiers || event.tiers || [];
  if (tiers.length === 0) return 0;
  return Math.min(...tiers.map((t) => t.price || 0));
}

function getEventSoldCount(event: EventDetail): number {
  const tiers = event.ticket_tiers || event.tiers || [];
  return tiers.reduce((sum, t) => sum + (t.sold || 0), 0);
}

function getRoleDashboardHref(role?: string): string {
  if (role === 'admin') return '/admin';
  if (role === 'organizer') return '/dashboard';
  if (role === 'gate_staff') return '/scan';
  return '/tickets';
}

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const { data: realEvents = [], isLoading: isLoadingEvents } = useEvents({ limit: 12 });

  const featuredEvent = realEvents[0] || null;
  const hotDrops = realEvents.slice(0, 6);

  const hostCtaHref =
    isAuthenticated && (user?.role === 'organizer' || user?.role === 'admin')
      ? '/events/create'
      : '/register?role=organizer';

  return (
    <div className="vtx-landing">
      {/* Header */}
      <header className="site-header">
        <div className="vtx-container header-inner">
          <Link href="/" className="vtx-logo">
            vybetix
          </Link>
          <nav className="nav-group" aria-label="Primary">
            <Link href="/events" className="nav-link">
              EVENTS
            </Link>
            <Link href={hostCtaHref} className="nav-link">
              HOST
            </Link>
            {isAuthenticated && user ? (
              <Link href={getRoleDashboardHref(user.role)} className="nav-pill">
                {user.full_name?.split(' ')[0] || 'ACCOUNT'} ↗
              </Link>
            ) : (
              <Link href="/login" className="nav-pill">
                SIGN IN
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="vtx-hero">
          <div className="vtx-container hero-grid">
            <div className="hero-copy">
              <h1 className="hero-headline">
                <span className="hero-the">the</span>
                <span className="hero-line">TICKETING</span>
                <span className="hero-line">PLATFORM FOR</span>
                <span className="hero-line">EVERYONE</span>
              </h1>
              <p className="hero-sub">
                Discover live concerts, comedy, tech summits, and nightlife across Nigeria. Instant verified QR passes.
              </p>
              <div className="hero-actions">
                <Link href="/events" className="pill-dark">
                  EXPLORE EVENTS ↗
                </Link>
                <Link href={hostCtaHref} className="pill-outline">
                  HOST AN EVENT
                </Link>
              </div>
            </div>

            {/* Featured Live Event Card */}
            <article className="hero-ticket">
              {featuredEvent ? (
                <>
                  <div className="hero-ticket-badge">FEATURED EVENT</div>
                  <Link
                    href={`/events/${featuredEvent.slug || featuredEvent.id}`}
                    className="hero-ticket-cover-wrap"
                  >
                    {featuredEvent.cover_image_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={featuredEvent.cover_image_url}
                        alt={featuredEvent.title}
                        className="hero-ticket-img"
                      />
                    ) : (
                      <div className="hero-ticket-placeholder">LIVE</div>
                    )}
                  </Link>
                  <div className="hero-ticket-body">
                    <Link href={`/events/${featuredEvent.slug || featuredEvent.id}`}>
                      <h2 className="hero-ticket-title">{featuredEvent.title}</h2>
                    </Link>
                    <p className="hero-ticket-sub">
                      {featuredEvent.venue || featuredEvent.city || 'Lagos'} · {formatDate(featuredEvent.event_date)}
                    </p>
                    <div className="hero-ticket-meta">
                      <span>{getEventSoldCount(featuredEvent)} sold</span>
                      <span>
                        {getEventMinPrice(featuredEvent) > 0
                          ? `From ${formatNaira(getEventMinPrice(featuredEvent))}`
                          : 'FREE'}
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/events/${featuredEvent.slug || featuredEvent.id}`}
                    className="pill-get-tickets"
                  >
                    GET TICKETS ↗
                  </Link>
                </>
              ) : (
                <>
                  <div className="hero-ticket-badge">VYBETIX LIVE</div>
                  <div className="hero-ticket-placeholder hero-ticket-placeholder-lg">
                    {isLoadingEvents ? 'LOADING...' : 'LIVE PASSES'}
                  </div>
                  <div className="hero-ticket-body">
                    <h2 className="hero-ticket-title">
                      {isLoadingEvents ? 'LOADING LINEUP' : 'VERIFIED EVENTS'}
                    </h2>
                    <p className="hero-ticket-sub">
                      {isLoadingEvents
                        ? 'Fetching live events...'
                        : 'Browse upcoming shows and claim instant QR passes.'}
                    </p>
                  </div>
                  <Link href="/events" className="pill-get-tickets">
                    BROWSE EVENTS ↗
                  </Link>
                </>
              )}
            </article>
          </div>
        </section>

        {/* Live Events / Hot Drops */}
        <section className="hot-drops" id="events">
          <div className="vtx-container">
            <div className="section-head">
              <div>
                <p className="section-kicker">ON SALE NOW</p>
                <h2 className="hot-drops-heading">HOT DROPS</h2>
              </div>
              <Link href="/events" className="pill-lime">
                VIEW ALL EVENTS ↗
              </Link>
            </div>

            {isLoadingEvents ? (
              <div className="drops-grid">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="drop-skeleton" />
                ))}
              </div>
            ) : hotDrops.length > 0 ? (
              <div className="drops-grid">
                {hotDrops.map((event) => {
                  const minPrice = getEventMinPrice(event);
                  const soldCount = getEventSoldCount(event);
                  const eventHref = `/events/${event.slug || event.id}`;
                  return (
                    <article key={event.id} className="drop-card">
                      <Link href={eventHref} className="drop-cover-wrap">
                        {event.cover_image_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={event.cover_image_url}
                            alt={event.title}
                            className="drop-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="drop-cover-fallback">{event.title}</div>
                        )}
                      </Link>

                      <div className="drop-body">
                        <Link href={eventHref}>
                          <h3 className="drop-title">{event.title}</h3>
                        </Link>
                        <p className="drop-sub">
                          {event.venue || event.city || 'Nigeria'} · {formatDate(event.event_date)}
                        </p>
                        <div className="drop-stats">
                          <span>{soldCount} sold</span>
                          <span>{minPrice > 0 ? `From ${formatNaira(minPrice)}` : 'FREE'}</span>
                        </div>
                      </div>

                      <Link href={eventHref} className="drop-pill">
                        GET TICKETS ↗
                      </Link>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-drops">
                <p>No live events published yet.</p>
                <Link href={hostCtaHref} className="pill-lime">
                  BE THE FIRST TO HOST ↗
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Categories */}
        <section className="categories-band">
          <div className="vtx-container categories-inner">
            <div>
              <p className="section-kicker-dark">EXPLORE BY VIBE</p>
              <h2 className="categories-heading">VYBETIX FOR ALL</h2>
            </div>
            <div className="category-chips">
              {LANDING_CATEGORIES.map((cat) => {
                const count = realEvents.filter(
                  (e) => (e.category || '').toLowerCase() === cat.value
                ).length;
                return (
                  <Link
                    key={cat.value}
                    href={`/events?category=${cat.value}`}
                    className="category-chip"
                  >
                    <span>{cat.label}</span>
                    {count > 0 && <span className="category-chip-count">{count}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Organizer + Security Band */}
        <section className="seller-band" id="organizers">
          <div className="vtx-container seller-grid">
            <div>
              <p className="section-kicker-lime">FOR ORGANIZERS</p>
              <h2 className="seller-headline">SELL YOUR EVENT ON VYBETIX</h2>
              <p className="seller-sub">
                Direct Paystack payouts, fraud-proof HMAC QR passes, and offline-ready gate scanning for every venue.
              </p>
              <Link href={hostCtaHref} className="pill-lime seller-cta">
                HOST AN EVENT ↗
              </Link>
            </div>

            <div className="trust-grid">
              <div className="trust-card">
                <span className="trust-tag">01</span>
                <h3>TRUSTED PAYOUTS</h3>
                <p>Automated Paystack settlements straight to your bank account.</p>
              </div>
              <div className="trust-card">
                <span className="trust-tag">02</span>
                <h3>VERIFIED PASSES</h3>
                <p>Signed HMAC QR tickets that prevent screenshots and duplicates.</p>
              </div>
              <div className="trust-card">
                <span className="trust-tag">03</span>
                <h3>OFFLINE GATE SCAN</h3>
                <p>Check in attendees even when venue mobile network drops.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer" id="contact">
        <div className="vtx-container footer-inner">
          <div className="footer-brand">
            <span className="footer-wordmark">vybetix</span>
            <span className="footer-copy">© {new Date().getFullYear()} Vybetix Platforms Ltd.</span>
          </div>
          <div className="footer-links">
            <Link href="/events" className="footer-link">
              EVENTS
            </Link>
            <Link href={hostCtaHref} className="footer-link">
              HOST
            </Link>
            <Link href="/tickets" className="footer-link">
              MY TICKETS
            </Link>
            <a href="mailto:hello@vybetix.com" className="footer-link">
              HELLO@VYBETIX.COM
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
