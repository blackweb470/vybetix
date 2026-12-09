'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();

  // Landing page renders its own full-bleed editorial footer; login/register are full-height split views
  if (pathname === '/' || pathname === '/login' || pathname === '/register') {
    return null;
  }

  return (
    <footer
      className="w-full bg-[#d7ef00] text-[#23251d] border-t border-[#24261e]/15 py-16 px-5 sm:px-9"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="mx-auto max-w-[1440px] grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-1">
          <Link
            href="/"
            className="block text-[48px] sm:text-[58px] leading-[0.94] tracking-[-0.05em] uppercase text-[#23251d]"
          >
            vybetix
            <br />
            for all
          </Link>
        </div>

        <div
          className="flex flex-col gap-3.5 text-[12px] uppercase"
          style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
        >
          <Link href="/events" className="hover:underline">
            Explore Events
          </Link>
          <Link href="/tickets" className="hover:underline">
            My Tickets
          </Link>
        </div>

        <div
          className="flex flex-col gap-3.5 text-[12px] uppercase"
          style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
        >
          <Link href="/register?role=organizer" className="hover:underline">
            Host an Event
          </Link>
          <Link href="/login" className="hover:underline">
            Sign In
          </Link>
          <Link href="/forgot-password" className="hover:underline">
            Reset Password
          </Link>
        </div>

        <div
          className="flex flex-col gap-3 text-[12px] uppercase"
          style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
        >
          <span>Instant HMAC QR Passes</span>
          <span>Verified Paystack Checkout</span>
          <span className="mt-2 opacity-80">
            © {new Date().getFullYear()} Vybetix Platforms Ltd.
          </span>
        </div>
      </div>
    </footer>
  );
}
