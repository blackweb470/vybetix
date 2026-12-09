'use client';

import React, { useEffect, useState } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { ToastProvider } from '../ui/toast';
import { WifiOff } from 'lucide-react';

import { useMe } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';

/**
 * Syncs the user's latest role from the backend (e.g. if they are added/removed as gate staff)
 */
function AuthSync() {
  const { data: me } = useMe();
  const { user, updateUser } = useAuthStore();
  
  useEffect(() => {
    if (me && user && me.id === user.id && me.role !== user.role) {
      updateUser({ role: me.role });
    }
  }, [me, user?.id, user?.role, updateUser]);

  return null;
}

/**
 * Displays a non-intrusive banner whenever the user loses internet connectivity
 */
function NetworkStatusBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const updateStatus = () => setIsOffline(!navigator.onLine);
    updateStatus();
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);

    // Register Service Worker only in production so localhost dev never serves stale cached UI
    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      } else {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        }).catch(() => {});
      }
    }

    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-amber-500 text-zinc-950 text-xs font-black uppercase tracking-wider shadow-2xl border-2 border-zinc-950"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Offline — showing saved data</span>
    </div>
  );
}

/**
 * Root Client Providers wrapper encapsulating transactional cache, offline persistence, and alert states.
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000, // 5 minutes default stale buffer
            gcTime: 24 * 60 * 60 * 1000, // 24 hours cache retention for offline ticket/event access
            refetchOnWindowFocus: false,
            networkMode: 'offlineFirst',
            retry: 1
          }
        }
      })
  );

  const [persister] = useState(() =>
    createSyncStoragePersister({
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      key: 'vybetix-query-cache',
      throttleTime: 1000
    })
  );

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 24 * 60 * 60 * 1000,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) => {
            const key = String(query.queryKey?.[0] || '');
            const isPrivateKey = ['my-tickets', 'organizer-events', 'organizer-tickets', 'me'].includes(key);
            if (isPrivateKey) {
              const activeUserId = useAuthStore.getState().user?.id;
              const activeToken = useAuthStore.getState().token;
              if (!activeToken || !activeUserId || query.queryKey?.[1] !== activeUserId) {
                return false;
              }
            }
            // Persist read-heavy views so tickets, events, and dashboard open offline
            return (
              query.state.status === 'success' &&
              ['events', 'event', 'my-tickets', 'organizer-events', 'organizer-tickets', 'universities', 'me'].includes(key)
            );
          }
        }
      }}
    >
      <AuthSync />
      <ToastProvider>
        {children}
        <NetworkStatusBanner />
      </ToastProvider>
    </PersistQueryClientProvider>
  );
}

