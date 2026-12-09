'use client';

import React, { useState, useEffect } from 'react';
import { EventDetail } from '../../types';
import { usePurchaseTicket } from '../../hooks/useTickets';
import { formatNaira, formatDate } from '../../lib/utils';
import { openPaystackCheckout } from '../../lib/paystack';
import { api } from '../../lib/api';
import { useToast } from '../ui/toast';
import { useAuth } from '../../hooks/useAuth';
import { Minus, Plus, ShieldCheck, Zap } from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventDetail;
}

export default function CheckoutModal({ isOpen, onClose, event }: CheckoutModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const purchaseMutation = usePurchaseTicket();
  const [isPaystackLoading, setIsPaystackLoading] = useState(false);

  const availableTiers = event.ticket_tiers || event.tiers || [];
  const [selectedTierId, setSelectedTierId] = useState<string | null>(
    availableTiers.length > 0 ? availableTiers[0].id : null
  );
  const [quantity, setQuantity] = useState(1);
  const [attendees, setAttendees] = useState<{ name: string; email: string; phone: string }[]>([
    { name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '' },
  ]);

  // Reset tier selection when event changes
  useEffect(() => {
    const tiers = event.ticket_tiers || event.tiers || [];
    setSelectedTierId(tiers.length > 0 ? tiers[0].id : null);
    setQuantity(1);
  }, [event.id]);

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
      if (clamped > prev.length) {
        for (let i = prev.length; i < clamped; i++) {
          updated.push({ name: '', email: '', phone: '' });
        }
      } else {
        updated.splice(clamped);
      }
      return updated;
    });
  };

  const updateAttendee = (index: number, field: 'name' | 'email' | 'phone', value: string) => {
    const updated = [...attendees];
    updated[index][field] = value;
    setAttendees(updated);
  };

  const activeTier = availableTiers.find((t) => t.id === selectedTierId);
  const baseAmountKobo = activeTier ? activeTier.price * quantity : 0;
  const platformFeeKobo = baseAmountKobo > 0 ? 10000 : 0;
  const totalAmountKobo = baseAmountKobo + platformFeeKobo;
  const maxRemaining = activeTier ? Math.max(1, activeTier.quantity - (activeTier.sold || 0)) : 5;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTierId || !activeTier) {
      toast({ title: 'Select ticket tier', description: 'Please choose a ticket tier to proceed', variant: 'destructive' });
      return;
    }

    const incompleteAttendee = attendees.find((a) => !a.name.trim() || !a.email.trim() || !a.phone.trim());
    if (incompleteAttendee) {
      toast({ title: 'Missing details', description: 'Please complete all attendee registration details', variant: 'destructive' });
      return;
    }

    const normalizedAttendees = attendees.map((a) => {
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
      toast({ title: 'Checkout failed', description: err.response?.data?.message || err.message || 'Failed to start transaction', variant: 'destructive' });
    }
  };

  if (!isOpen) return null;

  const isLoading = purchaseMutation.isPending || isPaystackLoading;
  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#242222]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={onClose}
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div
        className="w-full max-w-[490px] max-h-[90vh] flex flex-col rounded-[18px] bg-[#fff9ed] text-[#23251d] shadow-2xl overflow-hidden border border-[#24261e]/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[#24261e]/15 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#59594e] block" style={monoStyle}>
              INSTANT E-TICKET · {formatDate(event.event_date)}
            </span>
            <h3
              id="checkout-modal-title"
              className="text-[26px] leading-[1.05] tracking-[-1px] uppercase text-[#23251d] mt-1.5 line-clamp-2"
            >
              {event.title}
            </h3>
            <p className="text-sm text-[#59594e] mt-1 truncate">
              {event.venue || event.city || 'Lagos'}, Nigeria
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-[#333333] px-3.5 py-1.5 text-[11px] uppercase text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] transition-colors"
            style={monoStyle}
          >
            CLOSE
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <form id="checkout-form" onSubmit={handleCheckout} className="space-y-6">
            {/* 1. Ticket Tier Selector */}
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#59594e] block mb-2.5" style={monoStyle}>
                01 / SELECT TICKET TIER
              </span>
              {availableTiers.length === 0 ? (
                <p className="text-sm text-[#59594e]">No ticket tiers available for this event.</p>
              ) : (
                <div className="flex flex-col gap-2.5">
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
                        onClick={() => setSelectedTierId(tier.id)}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'border-[#23251d] bg-[#d7ef00]/35'
                            : 'border-[#24261e]/20 bg-[#f5f0e6]/60 hover:border-[#23251d]'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-base uppercase tracking-tight text-[#23251d] block font-bold">
                            {tier.name}
                          </span>
                          <span className="text-[11px] text-[#59594e] block mt-0.5" style={monoStyle}>
                            {isSoldOut
                              ? `SOLD OUT · ${soldCount} SOLD`
                              : `${soldCount} SOLD · ${remaining} LEFT`}
                          </span>
                          {tier.description && (
                            <span className="text-xs text-[#59594e] block mt-0.5 line-clamp-1">
                              {tier.description}
                            </span>
                          )}
                        </div>
                        <span className="text-base font-bold text-[#23251d] shrink-0" style={monoStyle}>
                          {tier.price === 0 ? 'FREE' : formatNaira(tier.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Quantity */}
            <div className="flex items-center justify-between py-4 border-y border-[#24261e]/20">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#23251d] block" style={monoStyle}>
                  QUANTITY
                </span>
                <span className="text-xs text-[#59594e]">Up to 5 passes per checkout</span>
              </div>
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity - 1)}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 rounded-full border border-[#333333] flex items-center justify-center text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] disabled:opacity-35 transition-colors"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-base min-w-[24px] text-center font-bold" style={monoStyle}>
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => handleQuantityChange(Math.min(5, maxRemaining, quantity + 1))}
                  disabled={quantity >= Math.min(5, maxRemaining)}
                  aria-label="Increase quantity"
                  className="w-9 h-9 rounded-full border border-[#333333] flex items-center justify-center text-[#23251d] hover:bg-[#23251d] hover:text-[#d7ef00] disabled:opacity-35 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* 3. Attendee Details */}
            <div className="space-y-4">
              <span className="text-[11px] uppercase tracking-wider text-[#59594e] block" style={monoStyle}>
                02 / ATTENDEE DETAILS {quantity > 1 ? `(${quantity} PASSES)` : ''}
              </span>
              {attendees.map((attendee, index) => (
                <div
                  key={index}
                  className="p-4 rounded-xl border border-[#24261e]/15 bg-[#f5f0e6]/70 space-y-3"
                >
                  {quantity > 1 && (
                    <span className="text-[10px] uppercase text-[#1d3013] font-bold block" style={monoStyle}>
                      PASS #{index + 1}
                    </span>
                  )}
                  <div>
                    <label className="text-[10px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tunde Bakare"
                      value={attendee.name}
                      onChange={(e) => updateAttendee(index, 'name', e.target.value)}
                      className="w-full h-10 rounded-lg border border-[#24261e]/25 bg-[#fff9ed] px-3 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                      Email (Pass Delivery)
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={attendee.email}
                      onChange={(e) => updateAttendee(index, 'email', e.target.value)}
                      className="w-full h-10 rounded-lg border border-[#24261e]/25 bg-[#fff9ed] px-3 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-[#59594e] block mb-1" style={monoStyle}>
                      Phone Number
                    </label>
                    <div className="flex items-center rounded-lg border border-[#24261e]/25 bg-[#fff9ed] overflow-hidden focus-within:border-[#23251d]">
                      <span className="px-3 text-xs text-[#59594e] border-r border-[#24261e]/15" style={monoStyle}>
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
                        className="w-full h-10 bg-transparent px-3 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </form>
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-4 bg-[#f5f0e6] border-t border-[#24261e]/20 shrink-0">
          {activeTier && baseAmountKobo > 0 && (
            <div className="space-y-1 mb-2.5 text-[11px] uppercase text-[#59594e]" style={monoStyle}>
              <div className="flex justify-between">
                <span>
                  {quantity}x {activeTier.name}
                </span>
                <span>{formatNaira(baseAmountKobo)}</span>
              </div>
              <div className="flex justify-between">
                <span>Service Fee</span>
                <span>{formatNaira(platformFeeKobo)}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-3.5" style={monoStyle}>
            <span className="text-xs uppercase text-[#23251d]">TOTAL</span>
            <span className="text-xl font-bold text-[#23251d]">
              {totalAmountKobo === 0 ? 'FREE' : formatNaira(totalAmountKobo)}
            </span>
          </div>

          <button
            type="submit"
            form="checkout-form"
            disabled={isLoading || availableTiers.length === 0}
            className="w-full h-[54px] rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-[13px] uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
            style={monoStyle}
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-[#d9ed00]/30 border-t-[#d9ed00] rounded-full animate-spin" />
                <span>CONNECTING...</span>
              </>
            ) : totalAmountKobo === 0 ? (
              <>
                <Zap className="h-4 w-4" />
                <span>CLAIM FREE PASSES</span>
              </>
            ) : (
              <span>PAY {formatNaira(totalAmountKobo)} WITH PAYSTACK</span>
            )}
          </button>

          <p className="mt-2.5 text-[10px] uppercase text-[#1d3013] flex items-center justify-center gap-1.5" style={monoStyle}>
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>VERIFIED PAYSTACK · INSTANT HMAC QR PASS</span>
          </p>
        </div>
      </div>
    </div>
  );
}
