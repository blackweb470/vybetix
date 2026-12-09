'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '../../../../components/ui/toast';
import { api } from '../../../../lib/api';
import { QrCode, ShieldCheck, ShieldAlert, ArrowLeft, Disc, Activity, RefreshCw, Camera, Keyboard, WifiOff, CloudUpload, Download } from 'lucide-react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { useAuthStore } from '../../../../store/authStore';

interface ScanStats {
  eventTitle: string; totalSold: number; totalScanned: number;
  totalActive: number; totalCancelled: number; scanRate: number;
}
interface ScanResponse {
  status: 'VALID' | 'ALREADY_USED' | 'CANCELLED' | 'INVALID' | 'EXPIRED' | 'WRONG_EVENT';
  is_re_entry?: boolean;
  offline?: boolean;
  holder_name?: string; tier_name?: string; event_title?: string; message?: string;
}
interface OfflineTicketEntry {
  id: string;
  holder_name: string;
  status: 'active' | 'used' | 'cancelled';
  tier_name?: string;
  qr_token?: string;
}
interface QueuedScan {
  token: string;
  ticketId: string;
  scannedAt: string;
}

function extractTicketIdFromToken(token: string): string | null {
  const clean = token.trim().replace(/ /g, '+');
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(clean)) return clean;
  try {
    const decoded = atob(clean);
    const firstPart = decoded.split(':')[0];
    if (uuidRegex.test(firstPart)) return firstPart;
  } catch {
    // not valid base64
  }
  return null;
}

export default function GateScannerPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const eventId = params.eventId as string;

  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState<ScanStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [qrInput, setQrInput] = useState('');
  const [validating, setValidating] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResponse | null>(null);
  const [scanMode, setScanMode] = useState<'camera' | 'manual'>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [offlineRosterCount, setOfflineRosterCount] = useState(0);
  const [preloadingRoster, setPreloadingRoster] = useState(false);
  const [queuedScans, setQueuedScans] = useState<QueuedScan[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const lastScanRef = useRef<{ token: string; at: number } | null>(null);

  const rosterStorageKey = `vybetix-offline-roster-${eventId}`;
  const queueStorageKey = `vybetix-offline-queue-${eventId}`;

  const { user, token } = useAuthStore();

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      setIsOffline(!navigator.onLine);
      try {
        const savedRoster = localStorage.getItem(rosterStorageKey);
        if (savedRoster) {
          const parsed = JSON.parse(savedRoster);
          setOfflineRosterCount(Object.keys(parsed || {}).length);
        }
        const savedQueue = localStorage.getItem(queueStorageKey);
        if (savedQueue) {
          setQueuedScans(JSON.parse(savedQueue) || []);
        }
      } catch {
        // ignore storage parse errors
      }
    }
  }, [rosterStorageKey, queueStorageKey]);

  const preloadOfflineRoster = async (silent = false) => {
    setPreloadingRoster(true);
    try {
      const res = await api.get(`/api/scanner/offline-roster/${eventId}`);
      const payload = res.data?.data;
      const list = payload?.tickets || [];
      const rosterMap: Record<string, OfflineTicketEntry> = {};
      for (const t of list) {
        rosterMap[t.id] = {
          id: t.id,
          holder_name: t.holder_name || 'Guest',
          status: t.status || 'active',
          tier_name: t.tier_name || 'General Admission',
          qr_token: t.qr_token || undefined
        };
      }
      localStorage.setItem(rosterStorageKey, JSON.stringify(rosterMap));
      setOfflineRosterCount(Object.keys(rosterMap).length);
      if (!silent) {
        toast({
          title: 'Offline Roster Ready',
          description: `${Object.keys(rosterMap).length} ticket(s) saved for zero-signal scanning.`,
          variant: 'success'
        });
      }
    } catch (err: any) {
      if (!silent) {
        toast({
          title: 'Preload failed',
          description: err?.response?.data?.message || 'Could not download guest list for offline mode.',
          variant: 'destructive'
        });
      }
    } finally {
      setPreloadingRoster(false);
    }
  };

  const syncOfflineQueue = async () => {
    if (syncingQueue || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    let currentQueue: QueuedScan[] = [];
    try {
      currentQueue = JSON.parse(localStorage.getItem(queueStorageKey) || '[]');
    } catch {
      currentQueue = [];
    }
    if (currentQueue.length === 0) return;

    setSyncingQueue(true);
    try {
      const res = await api.post('/api/scanner/sync', {
        eventId,
        scans: currentQueue.map((q) => ({ token: q.token, scannedAt: q.scannedAt }))
      });
      const result = res.data?.data;
      localStorage.setItem(queueStorageKey, JSON.stringify([]));
      setQueuedScans([]);
      toast({
        title: 'Offline Scans Synced',
        description: `${result?.synced ?? currentQueue.length} check-in(s) synced${result?.alreadyUsed ? `, ${result.alreadyUsed} already scanned` : ''}.`,
        variant: 'success'
      });
      fetchStats();
      preloadOfflineRoster(true);
    } catch (err: any) {
      if (err.response) {
        toast({
          title: 'Sync notice',
          description: err.response?.data?.message || 'Could not sync offline queue.',
          variant: 'destructive'
        });
      }
    } finally {
      setSyncingQueue(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      syncOfflineQueue();
    };
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [eventId]);

  const validateOffline = (parsedToken: string): ScanResponse | null => {
    try {
      const raw = localStorage.getItem(rosterStorageKey);
      if (!raw) return null;
      const roster: Record<string, OfflineTicketEntry> = JSON.parse(raw);
      const ticketId = extractTicketIdFromToken(parsedToken);
      if (!ticketId || !roster[ticketId]) {
        return {
          status: 'INVALID',
          offline: true,
          message: 'Not found in preloaded offline guest list for this event.'
        };
      }
      const entry = roster[ticketId];
      // If we have a sealed permanent qr_token on the entry and the scanned payload is not a raw UUID, verify exact match
      const isRawUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(parsedToken);
      if (!isRawUuid && entry.qr_token && parsedToken.includes(':pass:') === false) {
        const cleanInput = parsedToken.replace(/ /g, '+');
        // Allow either exact match with permanent token or rotating token whose ticketId matches
        if (cleanInput !== entry.qr_token) {
          try {
            const parts = atob(cleanInput).split(':');
            if (parts.length !== 3 || parts[0] !== ticketId || parts[2].length < 32) {
              return { status: 'INVALID', offline: true, message: 'Malformed or tampered QR token.' };
            }
          } catch {
            return { status: 'INVALID', offline: true, message: 'Malformed QR token.' };
          }
        }
      }
      if (entry.status === 'cancelled') {
        return { status: 'CANCELLED', offline: true, holder_name: entry.holder_name };
      }
      if (entry.status === 'used') {
        return { status: 'ALREADY_USED', offline: true, holder_name: entry.holder_name };
      }
      // Mark as used locally & enqueue for server sync
      roster[ticketId] = { ...entry, status: 'used' };
      localStorage.setItem(rosterStorageKey, JSON.stringify(roster));
      const existingQueue: QueuedScan[] = JSON.parse(localStorage.getItem(queueStorageKey) || '[]');
      const nextQueue = [...existingQueue, { token: parsedToken, ticketId, scannedAt: new Date().toISOString() }];
      localStorage.setItem(queueStorageKey, JSON.stringify(nextQueue));
      setQueuedScans(nextQueue);
      setStats((prev) =>
        prev
          ? {
              ...prev,
              totalScanned: prev.totalScanned + 1,
              totalActive: Math.max(0, prev.totalActive - 1),
              scanRate: prev.totalSold > 0 ? ((prev.totalScanned + 1) / prev.totalSold) * 100 : prev.scanRate
            }
          : prev
      );
      return {
        status: 'VALID',
        offline: true,
        holder_name: entry.holder_name,
        tier_name: entry.tier_name,
        event_title: stats?.eventTitle
      };
    } catch {
      return null;
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      setStatsError(null);
      const res = await api.get(`/api/scanner/stats/${eventId}`);
      if (res.data?.success) setStats(res.data.data);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.response?.data?.error || 'Unable to load event scan statistics.';
      setStatsError(msg);
      console.error('Failed to load stats:', err);
    } finally { setStatsLoading(false); }
  };

  useEffect(() => {
    if (!mounted) return;
    if (!token || !user) {
      toast({ title: 'Authentication required', description: 'Please log in to access the ticket scanning console.', variant: 'destructive' });
      window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
      return;
    }

    if (user.role !== 'organizer' && user.role !== 'admin' && user.role !== 'gate_staff') {
      toast({ title: 'Access Denied', description: 'Only event staff can access the scanner console', variant: 'destructive' });
      window.location.href = '/';
      return;
    }

    fetchStats();
    if (typeof navigator === 'undefined' || navigator.onLine) {
      preloadOfflineRoster(true);
      syncOfflineQueue();
    }
  }, [mounted, eventId, token, user]);

  const validateToken = async (rawToken: string, fromCamera = false) => {
    if (!rawToken) { toast({ title: 'Token required', variant: 'destructive' }); return; }
    let parsedToken = rawToken.trim();
    if (parsedToken.includes('#')) parsedToken = parsedToken.split('#')[0];

    // Prevent camera from re-scanning the same QR code immediately while still in frame
    if (fromCamera && lastScanRef.current) {
      const elapsed = Date.now() - lastScanRef.current.at;
      if (lastScanRef.current.token === parsedToken && elapsed < 4000) {
        return;
      }
    }
    lastScanRef.current = { token: parsedToken, at: Date.now() };

    setValidating(true); setScanResult(null);

    // If offline and roster is preloaded, validate locally immediately without waiting for network timeout
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const offlineRes = validateOffline(parsedToken);
      if (offlineRes) {
        setScanResult(offlineRes);
        if (offlineRes.status === 'VALID') {
          toast({ title: '✅ Access Granted (Offline)', description: `${offlineRes.holder_name} — queued to sync`, variant: 'success' });
        } else if (offlineRes.status === 'ALREADY_USED') {
          toast({ title: '⚠️ Already Scanned (Offline)', description: 'Duplicate entry attempt detected', variant: 'destructive' });
        } else {
          toast({ title: '❌ Invalid Ticket (Offline)', description: offlineRes.message || 'Deny entry', variant: 'destructive' });
        }
      } else {
        setScanResult({ status: 'INVALID', message: 'Offline and no guest list preloaded. Reconnect or preload roster first.' });
      }
      setValidating(false);
      setQrInput('');
      return;
    }

    try {
      const res = await api.post(`/api/scanner/scan/${encodeURIComponent(parsedToken)}`, { eventId });
      if (res.data?.success) {
        const payload: ScanResponse = res.data.data;
        setScanResult(payload);
        if (payload.status === 'VALID') {
          const title = payload.is_re_entry ? '🔄 Re-entry Granted!' : '✅ Access Granted!';
          toast({ title, description: `${payload.holder_name} — ${payload.tier_name}`, variant: 'success' });
        } else if (payload.status === 'WRONG_EVENT') {
          toast({ title: '🚫 Wrong Event', description: payload.message || 'This ticket is for a different event.', variant: 'destructive' });
        } else if (payload.status === 'ALREADY_USED') {
          toast({ title: '⚠️ Already Scanned', description: 'Duplicate entry attempt detected', variant: 'destructive' });
        } else if (payload.status === 'EXPIRED') {
          toast({ title: '⏳ Event Ended', description: payload.message || 'This event has officially ended', variant: 'destructive' });
        } else {
          toast({ title: '❌ Fake / Invalid QR', description: payload.message || 'Cryptographic signature mismatch — deny entry', variant: 'destructive' });
        }
        fetchStats();
      }
    } catch (err: any) {
      const status = err.response?.status;
      // Handle session expiry without logging the organizer out mid-event
      if (status === 401) {
        toast({
          title: '🔒 Session Expired',
          description: 'Your login session expired. Tap here to re-login without losing your place.',
          variant: 'destructive'
        });
        setScanResult({ status: 'INVALID', message: 'Session expired — please re-login. Your scanning position is saved.' });
      } else if (status === 403) {
        toast({
          title: '⛔ Not Authorised',
          description: 'You are not the organiser for this event.',
          variant: 'destructive'
        });
        setScanResult({ status: 'INVALID', message: 'Access forbidden — you do not own this event.' });
      } else {
        // Network dropped mid-request: fall back to preloaded offline roster if available
        if (!err.response) {
          const offlineRes = validateOffline(parsedToken);
          if (offlineRes) {
            setScanResult(offlineRes);
            toast({
              title: offlineRes.status === 'VALID' ? '✅ Access Granted (Offline Fallback)' : '⚠️ Offline Check Result',
              description: offlineRes.status === 'VALID' ? `${offlineRes.holder_name} — queued to sync` : (offlineRes.message || 'Check status'),
              variant: offlineRes.status === 'VALID' ? 'success' : 'destructive'
            });
            return;
          }
        }
        toast({ title: 'Scan error', description: err.response?.data?.message || err.message, variant: 'destructive' });
        setScanResult({ status: 'INVALID', message: 'Network error or unreadable token' });
      }
    } finally { setValidating(false); setQrInput(''); }
  };

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    validateToken(qrInput);
  };

  const scanRate = stats?.scanRate ?? 0;
  const circumference = 2 * Math.PI * 40;

  return (
    <div className="w-full min-h-screen bg-[#242222] font-outfit text-zinc-100">

      {/* Sticky header */}
      <div className="w-full border-b border-zinc-900/80 bg-zinc-950/80 backdrop-blur-xl px-6 py-5 sticky top-0 z-30">
        <div className="mx-auto max-w-5xl flex items-center justify-between">
          <button
            onClick={() => router.push(user?.role === 'gate_staff' ? '/scan' : '/dashboard')}
            className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />{user?.role === 'gate_staff' ? 'Assigned Events' : 'Dashboard'}
          </button>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-black text-white uppercase tracking-widest">Gate Scanner — Live</span>
          </div>
          <button onClick={fetchStats} className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors">
            <RefreshCw className="h-3.5 w-3.5" />Refresh
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

          {/* LEFT — Scanner */}
          <div className="lg:col-span-2 flex flex-col gap-6">

            {/* Scanner card */}
            <div className="rounded-2xl border border-zinc-900 bg-zinc-950/40 backdrop-blur-xl p-6 sm:p-8 relative overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-64 h-64 rounded-full bg-[#d7ef00]/5 blur-[80px]" />
              </div>

              <div className="relative z-10 flex flex-col gap-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-[#d7ef00]" />
                    <span className="text-[10px] font-black text-[#d7ef00] uppercase tracking-widest">Gate Check-In Console</span>
                  </div>
                  <div className="flex bg-zinc-900 rounded-lg p-1">
                    <button
                      onClick={() => setScanMode('camera')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-colors ${scanMode === 'camera' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <Camera className="h-3.5 w-3.5" /> Camera
                    </button>
                    <button
                      onClick={() => setScanMode('manual')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-colors ${scanMode === 'manual' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <Keyboard className="h-3.5 w-3.5" /> Manual
                    </button>
                  </div>
                </div>
                <div>
                  <h2 className="text-xl font-black text-white font-syne uppercase tracking-tight">Secure Ticket Scanner</h2>
                  <p className="text-xs text-zinc-500 mt-1">{scanMode === 'camera' ? 'Point your camera at the ticket QR code to scan instantly.' : 'Paste or type the HMAC base64 token from an attendee\'s QR code.'}</p>
                </div>

                {scanMode === 'camera' ? (
                  <div className="w-full aspect-square max-w-sm mx-auto rounded-xl overflow-hidden border-2 border-zinc-800 bg-black relative">
                    {cameraError ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-zinc-950 gap-3">
                        <ShieldAlert className="h-8 w-8 text-amber-400" />
                        <p className="text-xs font-black uppercase tracking-wider text-white">Camera Unavailable</p>
                        <p className="text-xs text-zinc-400">{cameraError}</p>
                        <button
                          type="button"
                          onClick={() => { setCameraError(null); setScanMode('manual'); }}
                          className="mt-1 px-4 py-2 rounded-xl bg-[#d7ef00] text-[#23251d] text-[10px] font-black uppercase tracking-widest"
                        >
                          Switch to Manual Mode
                        </button>
                      </div>
                    ) : (
                      <Scanner
                        onScan={(result) => {
                          if (result && result.length > 0 && !validating) {
                            validateToken(result[0].rawValue, true);
                          }
                        }}
                        onError={(err: any) => {
                          console.error('QR Scanner error:', err);
                          setCameraError(err?.message || 'Camera permission denied or no camera found. Allow camera access or use Manual mode.');
                        }}
                        constraints={{
                          facingMode: 'environment'
                        }}
                        paused={validating}
                      />
                    )}
                    {validating && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-10">
                        <Disc className="h-8 w-8 text-[#d7ef00] animate-spin" />
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleScanSubmit} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">QR Token Payload</label>
                      <textarea
                        rows={3}
                        placeholder="Paste full base64 HMAC token from scanned QR code..."
                        value={qrInput}
                        onChange={e => setQrInput(e.target.value)}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:border-[#d7ef00] focus:outline-none focus:ring-2 focus:ring-[#d7ef00]/20 transition-all font-mono resize-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={validating}
                      className="h-12 w-full rounded-xl bg-[#d7ef00] hover:opacity-90 active:scale-[0.98] text-[#23251d] text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-[#d7ef00]/20 transition-all disabled:opacity-60"
                    >
                      {validating ? <Disc className="h-4 w-4 animate-spin" /> : <><QrCode className="h-4 w-4" />Validate Entry</>}
                    </button>
                  </form>
                )}



                {/* Scan result */}
                {scanResult && (
                  <div className="border-t border-zinc-900 pt-5">
                    {scanResult.status === 'VALID' && (
                      <div className="p-5 rounded-2xl bg-emerald-950/25 border border-emerald-600/30 flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          {scanResult.is_re_entry ? (
                            <RefreshCw className="h-5 w-5 text-emerald-400 animate-spin" />
                          ) : (
                            <ShieldCheck className="h-6 w-6 text-emerald-400" />
                          )}
                          <span className="text-sm font-black text-emerald-400 uppercase tracking-widest">
                            {scanResult.offline
                              ? 'Access Granted (Offline — Queued)'
                              : scanResult.is_re_entry
                                ? 'Access Granted (Re-entry)'
                                : 'Access Granted'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {[['Holder', scanResult.holder_name], ['Tier', scanResult.tier_name], ['Event', scanResult.event_title]].map(([lbl, val]) => val && (
                            <div key={lbl} className="flex flex-col">
                              <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{lbl}</span>
                              <span className="text-sm font-bold text-white">{val}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {scanResult.status === 'ALREADY_USED' && (
                      <div className="p-5 rounded-2xl bg-amber-950/25 border border-amber-600/30 flex items-start gap-3">
                        <ShieldAlert className="h-6 w-6 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-black text-amber-400 uppercase tracking-widest">Duplicate — Already Scanned</p>
                          <p className="text-xs text-amber-300/70 mt-1">This ticket was already used to enter. Deny re-entry.</p>
                        </div>
                      </div>
                    )}
                    {(scanResult.status === 'CANCELLED' || scanResult.status === 'INVALID' || scanResult.status === 'EXPIRED' || scanResult.status === 'WRONG_EVENT') && (
                      <div className="p-5 rounded-2xl bg-red-950/25 border border-red-700/30 flex items-start gap-3">
                        <ShieldAlert className="h-6 w-6 text-red-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-black text-red-400 uppercase tracking-widest">
                            {scanResult.status === 'CANCELLED'
                              ? 'Ticket Cancelled'
                              : scanResult.status === 'EXPIRED'
                                ? 'Event Expired'
                                : scanResult.status === 'WRONG_EVENT'
                                  ? 'Wrong Event Ticket'
                                  : 'Access Denied — Invalid QR'}
                          </p>
                          <p className="text-xs text-red-300/70 mt-1">{scanResult.message || 'This ticket is invalid or tampered. Deny entrance.'}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT — Stats panel */}
          <div className="rounded-2xl border border-zinc-900 bg-zinc-950/40 backdrop-blur-xl p-6 sticky top-24">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#d7ef00]" />
                <span className="text-xs font-black text-white uppercase tracking-widest">Live Stats</span>
              </div>
              <button onClick={fetchStats} className="p-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-zinc-500 hover:text-white transition-all">
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {statsLoading ? (
              <div className="flex justify-center py-12"><Disc className="h-8 w-8 text-[#d7ef00] animate-spin" /></div>
            ) : stats ? (
              <div className="flex flex-col gap-4">
                <div className="pb-3 border-b border-zinc-900">
                  <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Event</p>
                  <p className="text-sm font-black text-white font-syne uppercase truncate mt-0.5">{stats.eventTitle}</p>
                </div>

                {[
                  { label: 'Tickets Sold', value: stats.totalSold, color: 'text-white' },
                  { label: 'Scanned In', value: stats.totalScanned, color: 'text-emerald-400' },
                  { label: 'Active Passes', value: stats.totalActive, color: 'text-zinc-300' },
                  { label: 'Cancelled', value: stats.totalCancelled, color: 'text-red-400' },
                ].map((s) => (
                  <div key={s.label} className="flex justify-between items-center py-2 border-b border-zinc-900/60 last:border-0">
                    <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{s.label}</span>
                    <span className={`text-sm font-black ${s.color}`}>{s.value}</span>
                  </div>
                ))}

                {/* Check-in ring */}
                <div className="flex flex-col items-center gap-2 pt-3">
                  <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Gate Check-In Rate</span>
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90">
                      <circle cx="48" cy="48" r="40" fill="transparent" stroke="#18181b" strokeWidth="7" />
                      <circle cx="48" cy="48" r="40" fill="transparent" stroke="#10b981" strokeWidth="7"
                        strokeDasharray={circumference}
                        strokeDashoffset={((100 - scanRate) / 100) * circumference}
                        className="transition-all duration-700"
                      />
                    </svg>
                    <span className="absolute text-sm font-black text-white">{Math.round(scanRate)}%</span>
                  </div>
                </div>
              </div>
            ) : statsError ? (
              <div className="text-center py-8 flex flex-col items-center gap-3">
                <ShieldAlert className="h-6 w-6 text-red-400" />
                <p className="text-xs text-red-400 font-bold">{statsError}</p>
              </div>
            ) : (
              <p className="text-xs text-zinc-600 uppercase font-bold text-center py-8">Stats unavailable</p>
            )}

            {/* Offline Mode & Sync Queue */}
            <div className="mt-6 pt-5 border-t border-zinc-900 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                  Low-Network Mode
                </span>
                <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${isOffline ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  {isOffline ? 'Offline' : 'Online'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                {offlineRosterCount > 0
                  ? `${offlineRosterCount} passes cached on this device for zero-signal check-in.`
                  : 'Preload the guest list before doors open to scan even without internet.'}
              </p>
              <button
                type="button"
                onClick={() => preloadOfflineRoster(false)}
                disabled={preloadingRoster || isOffline}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:border-[#d7ef00] hover:text-white text-zinc-300 text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
              >
                {preloadingRoster ? <Disc className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                {offlineRosterCount > 0 ? 'Refresh Offline Roster' : 'Preload Guest List'}
              </button>
              {queuedScans.length > 0 && (
                <button
                  type="button"
                  onClick={syncOfflineQueue}
                  disabled={syncingQueue || isOffline}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                >
                  {syncingQueue ? <Disc className="h-3.5 w-3.5 animate-spin" /> : <CloudUpload className="h-3.5 w-3.5" />}
                  Sync {queuedScans.length} Queued Scan{queuedScans.length === 1 ? '' : 's'}
                </button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
