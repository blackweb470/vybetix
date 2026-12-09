'use client';

import React, { useState, useEffect } from 'react';
import { EventDetail } from '../../types';
import { usePurchaseTicket } from '../../hooks/useTickets';
import { formatNaira, formatDate } from '../../lib/utils';
import { openPaystackCheckout } from '../../lib/paystack';
import { api } from '../../lib/api';
import { useToast } from '../ui/toast';
import { useAuth } from '../../hooks/useAuth';
import { ArrowLeft, ArrowRight, Check, Minus, Plus, ShieldCheck, X, Zap } from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventDetail;
  initialTierId?: string | null;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  event,
  initialTierId = null,
}: CheckoutModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const purchaseMutation = usePurchaseTicket();
  const [isPaystackLoading, setIsPaystackLoading] = useState(false);

  const availableTiers = event.ticket_tiers || event.tiers || [];
  const firstAvailableTier =
    availableTiers.find((t) => Math.max(0, t.quantity - (t.sold || 0)) > 0) || availableTiers[0] || null;

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedTierId, setSelectedTierId] = useState<string | null>(
    initialTierId || firstAvailableTier?.id || null
  );
  const [quantity, setQuantity] = useState(1);
  const [sameForAll, setSameForAll] = useState(false);
  const [attendees, setAttendees] = useState<{ name: string; email: string; phone: string }[]>([
    { name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '' },
  ]);

  // Reset modal state when opened or event/initialTier changes
  useEffect(() => {
    if (!isOpen) return;
    const tiers = event.ticket_tiers || event.tiers || [];
    const fallback =
      tiers.find((t) => Math.max(0, t.quantity - (t.sold || 0)) > 0) || tiers[0] || null;
    setSelectedTierId(initialTierId || fallback?.id || null);
    setQuantity(1);
    setStep(1);
    setSameForAll(false);
    setAttendees([
      { name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '' },
    ]);
  }, [isOpen, event.id, initialTierId, user?.full_name, user?.email, user?.phone]);

  // Lock scroll & support Escape key when open
  useEffect(() => {
    if (!isOpen) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const handleQuantityChange = (newQty: number) => {
    const clamped = Math.max(1, newQty);
    setQuantity(clamped);
    setAttendees((prev) => {
      const updated = [...prev];
      const primary = prev[0] || { name: '', email: '', phone: '' };
      if (clamped > prev.length) {
        for (let i = prev.length; i < clamped; i++) {
          updated.push(sameForAll ? { ...primary } : { name: '', email: '', phone: '' });
        }
      } else {
        updated.splice(clamped);
      }
      return updated;
    });
  };

  const updateAttendee = (index: number, field: 'name' | 'email' | 'phone', value: string) => {
    setAttendees((prev) => {
      const updated = prev.map((a) => ({ ...a }));
      updated[index][field] = value;
      if (index === 0 && sameForAll) {
        for (let i = 1; i < updated.length; i++) {
          updated[i][field] = value;
        }
      }
      return updated;
    });
  };

  const handleToggleSameForAll = (checked: boolean) => {
    setSameForAll(checked);
    if (checked) {
      setAttendees((prev) => {
        const primary = prev[0] || { name: '', email: '', phone: '' };
        return prev.map((_, idx) => (idx === 0 ? primary : { ...primary }));
      });
    }
  };

  const activeTier = availableTiers.find((t) => t.id === selectedTierId);
  const baseAmountKobo = activeTier ? activeTier.price * quantity : 0;
  const platformFeeKobo = baseAmountKobo > 0 ? 10000 : 0;
  const totalAmountKobo = baseAmountKobo + platformFeeKobo;
  const maxRemaining = activeTier ? Math.max(0, activeTier.quantity - (activeTier.sold || 0)) : 0;
  const maxSelectable = Math.min(5, Math.max(1, maxRemaining));

  const handleContinue = () => {
    if (!selectedTierId || !activeTier || maxRemaining === 0) {
      toast({
        title: 'Select a ticket tier',
        description: 'Please choose an available ticket tier to continue.',
        variant: 'destructive',
      });
      return;
    }
    setStep(2);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTierId || !activeTier) {
      toast({ title: 'Select ticket tier', description: 'Please choose a ticket tier to proceed', variant: 'destructive' });
      return;
    }

    const effectiveAttendees = sameForAll
      ? attendees.map(() => ({ ...attendees[0] }))
      : attendees;

    const incompleteAttendee = effectiveAttendees.find(
      (a) => !a.name.trim() || !a.email.trim() || !a.phone.trim()
    );
    if (incompleteAttendee) {
      toast({ title: 'Missing details', description: 'Please complete all attendee registration details', variant: 'destructive' });
      return;
    }

    const normalizedAttendees = effectiveAttendees.map((a) => {
      let phone = a.phone.replace(/[\s\-]/g, '');
      if (phone.startsWith('0')) phone = '+234' + phone.slice(1);
      else if (phone.startsWith('234') && !phone.startsWith('+')) phone = '+' + phone;
      else if (!phone.startsWith('+')) phone = '+234' + phone;
      return { name: a.name.trim(), email: a.email.trim(), phone };
    });

    const invalidPhone = normalizedAttendees.find((a) => !/^\+234[789][01]\d{8}$/.test(a.phone));
    if (invalidPhone) {
      toast({ title: 'Invalid phone format', description: 'Enter a valid Nigerian number (e.g. 08012345678)', variant: 'destructive' });
      return;
    }

    try {
      setIsPaystackLoading(true);
      const orderSession = await purchaseMutation.mutateAsync({
        tierId: selectedTierId,
        eventId: event.id,
        quantity,
        attendees: normalizedAttendees,
      });

      const targetDestination = user
        ? '/tickets'
        : `/dashboard/orders/verify?reference=${encodeURIComponent(orderSession.reference)}`;

      if (orderSession.amount === 0) {
        toast({ title: 'Passes Claimed!', description: 'Your free gate passes have been sent to your email.', variant: 'success' });
        setIsPaystackLoading(false);
        onClose();
        window.location.href = targetDestination;
        return;
      }

      if (!orderSession.accessCode && !orderSession.authorizationUrl) {
        throw new Error('Could not initialize Paystack payment session. Please try again.');
      }

      toast({ title: 'Connecting to Paystack', description: 'Launching secure checkout portal...', variant: 'success' });

      openPaystackCheckout({
        email: normalizedAttendees[0].email,
        amount: orderSession.amount,
        reference: orderSession.reference,
        accessCode: orderSession.accessCode,
        authorizationUrl: orderSession.authorizationUrl,
        onSuccess: async () => {
          try {
            toast({ title: 'Verifying payment...', description: 'Confirming order with Paystack gateway...', variant: 'info' });
            await api.get(`/api/payments/verify/${orderSession.reference}`);
            toast({ title: 'Payment successful!', description: 'Order confirmed. Gate pass ready!', variant: 'success' });
          } catch (error: any) {
            console.error('Payment verification failed:', error);
          } finally {
            setIsPaystackLoading(false);
            onClose();
            window.location.href = targetDestination;
          }
        },
        onCancel: () => {
          setIsPaystackLoading(false);
          toast({ title: 'Payment cancelled', description: 'The checkout transaction was cancelled.', variant: 'destructive' });
        },
      });
    } catch (err: any) {
      setIsPaystackLoading(false);
      toast({
        title: 'Checkout failed',
        description: err.response?.data?.message || err.message || 'Failed to start transaction',
        variant: 'destructive',
      });
    }
  };

  if (!isOpen) return null;

  const isLoading = purchaseMutation.isPending || isPaystackLoading;
  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };
  const visibleAttendees = sameForAll ? [attendees[0]] : attendees;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#181915]/75 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={onClose}
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div
        className="w-full sm:max-w-[460px] max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-[24px] sm:rounded-[20px] bg-[#fff9ed] text-[#23251d] shadow-2xl overflow-hidden border border-[#23251d]/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Sheet Handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#23251d]/20" />
        </div>

        {/* Compact Event Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-4 border-b border-[#23251d]/10 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {event.cover_image_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={event.cover_image_url}
                  alt={event.title}
                  className="w-11 h-11 rounded-xl object-cover shrink-0 bg-[#1d3013]"
                />
              ) : (
                <div
                  className="w-11 h-11 rounded-xl bg-[#1d3013] text-[#d7ef00] flex items-center justify-center text-[10px] shrink-0"
                  style={monoStyle}
                >
                  PASS
                </div>
              )}
              <div className="min-w-0">
                <h3
                  id="checkout-modal-title"
                  className="text-base sm:text-lg font-bold uppercase tracking-tight text-[#23251d] truncate"
                >
                  {event.title}
                </h3>
                <p className="text-xs text-[#59594e] truncate">
                  {formatDate(event.event_date)} · {event.city || event.venue || 'Lagos'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="w-8 h-8 rounded-full border border-[#23251d]/20 flex items-center justify-center text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 2-Step Progress Indicator */}
          <div className="mt-4 grid grid-cols-2 gap-2" style={monoStyle}>
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] uppercase transition-colors ${
                step === 1
                  ? 'bg-[#23251d] text-[#d7ef00]'
                  : 'bg-[#f5f0e6] text-[#23251d] hover:bg-[#ebe4d4]'
              }`}
            >
              {step === 2 ? <Check className="h-3 w-3 text-[#1d3013]" /> : <span>01</span>}
              <span>TICKETS</span>
            </button>
            <div
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] uppercase ${
                step === 2
                  ? 'bg-[#23251d] text-[#d7ef00]'
                  : 'bg-[#f5f0e6] text-[#59594e]'
              }`}
            >
              <span>02</span>
              <span>DETAILS</span>
            </div>
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === 1 ? (
            <div className="space-y-5">
              {/* Tier Cards */}
              {availableTiers.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#f5f0e6] text-center text-sm text-[#59594e]">
                  No ticket tiers available for this event.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {availableTiers.map((tier) => {
                    const isSelected = selectedTierId === tier.id;
                    const soldCount = tier.sold || 0;
                    const remaining = Math.max(0, tier.quantity - soldCount);
                    const isSoldOut = remaining === 0;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        disabled={isSoldOut}
                        onClick={() => {
                          setSelectedTierId(tier.id);
                          if (quantity > Math.min(5, remaining)) {
                            handleQuantityChange(Math.max(1, Math.min(5, remaining)));
                          }
                        }}
                        className={`w-full flex items-center justify-between gap-3 p-4 rounded-xl border text-left transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'border-[#23251d] bg-[#d7ef00]/25 ring-1 ring-[#23251d]'
                            : 'border-[#23251d]/15 bg-[#f5f0e6]/70 hover:border-[#23251d]/50'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-1 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected ? 'border-[#23251d] bg-[#23251d]' : 'border-[#23251d]/40'
                            }`}
                          >
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#d7ef00]" />}
                          </span>
                          <div className="min-w-0">
                            <span className="text-sm sm:text-base font-bold uppercase tracking-tight text-[#23251d] block">
                              {tier.name}
                            </span>
                            {tier.description && (
                              <span className="text-xs text-[#59594e] block mt-0.5 line-clamp-1">
                                {tier.description}
                              </span>
                            )}
                            <span
                              className="text-[10px] uppercase text-[#1d3013] block mt-1"
                              style={monoStyle}
                            >
                              {isSoldOut
                                ? `SOLD OUT · ${soldCount} SOLD`
                                : `${soldCount} SOLD · ${remaining} LEFT`}
                            </span>
                          </div>
                        </div>

                        <span className="text-sm sm:text-base font-bold text-[#23251d] shrink-0" style={monoStyle}>
                          {tier.price === 0 ? 'FREE' : formatNaira(tier.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Quantity Stepper */}
              {activeTier && maxRemaining > 0 && (
                <div className="flex items-center justify-between p-4 rounded-xl bg-[#f5f0e6] border border-[#23251d]/10">
                  <div>
                    <span className="text-xs font-bold uppercase text-[#23251d] block" style={monoStyle}>
                      QUANTITY
                    </span>
                    <span className="text-xs text-[#59594e]">Max {maxSelectable} per checkout</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(quantity - 1)}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 rounded-full border border-[#23251d]/30 bg-[#fff9ed] flex items-center justify-center text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] disabled:opacity-35 transition-colors"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-base min-w-[22px] text-center font-bold" style={monoStyle}>
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(Math.min(maxSelectable, quantity + 1))}
                      disabled={quantity >= maxSelectable}
                      aria-label="Increase quantity"
                      className="w-9 h-9 rounded-full border border-[#23251d]/30 bg-[#fff9ed] flex items-center justify-center text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] disabled:opacity-35 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
              {/* Compact Order Selection Pill */}
              {activeTier && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#f5f0e6] border border-[#23251d]/10">
                  <span className="text-xs text-[#23251d] font-medium truncate">
                    {quantity}× {activeTier.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-[11px] uppercase text-[#1d3013] hover:underline shrink-0"
                    style={monoStyle}
                  >
                    <ArrowLeft className="h-3 w-3" /> Change
                  </button>
                </div>
              )}

              {/* Shortcut for multiple tickets */}
              {quantity > 1 && (
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#23251d]/15 bg-[#fff9ed] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sameForAll}
                    onChange={(e) => handleToggleSameForAll(e.target.checked)}
                    className="w-4 h-4 accent-[#23251d] rounded"
                  />
                  <span className="text-xs text-[#23251d]">
                    Send all {quantity} passes to the same attendee details
                  </span>
                </label>
              )}

              {/* Attendee Fields */}
              {visibleAttendees.map((attendee, index) => (
                <div
                  key={index}
                  className="p-4 rounded-xl bg-[#f5f0e6]/75 border border-[#23251d]/12 space-y-3"
                >
                  {quantity > 1 && !sameForAll && (
                    <span
                      className="text-[10px] uppercase text-[#1d3013] font-bold block"
                      style={monoStyle}
                    >
                      PASS {index + 1} OF {quantity}
                    </span>
                  )}

                  <div>
                    <label
                      className="text-[10px] uppercase text-[#59594e] block mb-1"
                      style={monoStyle}
                    >
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tunde Bakare"
                      value={attendee.name}
                      onChange={(e) => updateAttendee(index, 'name', e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#23251d]/20 bg-[#fff9ed] px-3.5 text-sm text-[#23251d] placeholder-[#59594e]/55 focus:border-[#23251d] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      className="text-[10px] uppercase text-[#59594e] block mb-1"
                      style={monoStyle}
                    >
                      Email (Pass Delivery)
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={attendee.email}
                      onChange={(e) => updateAttendee(index, 'email', e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#23251d]/20 bg-[#fff9ed] px-3.5 text-sm text-[#23251d] placeholder-[#59594e]/55 focus:border-[#23251d] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      className="text-[10px] uppercase text-[#59594e] block mb-1"
                      style={monoStyle}
                    >
                      Phone Number
                    </label>
                    <div className="flex items-center rounded-xl border border-[#23251d]/20 bg-[#fff9ed] overflow-hidden focus-within:border-[#23251d]">
                      <span
                        className="px-3 text-xs text-[#59594e] border-r border-[#23251d]/15 select-none"
                        style={monoStyle}
                      >
                        +234
                      </span>
                      <input
                        type="tel"
                        required
                        placeholder="801 234 5678"
                        value={attendee.phone.replace(/^\+234/, '').replace(/^0+/, '')}
                        onChange={(e) => {
                          let numeric = e.target.value.replace(/\D/g, '');
                          if (numeric.startsWith('234')) numeric = numeric.slice(3);
                          numeric = numeric.replace(/^0+/, '');
                          updateAttendee(index, 'phone', numeric ? `+234${numeric}` : '');
                        }}
                        className="w-full h-11 bg-transparent px-3 text-sm text-[#23251d] placeholder-[#59594e]/55 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </form>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-4 bg-[#f5f0e6] border-t border-[#23251d]/12 shrink-0">
          {step === 2 && activeTier && baseAmountKobo > 0 && (
            <div className="space-y-1 mb-2.5 text-[11px] text-[#59594e]" style={monoStyle}>
              <div className="flex justify-between">
                <span>
                  {quantity}× {activeTier.name}
                </span>
                <span>{formatNaira(baseAmountKobo)}</span>
              </div>
              <div className="flex justify-between">
                <span>SERVICE FEE</span>
                <span>{formatNaira(platformFeeKobo)}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-3" style={monoStyle}>
            <span className="text-xs uppercase text-[#59594e]">TOTAL</span>
            <span className="text-lg font-bold text-[#23251d]">
              {totalAmountKobo === 0 ? 'FREE' : formatNaira(totalAmountKobo)}
            </span>
          </div>

          {step === 1 ? (
            <button
              type="button"
              onClick={handleContinue}
              disabled={!activeTier || maxRemaining === 0}
              className="w-full h-12 rounded-full bg-[#23251d] text-[#d7ef00] hover:text-[#fff9ed] text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              style={monoStyle}
            >
              <span>CONTINUE TO DETAILS</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="submit"
              form="checkout-form"
              disabled={isLoading || availableTiers.length === 0}
              className="w-full h-12 rounded-full bg-[#23251d] text-[#d7ef00] hover:text-[#fff9ed] text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
              style={monoStyle}
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-[#d7ef00]/30 border-t-[#d7ef00] rounded-full animate-spin" />
                  <span>PROCESSING...</span>
                </>
              ) : totalAmountKobo === 0 ? (
                <>
                  <Zap className="h-3.5 w-3.5" />
                  <span>CLAIM FREE PASS{quantity > 1 ? 'ES' : ''}</span>
                </>
              ) : (
                <span>PAY {formatNaira(totalAmountKobo)}</span>
              )}
            </button>
          )}

          <p
            className="mt-2.5 text-[10px] uppercase text-[#1d3013] flex items-center justify-center gap-1.5"
            style={monoStyle}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>SECURED BY PAYSTACK · INSTANT QR PASS</span>
          </p>
        </div>
      </div>
    </div>
  );
}
