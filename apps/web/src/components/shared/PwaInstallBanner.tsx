'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download, Share, Smartphone, X } from 'lucide-react';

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
  const isLanding = pathname === '/';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed z-40 left-3 right-3 lg:left-auto lg:right-5 lg:w-[370px] ${
        isLanding ? 'bottom-4' : 'bottom-[82px] lg:bottom-5'
      }`}
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="rounded-2xl bg-[#1b1a1a]/95 backdrop-blur-md text-[#f4f0e5] border border-[#d7ef00]/30 shadow-2xl p-3.5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#d7ef00] text-[#23251d] flex items-center justify-center shrink-0">
          <Smartphone className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-[#f4f0e5]" style={monoStyle}>
            Install Vybetix App
          </p>
          {isIosSafari ? (
            <p className="text-[11px] text-[#f4f0e5]/75 leading-snug mt-0.5 flex items-center gap-1 flex-wrap">
              <span>Tap</span>
              <Share className="h-3 w-3 inline text-[#d7ef00]" />
              <span>Share →</span>
              <strong className="text-[#d7ef00]">Add to Home Screen</strong>
              <span>for offline passes.</span>
            </p>
          ) : (
            <p className="text-[11px] text-[#f4f0e5]/75 leading-snug mt-0.5">
              Instant offline QR passes & faster checkout.
            </p>
          )}
        </div>

        {!isIosSafari && deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            disabled={isInstalling}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-[#d7ef00] text-[#23251d] text-[11px] font-bold uppercase hover:bg-[#e7fb36] transition-colors disabled:opacity-60"
            style={monoStyle}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isInstalling ? '...' : 'Install'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install alert"
          className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[#f4f0e5]/55 hover:text-[#f4f0e5] hover:bg-white/10 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
