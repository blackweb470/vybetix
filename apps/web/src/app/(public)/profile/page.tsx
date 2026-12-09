'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, useMe } from '../../../hooks/useAuth';
import { useToast } from '../../../components/ui/toast';
import { api } from '../../../lib/api';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  Building,
  CreditCard,
  CheckCircle2,
  Save,
  Disc,
  Ticket,
  LayoutDashboard,
  Calendar,
  AlertCircle,
  LogOut,
  Compass,
  QrCode,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { SearchableSelect } from '../../../components/ui/searchable-select';

interface Bank {
  name: string;
  code: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const { isAuthenticated, logout, updateProfile, isUpdatingProfile } = useAuth();
  const { data: me, isLoading: isLoadingMe, error: meError, refetch } = useMe();

  const [mounted, setMounted] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [resolvingAccount, setResolvingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loadingBanks, setLoadingBanks] = useState(false);
  const [activeTab, setActiveTab] = useState<'personal' | 'business'>('personal');

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'business') setActiveTab('business');
    }
  }, []);

  useEffect(() => {
    if (me?.role === 'organizer') {
      const fetchBanks = async () => {
        setLoadingBanks(true);
        try {
          const { data } = await api.get('/api/payments/banks');
          if (data.success) setBanks(data.data);
        } catch (error) {
          console.error('Error fetching banks:', error);
        } finally {
          setLoadingBanks(false);
        }
      };
      fetchBanks();
    }
  }, [me]);

  useEffect(() => {
    if (banks.length > 0 && me?.organizerProfile?.bank_name) {
      const currentBankName = me.organizerProfile.bank_name.toLowerCase();
      if (currentBankName === 'settlement bank') return;
      const matched = banks.find(
        (b) =>
          b.name.toLowerCase() === currentBankName ||
          currentBankName.includes(b.name.toLowerCase()) ||
          b.name.toLowerCase().includes(currentBankName) ||
          `${b.code}:${b.name}`.toLowerCase() === currentBankName
      );
      if (matched) setBankName(`${matched.code}:${matched.name}`);
    }
  }, [banks, me]);

  useEffect(() => {
    const resolveAccount = async () => {
      if (
        me?.organizerProfile &&
        accountNumber === me.organizerProfile.account_number &&
        accountName === me.organizerProfile.account_name &&
        accountName !== ''
      ) {
        return;
      }

      if (bankName && bankName.includes(':') && accountNumber.length === 10 && accountNumber !== '0000000000') {
        setResolvingAccount(true);
        setAccountError('');
        setAccountName('');
        try {
          const bankCode = bankName.split(':')[0];
          const { data } = await api.post('/api/payments/resolve-account', {
            account_number: accountNumber,
            bank_code: bankCode,
          });
          if (data.success && data.data.account_name) {
            setAccountName(data.data.account_name);
          } else {
            setAccountError('Could not verify account details');
          }
        } catch (error: any) {
          setAccountError(error.response?.data?.message || 'Could not verify account details');
        } finally {
          setResolvingAccount(false);
        }
      } else if (accountNumber.length !== 10 && accountNumber !== (me?.organizerProfile?.account_number || '')) {
        setAccountName('');
        setAccountError('');
      }
    };

    const timeoutId = setTimeout(resolveAccount, 500);
    return () => clearTimeout(timeoutId);
  }, [bankName, accountNumber]);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      window.location.href = `/login?redirect=/profile`;
    }
  }, [mounted, isAuthenticated]);

  useEffect(() => {
    if (me) {
      setFullName(me.full_name || '');
      setPhone(me.phone || '');
      if (me.organizerProfile) {
        setBusinessName(me.organizerProfile.business_name || '');
        const rawBank = me.organizerProfile.bank_name || '';
        const rawAcc = me.organizerProfile.account_number || '';
        setBankName(rawBank === 'Settlement Bank' ? '' : rawBank);
        setAccountNumber(rawAcc === '0000000000' ? '' : rawAcc);
        setAccountName(rawAcc === '0000000000' ? '' : me.organizerProfile.account_name || '');
      }
    }
  }, [me]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      toast({ title: 'Validation error', description: 'Full name and phone number are required.', variant: 'destructive' });
      return;
    }

    const isSavingBusiness = me?.role === 'organizer' && activeTab === 'business';
    if (
      isSavingBusiness &&
      (!businessName.trim() || !bankName || !bankName.includes(':') || accountNumber.length !== 10 || !accountName)
    ) {
      toast({
        title: 'Incomplete banking details',
        description: 'Enter your business name, select a bank, and verify a 10-digit account number.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const updated = await updateProfile({
        fullName: fullName.trim(),
        phone,
        ...(isSavingBusiness ? { businessName: businessName.trim(), bankName, accountNumber, accountName } : {}),
      });
      if ((updated as any)?.paystackWarning) {
        toast({ title: 'Saved with payout warning', description: (updated as any).paystackWarning, variant: 'destructive' });
      } else {
        toast({ title: 'Profile Updated!', description: 'Your changes have been saved.', variant: 'success' });
      }
      refetch();
    } catch (err: any) {
      toast({ title: 'Failed to update', description: err.response?.data?.message || err.message || 'Something went wrong', variant: 'destructive' });
    }
  };

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  if (!mounted || isLoadingMe) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#f5f0e6] text-[#23251d] min-h-[70vh]">
        <Disc className="h-8 w-8 text-[#23251d] animate-spin" />
        <span className="text-xs uppercase tracking-widest text-[#59594e] mt-4" style={monoStyle}>
          Loading account...
        </span>
      </div>
    );
  }

  if (meError || !me) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#f5f0e6] text-[#23251d] min-h-[70vh] px-4 text-center">
        <AlertCircle className="h-10 w-10 text-red-600 mb-3" />
        <h2 className="text-xl uppercase tracking-tight mb-1">Could not load your profile</h2>
        <p className="text-sm text-[#59594e] mb-5 max-w-sm">We ran into an error fetching your account details.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-6 py-3 rounded-full bg-[#23251d] text-[#d7ef00] text-xs uppercase"
          style={monoStyle}
        >
          RETRY
        </button>
      </div>
    );
  }

  const initials =
    (fullName || me.full_name || 'VX')
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'VX';

  const hasVerifiedPayout = Boolean(
    me.organizerProfile?.account_number &&
      me.organizerProfile.account_number !== '0000000000' &&
      me.organizerProfile?.account_name
  );

  const primaryWorkspaceHref =
    me.role === 'organizer'
      ? '/dashboard'
      : me.role === 'admin'
        ? '/admin'
        : me.role === 'gate_staff'
          ? '/scan'
          : '/tickets';

  const primaryWorkspaceLabel =
    me.role === 'organizer'
      ? 'Organizer Hub'
      : me.role === 'admin'
        ? 'Admin Console'
        : me.role === 'gate_staff'
          ? 'Gate Scanner'
          : 'Ticket Vault';

  const inputCls =
    'h-11 w-full rounded-xl border border-[#23251d]/20 bg-[#fff9ed] px-4 text-sm text-[#23251d] placeholder-[#59594e]/55 focus:border-[#23251d] focus:outline-none transition-colors';

  return (
    <div
      className="w-full min-h-screen bg-[#f5f0e6] text-[#23251d] py-6 sm:py-10 px-4 sm:px-8"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Premium Identity Hero Card */}
        <section className="rounded-[22px] bg-[#1b1a1a] text-[#f4f0e5] p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-20 -right-16 w-60 h-60 rounded-full bg-[#d7ef00]/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-[#d7ef00] text-[#23251d] flex items-center justify-center text-xl sm:text-2xl font-bold tracking-tight shrink-0 shadow-md">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-[#f4f0e5] truncate">
                    {fullName || 'Vybetix Member'}
                  </h1>
                  <span
                    className="text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-[#d7ef00]/15 text-[#d7ef00] border border-[#d7ef00]/30"
                    style={monoStyle}
                  >
                    {me.role}
                  </span>
                </div>
                <p className="text-sm text-[#f4f0e5]/70 truncate mt-0.5">{me.email}</p>
                <p
                  className="flex items-center gap-1.5 text-[10px] uppercase text-[#f4f0e5]/50 mt-2"
                  style={monoStyle}
                >
                  <Calendar className="h-3 w-3 text-[#d7ef00]" />
                  <span>
                    Member since{' '}
                    {new Date(me.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0" style={monoStyle}>
              <button
                type="button"
                onClick={() => router.push(primaryWorkspaceHref)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 h-10 rounded-full bg-[#d7ef00] text-[#23251d] text-[11px] font-bold uppercase hover:bg-[#e5fb2c] transition-colors"
              >
                {me.role === 'buyer' ? (
                  <Ticket className="h-3.5 w-3.5" />
                ) : me.role === 'gate_staff' ? (
                  <QrCode className="h-3.5 w-3.5" />
                ) : (
                  <LayoutDashboard className="h-3.5 w-3.5" />
                )}
                <span>{primaryWorkspaceLabel}</span>
              </button>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign Out"
                className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-full border border-white/15 text-[#f4f0e5]/80 text-[11px] uppercase hover:bg-red-600 hover:border-red-600 hover:text-white transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>

          {/* Account Status Strip */}
          <div className="relative z-10 mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5">
              <span className="text-[10px] uppercase text-[#f4f0e5]/50 block" style={monoStyle}>
                SECURITY
              </span>
              <span className="text-xs font-medium text-[#d7ef00] flex items-center gap-1.5 mt-1">
                <ShieldCheck className="h-3.5 w-3.5" /> HMAC QR Active
              </span>
            </div>

            {me.role === 'organizer' ? (
              <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5">
                <span className="text-[10px] uppercase text-[#f4f0e5]/50 block" style={monoStyle}>
                  PAYOUT BANK
                </span>
                <span
                  className={`text-xs font-medium flex items-center gap-1.5 mt-1 ${
                    hasVerifiedPayout ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {hasVerifiedPayout ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5" /> Setup Needed
                    </>
                  )}
                </span>
              </div>
            ) : (
              <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5">
                <span className="text-[10px] uppercase text-[#f4f0e5]/50 block" style={monoStyle}>
                  OFFLINE VAULT
                </span>
                <span className="text-xs font-medium text-[#f4f0e5] flex items-center gap-1.5 mt-1">
                  <Sparkles className="h-3.5 w-3.5 text-[#d7ef00]" /> Ready
                </span>
              </div>
            )}

            <Link
              href="/events"
              className="col-span-2 sm:col-span-1 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#d7ef00]/40 px-3.5 py-2.5 flex items-center justify-between transition-colors"
            >
              <div>
                <span className="text-[10px] uppercase text-[#f4f0e5]/50 block" style={monoStyle}>
                  DISCOVER
                </span>
                <span className="text-xs font-medium text-[#f4f0e5] flex items-center gap-1.5 mt-1">
                  <Compass className="h-3.5 w-3.5 text-[#d7ef00]" /> Browse Events
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-[#f4f0e5]/40" />
            </Link>
          </div>
        </section>

        {/* Segmented Tab Switcher (for Organizers) */}
        {me.role === 'organizer' && (
          <div className="inline-flex p-1 rounded-2xl bg-[#fff9ed] border border-[#23251d]/12" style={monoStyle}>
            <button
              type="button"
              onClick={() => setActiveTab('personal')}
              className={`px-4 py-2.5 rounded-xl text-[11px] uppercase flex items-center gap-2 transition-colors ${
                activeTab === 'personal'
                  ? 'bg-[#23251d] text-[#d7ef00] font-bold'
                  : 'text-[#59594e] hover:text-[#23251d]'
              }`}
            >
              <User className="h-3.5 w-3.5" /> Personal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('business')}
              className={`px-4 py-2.5 rounded-xl text-[11px] uppercase flex items-center gap-2 transition-colors ${
                activeTab === 'business'
                  ? 'bg-[#23251d] text-[#d7ef00] font-bold'
                  : 'text-[#59594e] hover:text-[#23251d]'
              }`}
            >
              <Building className="h-3.5 w-3.5" /> Payout Banking
            </button>
          </div>
        )}

        {/* Settings Form Card */}
        <form
          onSubmit={handleSave}
          className="rounded-[22px] border border-[#23251d]/12 bg-[#fff9ed] p-5 sm:p-8 shadow-sm space-y-6"
        >
          {activeTab === 'personal' && (
            <div className="space-y-5">
              <div className="border-b border-[#23251d]/10 pb-4">
                <span className="text-[10px] uppercase tracking-widest text-[#59594e] block" style={monoStyle}>
                  ACCOUNT DETAILS
                </span>
                <h2 className="text-xl uppercase tracking-tight text-[#23251d] mt-0.5">Personal Information</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                    Email Address
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      disabled
                      value={me.email}
                      className="h-11 w-full rounded-xl border border-[#23251d]/12 bg-[#f5f0e6] px-4 pr-10 text-sm text-[#59594e] cursor-not-allowed"
                    />
                    <Mail className="absolute right-3.5 top-3.5 h-4 w-4 text-[#59594e]/60" />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  Phone Number
                </label>
                <div className="flex rounded-xl border border-[#23251d]/20 bg-[#fff9ed] overflow-hidden focus-within:border-[#23251d]">
                  <div
                    className="flex items-center px-3.5 border-r border-[#23251d]/15 text-xs text-[#59594e] bg-[#f5f0e6]/60 select-none"
                    style={monoStyle}
                  >
                    +234
                  </div>
                  <div className="relative w-full">
                    <input
                      type="tel"
                      placeholder="803 123 4567"
                      value={phone.replace(/^\+234/, '').replace(/^0+/, '')}
                      onChange={(e) => {
                        let numeric = e.target.value.replace(/\D/g, '');
                        if (numeric.startsWith('234')) numeric = numeric.slice(3);
                        numeric = numeric.replace(/^0+/, '');
                        setPhone(numeric ? `+234${numeric}` : '');
                      }}
                      className="h-11 w-full bg-transparent px-3.5 pr-10 text-sm text-[#23251d] focus:outline-none"
                    />
                    <Phone className="absolute right-3.5 top-3.5 h-4 w-4 text-[#59594e]/60 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'business' && me.role === 'organizer' && (
            <div className="space-y-5">
              <div className="border-b border-[#23251d]/10 pb-4">
                <span className="text-[10px] uppercase tracking-widest text-[#1d3013] block" style={monoStyle}>
                  PAYSTACK SETTLEMENT
                </span>
                <h2 className="text-xl uppercase tracking-tight text-[#23251d] mt-0.5">Business & Payout Banking</h2>
                <p className="text-xs text-[#59594e] mt-1">
                  Ticket revenue settles automatically to your verified Nigerian bank account.
                </p>
              </div>

              <div>
                <label className="text-[10px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  Business / Event Brand Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Adebayo Live Productions"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="text-[10px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                  Settlement Bank
                </label>
                {loadingBanks ? (
                  <div className="flex items-center gap-2 text-xs text-[#59594e] h-11 px-4 border border-[#23251d]/15 rounded-xl bg-[#f5f0e6]">
                    <Disc className="h-3.5 w-3.5 animate-spin" /> Loading Nigerian banks...
                  </div>
                ) : (
                  <SearchableSelect
                    variant="light"
                    options={banks.map((bank) => ({ value: `${bank.code}:${bank.name}`, label: bank.name }))}
                    value={bankName}
                    onChange={setBankName}
                    placeholder="Select Settlement Bank..."
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                    Account Number
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="0123456789"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className={inputCls}
                    />
                    <CreditCard className="absolute right-3.5 top-3.5 h-4 w-4 text-[#59594e]/60" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                    Verified Account Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      placeholder={resolvingAccount ? 'Verifying...' : 'Resolved automatically'}
                      value={accountName}
                      className={`${inputCls} pr-10 ${
                        accountName ? 'border-[#1d3013] bg-[#d7ef00]/20 text-[#1d3013] font-bold' : 'cursor-not-allowed bg-[#f5f0e6]'
                      }`}
                    />
                    {resolvingAccount && <Disc className="absolute right-3.5 top-3.5 h-4 w-4 animate-spin text-[#23251d]" />}
                    {accountName && !resolvingAccount && <CheckCircle2 className="absolute right-3.5 top-3.5 h-4 w-4 text-[#1d3013]" />}
                    {accountError && !resolvingAccount && <AlertCircle className="absolute right-3.5 top-3.5 h-4 w-4 text-red-600" />}
                  </div>
                  {accountError && <span className="text-[11px] text-red-600 mt-1 block">{accountError}</span>}
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#23251d]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-[11px] text-[#59594e] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1d3013]" />
              Your account details are encrypted and secured.
            </span>
            <button
              type="submit"
              disabled={isUpdatingProfile}
              className="px-7 h-11 rounded-full bg-[#23251d] text-[#d7ef00] hover:text-[#fff9ed] text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-55"
              style={monoStyle}
            >
              {isUpdatingProfile ? <Disc className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>{isUpdatingProfile ? 'SAVING...' : 'SAVE CHANGES'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
