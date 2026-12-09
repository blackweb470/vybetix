'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { Avatar } from '../ui/avatar';
import { DropdownMenu, DropdownMenuItem } from '../ui/dropdown-menu';
import { Ticket, LayoutDashboard, User, LogOut, ChevronDown, Menu, X, QrCode, Compass } from 'lucide-react';
import { cn } from '../../lib/utils';

export default function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Landing page has its own integrated hero header; login/register use split-screen auth layouts
  if (pathname === '/' || pathname === '/login' || pathname === '/register') {
    return null;
  }

  return (
    <header
      className="sticky top-0 z-50 w-full border-b border-[#24261e]/15 bg-[#d7ef00] text-[#23251d]"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-9">
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="text-[26px] sm:text-[28px] font-normal tracking-[-1px] text-[#23251d] leading-none"
        >
          vybetix
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden md:flex items-center gap-7"
          aria-label="Primary"
          style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
        >
          <Link
            href="/events"
            className={cn(
              'text-[13px] uppercase tracking-wide py-1 border-b-2 transition-colors',
              pathname.startsWith('/events') && pathname !== '/events/create'
                ? 'border-[#23251d] text-[#23251d]'
                : 'border-transparent text-[#23251d]/80 hover:text-[#23251d] hover:border-[#23251d]'
            )}
          >
            Events
          </Link>

          {isAuthenticated && (
            <Link
              href="/tickets"
              className={cn(
                'text-[13px] uppercase tracking-wide py-1 border-b-2 transition-colors',
                pathname.startsWith('/tickets')
                  ? 'border-[#23251d] text-[#23251d]'
                  : 'border-transparent text-[#23251d]/80 hover:text-[#23251d] hover:border-[#23251d]'
              )}
            >
              My Tickets
            </Link>
          )}

          {isAuthenticated && (user?.role === 'organizer' || user?.role === 'admin') && (
            <Link
              href="/dashboard"
              className={cn(
                'text-[13px] uppercase tracking-wide py-1 border-b-2 transition-colors',
                pathname.startsWith('/dashboard')
                  ? 'border-[#23251d] text-[#23251d]'
                  : 'border-transparent text-[#23251d]/80 hover:text-[#23251d] hover:border-[#23251d]'
              )}
            >
              Dashboard
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <DropdownMenu
              trigger={(isOpen) => (
                <button
                  className={cn(
                    'flex items-center gap-2 rounded-full border border-[#333333] p-1 pr-3.5 transition-all focus:outline-none select-none',
                    isOpen
                      ? 'bg-[#23251d] text-[#d7ef00]'
                      : 'bg-transparent text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00]'
                  )}
                >
                  <Avatar fallback={user.full_name} src={user.avatar_url} className="h-7 w-7" />
                  <span
                    className="hidden sm:inline text-[12px] uppercase tracking-wide"
                    style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
                  >
                    {user.full_name.split(' ')[0]}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 transition-transform duration-200 hidden sm:inline-block',
                      isOpen && 'rotate-180'
                    )}
                  />
                </button>
              )}
            >
              {/* Dropdown User Card Header */}
              <div className="px-4 py-3 border-b border-zinc-800 bg-[#242222] flex flex-col gap-2 rounded-t-2xl text-[#f4f0e5]">
                <div className="flex items-center gap-2.5">
                  <Avatar fallback={user.full_name} src={user.avatar_url} className="h-9 w-9 ring-1 ring-zinc-700" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-[#f4f0e5] truncate leading-snug">{user.full_name}</span>
                    <span className="text-[10px] text-zinc-400 truncate leading-snug">{user.email}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-zinc-800">
                  <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Role</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#d7ef00]/15 text-[#d7ef00] border border-[#d7ef00]/30">
                    {user.role}
                  </span>
                </div>
              </div>

              {/* Action items */}
              <div className="p-1 bg-[#242222] rounded-b-2xl">
                <Link href="/events">
                  <DropdownMenuItem>
                    <Compass className="mr-2.5 h-4 w-4 text-[#d7ef00]" />
                    Explore Events
                  </DropdownMenuItem>
                </Link>

                <Link href="/tickets">
                  <DropdownMenuItem>
                    <Ticket className="mr-2.5 h-4 w-4 text-[#d7ef00]" />
                    My Tickets
                  </DropdownMenuItem>
                </Link>

                {(user.role === 'organizer' || user.role === 'admin') && (
                  <>
                    <Link href="/dashboard">
                      <DropdownMenuItem>
                        <LayoutDashboard className="mr-2.5 h-4 w-4 text-[#d7ef00]" />
                        Organizer Hub
                      </DropdownMenuItem>
                    </Link>
                    <Link href="/dashboard/tickets">
                      <DropdownMenuItem>
                        <Ticket className="mr-2.5 h-4 w-4 text-emerald-400" />
                        Sold Tickets History
                      </DropdownMenuItem>
                    </Link>
                  </>
                )}

                {(user.role === 'gate_staff' || user.role === 'organizer' || user.role === 'admin') && (
                  <Link href="/scan">
                    <DropdownMenuItem>
                      <QrCode className="mr-2.5 h-4 w-4 text-[#d7ef00]" />
                      Scan Portal
                    </DropdownMenuItem>
                  </Link>
                )}

                {user.role === 'admin' && (
                  <Link href="/admin">
                    <DropdownMenuItem>
                      <LayoutDashboard className="mr-2.5 h-4 w-4 text-amber-400" />
                      Admin Console
                    </DropdownMenuItem>
                  </Link>
                )}

                <Link href="/profile">
                  <DropdownMenuItem>
                    <User className="mr-2.5 h-4 w-4 text-zinc-400" />
                    My Profile
                  </DropdownMenuItem>
                </Link>

                <div className="border-t border-zinc-800 my-1" />

                <DropdownMenuItem onClick={logout} className="text-red-400 hover:bg-red-950/30 hover:text-red-300">
                  <LogOut className="mr-2.5 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </div>
            </DropdownMenu>
          ) : (
            <div
              className="hidden md:flex items-center gap-3"
              style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
            >
              <Link
                href="/register?role=organizer"
                className="text-[12px] uppercase text-[#23251d]/80 hover:text-[#23251d] px-2 py-1"
              >
                Host an Event
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-[#333333] px-5 py-2 text-[12px] uppercase text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors"
              >
                Sign In / Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Menu Button (Guests) */}
          {!isAuthenticated && (
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#333333] text-[#23251d] md:hidden focus:outline-none"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && !isAuthenticated && (
        <div
          className="md:hidden border-t border-[#24261e]/15 bg-[#f5f0e6] text-[#23251d] px-6 py-6 flex flex-col gap-4"
          style={{ fontFamily: "var(--font-space-mono), 'Space Mono', monospace" }}
        >
          <Link
            href="/events"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-xs uppercase tracking-wider py-2 border-b border-[#24261e]/15 flex items-center justify-between"
          >
            <span>Explore Events</span>
            <span>↗</span>
          </Link>
          <Link
            href="/register?role=organizer"
            onClick={() => setIsMobileMenuOpen(false)}
            className="text-xs uppercase tracking-wider py-2 border-b border-[#24261e]/15 flex items-center justify-between"
          >
            <span>Host an Event</span>
            <span>↗</span>
          </Link>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              href="/login"
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-full py-3 rounded-full text-center uppercase text-xs bg-[#20211f] text-[#d9ed00]"
            >
              Sign In / Sign Up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
