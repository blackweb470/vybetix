'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useEvents, useUniversities } from '../hooks/useEvents';
import { useAuth } from '../hooks/useAuth';
import { formatNaira, formatDate } from '../lib/utils';
import { EventDetail } from '../types';
import CheckoutModal from '../components/tickets/CheckoutModal';
import './landing.css';

const LANDING_CATEGORIES = [
  { label: 'MUSIC', value: 'music' },
  { label: 'TECH', value: 'tech' },
  { label: 'COMEDY', value: 'comedy' },
  { label: 'SPORTS', value: 'sports' },
  { label: 'FOOD & DRINKS', value: 'food' },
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
  const { data: universities = [] } = useUniversities();

  const [checkoutEvent, setCheckoutEvent] = useState<EventDetail | null>(null);
  const sellerSectionRef = useRef<HTMLElement | null>(null);
  const sellerBgRef = useRef<HTMLImageElement | null>(null);

  // Scroll-triggered reveals + subtle parallax on Seller band (respects prefers-reduced-motion)
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealTargets = document.querySelectorAll('.vtx-landing .tickets-chapter, .vtx-landing .hot-drops, .vtx-landing .community');

    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealTargets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealTargets.forEach((el) => observer.observe(el));

    let ticking = false;
    const updateParallax = () => {
      const section = sellerSectionRef.current;
      const bg = sellerBgRef.current;
      if (section && bg) {
        const rect = section.getBoundingClientRect();
        const vh = window.innerHeight;
        if (rect.bottom > 0 && rect.top < vh) {
          const progress = (vh - rect.top) / (vh + rect.height);
          const offset = Math.max(-30, Math.min(30, (progress - 0.5) * 60));
          bg.style.transform = `translateY(${offset}px)`;
        }
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Derive real event imagery (zero dummy stock photos)
  const featuredEvent = realEvents[0] || null;
  const eventsWithCovers = useMemo(
    () => realEvents.filter((e) => Boolean(e.cover_image_url)),
    [realEvents]
  );

  const chapterPhotoEvent = eventsWithCovers[1] || eventsWithCovers[0] || null;
  const sellerBgEvent = eventsWithCovers[2] || eventsWithCovers[0] || null;
  const hotDrops = realEvents.slice(0, 6);
  const collageEvents = useMemo(() => {
    const list: EventDetail[] = [];
    for (let i = 0; i < 4; i++) {
      if (eventsWithCovers[i]) {
        list.push(eventsWithCovers[i]);
      } else if (realEvents[i]) {
        list.push(realEvents[i]);
      }
    }
    return list;
  }, [eventsWithCovers, realEvents]);

  const trustCampuses = useMemo(() => {
    if (universities && universities.length > 0) {
      return universities
        .slice(0, 4)
        .map((u: any) => (u.short_code || u.name || '').toUpperCase())
        .filter(Boolean);
    }
    return ['UNILAG', 'OAU', 'UI', 'LASU'];
  }, [universities]);

  const hostCtaHref =
    isAuthenticated && (user?.role === 'organizer' || user?.role === 'admin')
      ? '/events/create'
      : '/register?role=organizer';

  return (
    <div className="vtx-landing">
      {/* Header */}
      <header className="site-header">
        <Link href="/" className="vtx-logo">
          vybetix
        </Link>
        <nav className="nav-group" aria-label="Primary">
          <Link href="/events" className="nav-link">
            EVENTS
          </Link>
          <Link href={hostCtaHref} className="nav-link">
            ORGANIZERS
          </Link>
          <a href="#contact" className="nav-link">
            CONTACT
          </a>
          {isAuthenticated && user ? (
            <Link href={getRoleDashboardHref(user.role)} className="nav-pill">
              {user.full_name?.split(' ')[0] || 'ACCOUNT'} ↗
            </Link>
          ) : (
            <Link href="/login" className="nav-pill">
              SIGN IN / SIGN UP
            </Link>
          )}
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="vtx-hero">
          <h1 className="hero-headline">
            <span className="hero-ticketing-measure">
              <span className="hero-the">THE</span>
              <span className="hero-line-wrap">
                <span className="hero-line hero-line-1">TICKETING</span>
              </span>
            </span>
            <span className="hero-line-wrap">
              <span className="hero-line hero-line-2">PLATFORM FOR</span>
            </span>
            <span className="hero-line-wrap">
              <span className="hero-line hero-line-3">EVERYONE</span>
            </span>
          </h1>

          <div className="halftone halftone-lime hero-halftone" aria-hidden="true" />

          {/* Floating Featured Live Event Card */}
          <article className="hero-ticket">
            {featuredEvent ? (
              <>
                <div className="hero-ticket-row">
                  {featuredEvent.cover_image_url ? (
                    <Link href={`/events/${featuredEvent.slug || featuredEvent.id}`} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={featuredEvent.cover_image_url}
                        alt={featuredEvent.title}
                        className="hero-ticket-img"
                      />
                    </Link>
                  ) : (
                    <div className="hero-ticket-placeholder">LIVE</div>
                  )}
                  <div className="min-w-0">
                    <Link href={`/events/${featuredEvent.slug || featuredEvent.id}`}>
                      <h2 className="hero-ticket-title">{featuredEvent.title}</h2>
                    </Link>
                    <p className="hero-ticket-sub">
                      {featuredEvent.venue || featuredEvent.city || 'Lagos'} · {formatDate(featuredEvent.event_date)}
                    </p>
                    <p className="hero-ticket-meta">
                      {getEventSoldCount(featuredEvent)} sold ·{' '}
                      {getEventMinPrice(featuredEvent) > 0
                        ? `From ${formatNaira(getEventMinPrice(featuredEvent))}`
                        : 'FREE'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="pill-get-tickets"
                  onClick={() => setCheckoutEvent(featuredEvent)}
                >
                  get tickets
                </button>
              </>
            ) : (
              <>
                <div className="hero-ticket-row">
                  <div className="hero-ticket-placeholder">VYBETIX</div>
                  <div>
                    <h2 className="hero-ticket-title">
                      {isLoadingEvents ? 'LOADING LINEUP' : 'LIVE EVENTS'}
                    </h2>
                    <p className="hero-ticket-sub">
                      {isLoadingEvents
                        ? 'Fetching live events...'
                        : 'Verified passes across Nigeria'}
                    </p>
                  </div>
                </div>
                <Link href="/events" className="pill-get-tickets">
                  browse events
                </Link>
              </>
            )}
          </article>

          <div className="hero-trust">
            <span>TRUSTED BY</span>
            <div className="hero-trust-logos">
              {trustCampuses.map((campus) => (
                <span key={campus}>{campus}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 1: Categories */}
        <section className="tickets-chapter" id="about">
          <div className="tickets-grid">
            <h2 className="tickets-heading">
              vybetix
              <br />
              for all
            </h2>
            <div className="tickets-photo-wrap">
              {chapterPhotoEvent?.cover_image_url ? (
                <Link href={`/events/${chapterPhotoEvent.slug || chapterPhotoEvent.id}`} className="block w-full h-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={chapterPhotoEvent.cover_image_url}
                    alt={chapterPhotoEvent.title}
                    className="tickets-photo"
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
              ) : (
                <div className="w-full h-full bg-[#1d3013] text-[#d7ef00] flex flex-col justify-between p-8">
                  <span style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace", fontSize: 12 }}>
                    LIVE ACROSS NIGERIA
                  </span>
                  <span className="text-4xl uppercase tracking-tight leading-none">
                    CONCERTS · COMEDY · TECH · NIGHTLIFE
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="halftone halftone-cream tickets-halftone" aria-hidden="true" />

          <div className="category-list">
            {LANDING_CATEGORIES.map((cat) => {
              const count = realEvents.filter(
                (e) => (e.category || '').toLowerCase() === cat.value
              ).length;
              return (
                <div key={cat.value} className="category-item">
                  <Link href={`/events?category=${cat.value}`} className="category-link">
                    <span>{cat.label}</span>
                    {count > 0 && <span className="category-count">{count} LIVE ↗</span>}
                  </Link>
                  <div className="category-rule" />
                </div>
              );
            })}
            <div className="tickets-shop-wrap">
              <Link href="/events" className="pill-shop-now">
                explore all events
              </Link>
            </div>
          </div>
        </section>

        {/* Chapter 2: Sell your event */}
        <section className="seller-chapter" id="seller" ref={sellerSectionRef}>
          {sellerBgEvent?.cover_image_url && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={sellerBgRef}
              src={sellerBgEvent.cover_image_url}
              alt={sellerBgEvent.title}
              className="seller-bg"
              loading="lazy"
              decoding="async"
            />
          )}
          <div className="seller-scrim" aria-hidden="true" />
          <div className="halftone halftone-court seller-halftone" aria-hidden="true" />
          <div className="seller-copy">
            <h2 className="seller-headline">
              SELL YOUR
              <br />
              EVENT ON
              <br />
              VYBETIX
            </h2>
            <p className="seller-sub">
              Instant Paystack split payouts, fraud-proof HMAC QR passes, and offline-ready gate scanning for every venue.
            </p>
            <Link href={hostCtaHref} className="pill-shop-now">
              host an event
            </Link>
          </div>
        </section>

        {/* Chapter 3: Hot Drops (Real Live Events) */}
        <section className="hot-drops" id="hot-drops">
          <div className="hot-drops-head">
            <h2 className="hot-drops-heading">HOT DROPS</h2>
            <Link href="/events" className="pill-shop-now">
              view full lineup ↗
            </Link>
          </div>
          <div className="halftone halftone-dark hot-drops-halftone" aria-hidden="true" />

          {isLoadingEvents ? (
            <div className="mt-16 text-sm uppercase tracking-widest text-[#f4f0e5]/60">
              Loading live events...
            </div>
          ) : hotDrops.length > 0 ? (
            <div className="drops-row">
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
                        <div className="w-full h-full bg-[#1d3013] text-[#d7ef00] flex items-end p-5 text-2xl uppercase leading-none">
                          {event.title}
                        </div>
                      )}
                    </Link>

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

                    <div className="drop-pill-wrap">
                      <button
                        type="button"
                        className="drop-pill"
                        onClick={() => setCheckoutEvent(event)}
                      >
                        get tickets
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-16 p-8 rounded-2xl border border-white/15 bg-white/5 max-w-md">
              <p className="text-[#f4f0e5] text-lg uppercase">No live events published yet.</p>
              <Link href={hostCtaHref} className="pill-shop-now mt-5">
                be the first to host ↗
              </Link>
            </div>
          )}
        </section>

        {/* Chapter 4: Safe and Secure */}
        <section className="safety-band">
          <div className="halftone halftone-dark safety-halftone" aria-hidden="true" />
          <div className="safety-grid">
            <h2 className="safety-heading">
              safe and
              <br />
              secure
            </h2>
            <div className="safety-marks">
              <div className="safety-item">
                <svg className="safety-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="9.5" cy="12" r="6" />
                  <circle cx="14.5" cy="12" r="6" />
                </svg>
                <span className="safety-caption">TRUSTED</span>
              </div>
              <div className="safety-item">
                <svg className="safety-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2.5l2.2 2.2 3.1-.4.7 3 2.8 1.5-1.1 2.9 1.1 2.9-2.8 1.5-.7 3-3.1-.4L12 21.5l-2.2-2.2-3.1.4-.7-3-2.8-1.5 1.1-2.9-1.1-2.9 2.8-1.5.7-3 3.1.4L12 2.5z" />
                  <circle cx="12" cy="12" r="3.5" />
                </svg>
                <span className="safety-caption">VERIFIED</span>
              </div>
              <div className="safety-item">
                <svg className="safety-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="5" />
                  <circle cx="12" cy="12" r="1.5" />
                </svg>
                <span className="safety-caption">SECURE</span>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 5: Community (Powered by Real Event Photos) */}
        <section className="community" id="community">
          <h2 className="community-statement">
            JOIN THE
            <br />
            LARGEST
            <br />
            TICKETING
            <br />
            COMMUNITY
            <br />
            IN AFRICA
          </h2>
          <p className="community-copy">
            We’re building a platform that connects event organizers and attendees across Nigeria. Whether you’re planning a concert, comedy night, or tech summit—Vybetix has you covered.
          </p>
          <div className="halftone halftone-lime community-halftone" aria-hidden="true" />

          {collageEvents.length > 0 && (
            <div className="collage">
              {collageEvents.map((ev, idx) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.slug || ev.id}`}
                  className={`collage-sq collage-${idx + 1}`}
                  aria-label={ev.title}
                >
                  {ev.cover_image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={ev.cover_image_url}
                      alt={ev.title}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#1d3013] text-[#d7ef00] p-4 flex items-end text-sm uppercase">
                      {ev.title}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Contact Band */}
        <section className="contact-band" id="contact">
          <h2 className="contact-heading">contact us</h2>
          <div className="social-bar">
            <a href="https://instagram.com/vybetix" target="_blank" rel="noopener noreferrer" className="social-link">
              instagram
            </a>
            <a href="https://x.com/vybetix" target="_blank" rel="noopener noreferrer" className="social-link">
              twitter / x
            </a>
            <a href="mailto:hello@vybetix.com" className="social-link">
              hello@vybetix.com
            </a>
          </div>
          <div className="halftone halftone-dark contact-halftone" aria-hidden="true" />
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-wordmark">
            vybetix
            <br />
            for all
          </div>
          <div className="footer-col">
            <Link href="/events" className="footer-link">
              EXPLORE EVENTS
            </Link>
            <Link href={hostCtaHref} className="footer-link">
              HOST AN EVENT
            </Link>
            <Link href="/tickets" className="footer-link">
              MY TICKETS
            </Link>
          </div>
          <div className="footer-col">
            <Link href="/login" className="footer-link">
              SIGN IN
            </Link>
            <Link href="/register" className="footer-link">
              CREATE ACCOUNT
            </Link>
            <Link href="/forgot-password" className="footer-link">
              RESET PASSWORD
            </Link>
          </div>
          <div className="footer-col">
            <span className="footer-link">
              © {new Date().getFullYear()}
              <br />
              VYBETIX PLATFORMS LTD.
            </span>
          </div>
        </div>
      </footer>

      {/* Real Live Paystack Checkout Modal */}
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
