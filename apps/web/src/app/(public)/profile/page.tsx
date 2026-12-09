'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useMe } from '../../../hooks/useAuth';
import { useToast } from '../../../components/ui/toast';
import { api } from '../../../lib/api';
import {
  User,
  Mail,
  Phone,
  Shield,
  Building,
  CreditCard,
  ArrowRight,
  CheckCircle,
  Save,
  Disc,
  Ticket,
  LayoutDashboard,
  Calendar,
  AlertCircle,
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
        <Disc className="h-9 w-9 text-[#23251d] animate-spin" />
        <span className="text-xs uppercase tracking-widest text-[#59594e] mt-4" style={monoStyle}>
          Loading your profile...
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
          className="px-6 py-3 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase"
          style={monoStyle}
        >
          RETRY
        </button>
      </div>
    );
  }

  const initials = fullName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'VX';
  const inputCls =
    'h-11 w-full rounded-xl border border-[#24261e]/25 bg-[#f5f0e6]/70 px-4 text-sm text-[#23251d] placeholder-[#59594e]/60 focus:border-[#23251d] focus:outline-none';

  return (
    <div
      className="w-full min-h-screen bg-[#f5f0e6] text-[#23251d] py-12 px-5 sm:px-9"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="mx-auto max-w-4xl">
        {/* Profile Header Card */}
        <div className="rounded-[18px] border border-[#24261e]/15 bg-[#fff9ed] p-6 sm:p-8 mb-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5 flex-col md:flex-row text-center md:text-left">
            <div className="w-16 h-16 rounded-full bg-[#20211f] text-[#d7ef00] flex items-center justify-center text-xl font-bold tracking-tight">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-3 justify-center md:justify-start flex-wrap">
                <h1 className="text-2xl uppercase tracking-tight text-[#23251d]">{fullName || 'Vybetix User'}</h1>
                <span
                  className="text-[10px] uppercase px-2.5 py-1 rounded-full bg-[#d7ef00] text-[#23251d]"
                  style={monoStyle}
                >
                  {me.role}
                </span>
              </div>
              <p className="text-sm text-[#59594e] mt-1">{me.email}</p>
              <div
                className="flex items-center gap-1.5 text-[10px] text-[#59594e] mt-2 uppercase justify-center md:justify-start"
                style={monoStyle}
              >
                <Calendar className="h-3.5 w-3.5" />
                Member since {new Date(me.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5" style={monoStyle}>
            <button
              type="button"
              onClick={() =>
                router.push(
                  me.role === 'organizer'
                    ? '/dashboard'
                    : me.role === 'admin'
                      ? '/admin'
                      : me.role === 'gate_staff'
                        ? '/scan'
                        : '/tickets'
                )
              }
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#20211f] text-[#d9ed00] text-xs uppercase hover:text-[#fff9ed] transition-colors"
            >
              {me.role === 'buyer' ? <Ticket className="h-3.5 w-3.5" /> : <LayoutDashboard className="h-3.5 w-3.5" />}
              <span>
                {me.role === 'organizer'
                  ? 'Dashboard'
                  : me.role === 'admin'
                    ? 'Admin'
                    : me.role === 'gate_staff'
                      ? 'Scan Portal'
                      : 'My Tickets'}
              </span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-5 py-2.5 rounded-full border border-[#24261e]/30 text-xs uppercase text-[#23251d] hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
          {/* Left Tabs */}
          <div className="lg:col-span-1 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('personal')}
              className={`w-full text-left p-4 rounded-2xl border flex items-center justify-between transition-colors ${
                activeTab === 'personal'
                  ? 'bg-[#20211f] text-[#d9ed00] border-[#20211f]'
                  : 'bg-[#fff9ed] text-[#23251d] border-[#24261e]/15 hover:border-[#23251d]'
              }`}
              style={monoStyle}
            >
              <span className="flex items-center gap-2.5 text-xs uppercase">
                <User className="h-4 w-4" /> Personal Settings
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {me.role === 'organizer' && (
              <button
                type="button"
                onClick={() => setActiveTab('business')}
                className={`w-full text-left p-4 rounded-2xl border flex items-center justify-between transition-colors ${
                  activeTab === 'business'
                    ? 'bg-[#20211f] text-[#d9ed00] border-[#20211f]'
                    : 'bg-[#fff9ed] text-[#23251d] border-[#24261e]/15 hover:border-[#23251d]'
                }`}
                style={monoStyle}
              >
                <span className="flex items-center gap-2.5 text-xs uppercase">
                  <Building className="h-4 w-4" /> Business & Banking
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            <div className="p-5 rounded-2xl bg-[#1d3013] text-[#f4f0e5] mt-2 space-y-2.5">
              <span className="text-[10px] uppercase text-[#d7ef00] flex items-center gap-1.5" style={monoStyle}>
                <Shield className="h-3.5 w-3.5" /> SAFE & SECURE
              </span>
              <p className="text-xs text-[#f4f0e5]/80 leading-relaxed">
                Organizer bank accounts are verified directly with Paystack for automated split settlement.
              </p>
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-2">
            <form
              onSubmit={handleSave}
              className="rounded-[18px] border border-[#24261e]/15 bg-[#fff9ed] p-6 sm:p-8 shadow-sm flex flex-col gap-6"
            >
              {activeTab === 'personal' && (
                <div className="flex flex-col gap-5">
                  <div className="border-b border-[#24261e]/15 pb-3">
                    <h2 className="text-xl uppercase tracking-tight text-[#23251d]">Personal Settings</h2>
                    <p className="text-xs text-[#59594e] mt-1">Manage your name and phone number.</p>
                  </div>

                  <div>
                    <label className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                      Email Address
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        disabled
                        value={me.email}
                        className="h-11 w-full rounded-xl border border-[#24261e]/15 bg-[#f5f0e6] px-4 text-sm text-[#59594e] cursor-not-allowed"
                      />
                      <Mail className="absolute right-4 top-3.5 h-4 w-4 text-[#59594e]/60" />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                      Phone Number
                    </label>
                    <div className="flex rounded-xl border border-[#24261e]/25 bg-[#f5f0e6]/70 overflow-hidden focus-within:border-[#23251d]">
                      <div className="flex items-center px-4 border-r border-[#24261e]/15 text-xs text-[#59594e]" style={monoStyle}>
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
                          className="h-11 w-full bg-transparent px-4 text-sm text-[#23251d] focus:outline-none"
                        />
                        <Phone className="absolute right-4 top-3.5 h-4 w-4 text-[#59594e]/60 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'business' && me.role === 'organizer' && (
                <div className="flex flex-col gap-5">
                  <div className="border-b border-[#24261e]/15 pb-3">
                    <h2 className="text-xl uppercase tracking-tight text-[#23251d]">Business & Payout Banking</h2>
                    <p className="text-xs text-[#59594e] mt-1">
                      Ticket revenue settles automatically to your verified Paystack subaccount.
                    </p>
                  </div>

                  <div>
                    <label className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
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
                    <label className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                      Settlement Bank
                    </label>
                    {loadingBanks ? (
                      <div className="flex items-center gap-2 text-xs text-[#59594e] h-11 px-4 border border-[#24261e]/20 rounded-xl bg-[#f5f0e6]">
                        <Disc className="h-3.5 w-3.5 animate-spin" /> Loading Nigerian banks...
                      </div>
                    ) : (
                      <SearchableSelect
                        options={banks.map((bank) => ({ value: `${bank.code}:${bank.name}`, label: bank.name }))}
                        value={bankName}
                        onChange={setBankName}
                        placeholder="Select Settlement Bank..."
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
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
                        <CreditCard className="absolute right-4 top-3.5 h-4 w-4 text-[#59594e]/60" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] uppercase text-[#59594e] block mb-1.5" style={monoStyle}>
                        Verified Account Name
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          readOnly
                          placeholder={resolvingAccount ? 'Verifying...' : 'Resolved automatically'}
                          value={accountName}
                          className={`${inputCls} pr-10 ${
                            accountName ? 'border-[#1d3013] bg-[#d7ef00]/20 text-[#1d3013] font-bold' : 'cursor-not-allowed'
                          }`}
                        />
                        {resolvingAccount && <Disc className="absolute right-3 top-3.5 h-4 w-4 animate-spin text-[#23251d]" />}
                        {accountName && !resolvingAccount && <CheckCircle className="absolute right-3 top-3.5 h-4 w-4 text-[#1d3013]" />}
                        {accountError && !resolvingAccount && <AlertCircle className="absolute right-3 top-3.5 h-4 w-4 text-red-600" />}
                      </div>
                      {accountError && <span className="text-[11px] text-red-600 mt-1 block">{accountError}</span>}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[#24261e]/15 flex justify-end">
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="px-7 h-12 rounded-full bg-[#20211f] text-[#d9ed00] hover:text-[#fff9ed] text-xs uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-55"
                  style={monoStyle}
                >
                  {isUpdatingProfile ? <Disc className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  <span>{isUpdatingProfile ? 'SAVING...' : 'SAVE CHANGES'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
