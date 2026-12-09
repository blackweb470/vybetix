'use client';

import * as React from 'react';
import { cn } from '../../lib/utils';
import { Check, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

const ToastContext = React.createContext<{
  toasts: ToastMessage[];
  showToast: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
  removeToast: (id: string) => void;
} | null>(null);

/**
 * Vybetix Editorial Toast Provider (Cream / Lime / Charcoal).
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = React.useCallback(
    (type: 'success' | 'error' | 'info', title: string, description?: string) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev.slice(-2), { id, type, title, description }]);
      setTimeout(() => removeToast(id), 4200);
    },
    [removeToast]
  );

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}

      <style>{`
        @keyframes vtx-toast-in {
          from {
            transform: translateY(-14px) scale(0.97);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }
        @keyframes vtx-toast-progress {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
        .vtx-toast-in {
          animation: vtx-toast-in 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .vtx-toast-progress {
          animation: vtx-toast-progress 4.2s linear forwards;
        }
      `}</style>

      {/* Top-positioned stack so mobile bottom nav & keyboard are never overlapped */}
      <div
        className="fixed top-4 inset-x-3 sm:inset-x-auto sm:top-5 sm:right-5 z-[9999] flex flex-col gap-2.5 sm:w-[370px] pointer-events-none"
        style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="alert"
            className={cn(
              'pointer-events-auto relative flex items-start gap-3 p-3.5 rounded-2xl bg-[#fff9ed] text-[#23251d] border shadow-[0_14px_36px_rgba(24,25,21,0.18)] overflow-hidden select-none vtx-toast-in',
              {
                'border-[#23251d]/20': toast.type === 'success' || toast.type === 'info',
                'border-red-600/35': toast.type === 'error',
              }
            )}
          >
            {/* Editorial Icon Tile */}
            <div
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                {
                  'bg-[#d7ef00] text-[#23251d]': toast.type === 'success',
                  'bg-red-600 text-white': toast.type === 'error',
                  'bg-[#23251d] text-[#d7ef00]': toast.type === 'info',
                }
              )}
            >
              {toast.type === 'success' && <Check className="h-4 w-4 stroke-[2.75]" />}
              {toast.type === 'error' && <AlertTriangle className="h-4 w-4" />}
              {toast.type === 'info' && <Info className="h-4 w-4" />}
            </div>

            {/* Message */}
            <div className="flex-1 min-w-0 pr-7">
              <h4
                className="text-[11px] font-bold uppercase tracking-wider leading-snug text-[#23251d]"
                style={monoStyle}
              >
                {toast.title}
              </h4>
              {toast.description && (
                <p className="text-xs mt-0.5 text-[#59594e] leading-snug">
                  {toast.description}
                </p>
              )}
            </div>

            {/* Dismiss Button */}
            <button
              type="button"
              aria-label="Dismiss alert"
              onClick={(e) => {
                e.stopPropagation();
                removeToast(toast.id);
              }}
              className="absolute top-3 right-3 w-7 h-7 rounded-full border border-[#23251d]/15 flex items-center justify-center text-[#59594e] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            {/* Bottom Progress Bar */}
            <div
              className={cn('absolute bottom-0 left-0 h-[3px] vtx-toast-progress', {
                'bg-[#1d3013]': toast.type === 'success',
                'bg-red-600': toast.type === 'error',
                'bg-[#23251d]': toast.type === 'info',
              })}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Standard visual notification hook replicating expected shadcn signatures.
 */
export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');

  return {
    toast: (options: {
      title: string;
      description?: string;
      variant?: 'default' | 'destructive' | 'success' | 'info';
    }) => {
      const type =
        options.variant === 'destructive'
          ? 'error'
          : options.variant === 'success'
            ? 'success'
            : 'info';
      context.showToast(type, options.title, options.description);
    },
  };
}
