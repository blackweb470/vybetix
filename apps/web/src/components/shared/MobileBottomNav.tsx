'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import {
  Compass,
  Home,
  LayoutDashboard,
  LogIn,
  QrCode,
  Ticket,
  User,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface NavTab {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: (pathname: string) => boolean;
}

const HIDDEN_EXACT_ROUTES = new Set([
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]);

export default function MobileBottomNav() {
  const pathname = usePathname() || '/';
  const { user, isAuthenticated } = useAuth();

  // Hide on landing, auth pages, and active full-screen camera scanner (/scan/[eventId])
  if (
    HIDDEN_EXACT_ROUTES.has(pathname) ||
    (pathname.startsWith('/scan/') && pathname !== '/scan')
  ) {
    return null;
  }

  const isExploreRoute = (p: string) =>
    p === '/events' ||
    (p.startsWith('/events/') &&
      p !== '/events/create' &&
      !p.endsWith('/edit') &&
      !p.endsWith('/staff'));

  let tabs: NavTab[];

  if (isAuthenticated && (user?.role === 'organizer' || user?.role === 'admin')) {
    tabs = [
      {
        label: 'Overview',
        href: '/dashboard',
        icon: LayoutDashboard,
        isActive: (p) =>
          p === '/dashboard' ||
          p === '/events/create' ||
          p.endsWith('/edit') ||
          p.endsWith('/staff'),
      },
      {
        label: 'Explore',
        href: '/events',
        icon: Compass,
        isActive: isExploreRoute,
      },
      {
        label: 'Sales',
        href: '/dashboard/tickets',
        icon: Ticket,
        isActive: (p) => p.startsWith('/dashboard/tickets'),
      },
      {
        label: 'Scan',
        href: '/scan',
        icon: QrCode,
        isActive: (p) => p === '/scan',
      },
      {
        label: 'Profile',
        href: '/profile',
        icon: User,
        isActive: (p) => p.startsWith('/profile') || p.startsWith('/admin'),
      },
    ];
  } else if (isAuthenticated && user?.role === 'gate_staff') {
    tabs = [
      {
        label: 'Scan',
        href: '/scan',
        icon: QrCode,
        isActive: (p) => p === '/scan',
      },
      {
        label: 'Explore',
        href: '/events',
        icon: Compass,
        isActive: isExploreRoute,
      },
      {
        label: 'Passes',
        href: '/tickets',
        icon: Ticket,
        isActive: (p) => p.startsWith('/tickets'),
      },
      {
        label: 'Profile',
        href: '/profile',
        icon: User,
        isActive: (p) => p.startsWith('/profile'),
      },
    ];
  } else if (isAuthenticated) {
    tabs = [
      {
        label: 'Passes',
        href: '/tickets',
        icon: Ticket,
        isActive: (p) => p.startsWith('/tickets'),
      },
      {
        label: 'Explore',
        href: '/events',
        icon: Compass,
        isActive: isExploreRoute,
      },
      {
        label: 'Profile',
        href: '/profile',
        icon: User,
        isActive: (p) => p.startsWith('/profile'),
      },
    ];
  } else {
    tabs = [
      {
        label: 'Home',
        href: '/',
        icon: Home,
        isActive: (p) => p === '/',
      },
      {
        label: 'Explore',
        href: '/events',
        icon: Compass,
        isActive: isExploreRoute,
      },
      {
        label: 'Sign In',
        href: '/login',
        icon: LogIn,
        isActive: (p) => p.startsWith('/login'),
      },
    ];
  }

  const gridColsClass =
    tabs.length === 5
      ? 'grid-cols-5'
      : tabs.length === 4
        ? 'grid-cols-4'
        : 'grid-cols-3';

  return (
    <>
      {/* Spacer so page content / footer is never covered by the fixed bar */}
      <div className="h-[72px] lg:hidden shrink-0" aria-hidden="true" />

      <nav
        aria-label="Mobile navigation"
        className={cn(
          'lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#1b1a1a]/95 backdrop-blur-md border-t border-white/10 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid gap-1',
          gridColsClass
        )}
        style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
      >
        {tabs.map((tab) => {
          const active = tab.isActive(pathname);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl text-[10px] uppercase transition-colors min-w-0',
                active
                  ? 'bg-[#d7ef00] text-[#23251d] font-bold'
                  : 'text-[#f4f0e5]/75 hover:text-[#f4f0e5]'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-full">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
