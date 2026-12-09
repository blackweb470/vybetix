'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download, Share, ShieldCheck, Smartphone, WifiOff, X, Zap } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'vtx_pwa_dismissed_at';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const HIDDEN_ROUTES = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]);

export default function PwaInstallBanner() {
  const pathname = usePathname() || '/';
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Already installed as standalone PWA
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as any).standalone);
    if (isStandalone) return;

    // Respect recent dismissal
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) {
        return;
      }
    } catch {
      // Ignore storage errors
    }

    // Detect iOS Safari (where beforeinstallprompt is not supported)
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios|opios/.test(ua);
    if (isIos && isSafari) {
      setIsIosSafari(true);
      const timer = setTimeout(() => setVisible(true), 2500);
      return () => clearTimeout(timer);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setVisible(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (
    !visible ||
    HIDDEN_ROUTES.has(pathname) ||
    (pathname.startsWith('/scan/') && pathname !== '/scan')
  ) {
    return null;
  }

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setIsInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
      }
    } catch {
      // Ignore prompt errors
    } finally {
      setDeferredPrompt(null);
      setIsInstalling(false);
    }
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      role="dialog"
      aria-label="Install Vybetix App"
      className="fixed inset-x-0 bottom-0 sm:inset-x-auto sm:right-5 sm:bottom-5 z-[90] sm:w-[390px] pointer-events-none"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="pointer-events-auto rounded-t-[24px] sm:rounded-[20px] bg-[#fff9ed] text-[#23251d] border border-[#23251d]/15 shadow-[0_-12px_40px_rgba(24,25,21,0.22)] sm:shadow-2xl overflow-hidden pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-0">
        {/* Mobile Sheet Handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#23251d]/20" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-4 flex items-start justify-between gap-3 border-b border-[#23251d]/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#23251d] text-[#d7ef00] flex items-center justify-center shrink-0">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span
                className="inline-block px-2 py-0.5 rounded-full bg-[#d7ef00] text-[#23251d] text-[9px] font-bold uppercase tracking-wider"
                style={monoStyle}
              >
                VYBETIX APP
              </span>
              <h3 className="text-base sm:text-lg font-bold uppercase tracking-tight text-[#23251d] mt-1 leading-tight">
                INSTALL ON YOUR PHONE
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install sheet"
            className="w-8 h-8 rounded-full border border-[#23251d]/20 flex items-center justify-center text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          <div className="grid grid-cols-3 gap-2" style={monoStyle}>
            <div className="rounded-xl bg-[#f5f0e6] border border-[#23251d]/10 px-2.5 py-2 text-center">
              <WifiOff className="h-3.5 w-3.5 mx-auto text-[#1d3013]" />
              <span className="text-[9px] uppercase text-[#23251d] block mt-1">Offline QR</span>
            </div>
            <div className="rounded-xl bg-[#f5f0e6] border border-[#23251d]/10 px-2.5 py-2 text-center">
              <Zap className="h-3.5 w-3.5 mx-auto text-[#1d3013]" />
              <span className="text-[9px] uppercase text-[#23251d] block mt-1">1-Tap Open</span>
            </div>
            <div className="rounded-xl bg-[#f5f0e6] border border-[#23251d]/10 px-2.5 py-2 text-center">
              <ShieldCheck className="h-3.5 w-3.5 mx-auto text-[#1d3013]" />
              <span className="text-[9px] uppercase text-[#23251d] block mt-1">Gate Ready</span>
            </div>
          </div>

          {isIosSafari ? (
            <div className="rounded-xl bg-[#f5f0e6] border border-[#23251d]/12 p-3.5 space-y-1.5">
              <p className="text-[11px] uppercase text-[#1d3013] font-bold" style={monoStyle}>
                HOW TO INSTALL ON IPHONE
              </p>
              <p className="text-xs text-[#23251d] leading-relaxed flex items-center gap-1 flex-wrap">
                <span>1. Tap</span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#fff9ed] border border-[#23251d]/15 font-semibold">
                  <Share className="h-3 w-3 text-[#1d3013]" /> Share
                </span>
                <span>in Safari, then choose</span>
                <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#59594e] leading-relaxed">
              Add Vybetix to your home screen for instant access to your saved QR passes even with zero mobile signal at the venue.
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-[#f5f0e6] border-t border-[#23251d]/10 flex items-center gap-2.5">
          {!isIosSafari && deferredPrompt ? (
            <>
              <button
                type="button"
                onClick={handleInstall}
                disabled={isInstalling}
                className="flex-1 h-11 rounded-full bg-[#23251d] text-[#d7ef00] hover:text-[#fff9ed] text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                style={monoStyle}
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isInstalling ? 'INSTALLING...' : 'INSTALL APP'}</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="px-4 h-11 rounded-full border border-[#23251d]/25 text-[11px] uppercase text-[#23251d] hover:bg-[#23251d]/10 transition-colors"
                style={monoStyle}
              >
                Later
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleDismiss}
              className="w-full h-11 rounded-full bg-[#23251d] text-[#d7ef00] hover:text-[#fff9ed] text-xs uppercase tracking-wider transition-colors"
              style={monoStyle}
            >
              GOT IT
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
