'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useEvent, useUpdateEvent, useUniversities, useUploadCoverImage, useDeleteEvent } from '../../../../../hooks/useEvents';
import { useToast } from '../../../../../components/ui/toast';
import { formatNaira } from '../../../../../lib/utils';
import { Calendar, ArrowLeft, ArrowRight, Plus, Trash2, CheckCircle, FileText, MapPin, Ticket, GraduationCap, Disc, Upload, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';
import { SearchableSelect } from '../../../../../components/ui/searchable-select';

const CATEGORY_OPTIONS = [
  { value: 'music', label: 'Music & Concerts' },
  { value: 'sports', label: 'Sports & Fitness' },
  { value: 'tech', label: 'Tech & Science' },
  { value: 'comedy', label: 'Comedy & Drama' },
  { value: 'church', label: 'Religion & Church' },
  { value: 'campus', label: 'Campus Event' },
  { value: 'food', label: 'Food & Drinks' },
  { value: 'other', label: 'Other / Custom Category' },
];

const CITY_OPTIONS = [
  { value: 'abia', label: 'Abia' },
  { value: 'abuja_fct', label: 'Abuja FCT' },
  { value: 'adamawa', label: 'Adamawa' },
  { value: 'akwa_ibom', label: 'Akwa Ibom' },
  { value: 'anambra', label: 'Anambra' },
  { value: 'bauchi', label: 'Bauchi' },
  { value: 'bayelsa', label: 'Bayelsa' },
  { value: 'benue', label: 'Benue' },
  { value: 'borno', label: 'Borno' },
  { value: 'cross_river', label: 'Cross River' },
  { value: 'delta', label: 'Delta' },
  { value: 'ebonyi', label: 'Ebonyi' },
  { value: 'edo', label: 'Edo' },
  { value: 'ekiti', label: 'Ekiti' },
  { value: 'enugu', label: 'Enugu' },
  { value: 'gombe', label: 'Gombe' },
  { value: 'imo', label: 'Imo' },
  { value: 'jigawa', label: 'Jigawa' },
  { value: 'kaduna', label: 'Kaduna' },
  { value: 'kano', label: 'Kano' },
  { value: 'katsina', label: 'Katsina' },
  { value: 'kebbi', label: 'Kebbi' },
  { value: 'kogi', label: 'Kogi' },
  { value: 'kwara', label: 'Kwara' },
  { value: 'lagos', label: 'Lagos' },
  { value: 'nasarawa', label: 'Nasarawa' },
  { value: 'niger', label: 'Niger' },
  { value: 'ogun', label: 'Ogun' },
  { value: 'ondo', label: 'Ondo' },
  { value: 'osun', label: 'Osun' },
  { value: 'oyo', label: 'Oyo' },
  { value: 'plateau', label: 'Plateau' },
  { value: 'rivers', label: 'Rivers' },
  { value: 'sokoto', label: 'Sokoto' },
  { value: 'taraba', label: 'Taraba' },
  { value: 'yobe', label: 'Yobe' },
  { value: 'zamfara', label: 'Zamfara' }
];

interface TicketTierForm {
  id?: string;
  name: string;
  type?: 'free' | 'paid';
  price: string;
  quantity: string;
  sold?: number;
  description: string;
}

const STEPS = [
  { num: 1, label: 'Event Info', icon: FileText },
  { num: 2, label: 'Venue & Date', icon: MapPin },
  { num: 3, label: 'Ticket Tiers', icon: Ticket },
  { num: 4, label: 'Review & Save', icon: CheckCircle },
];

export default function EditEventWizardPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  
  const eventId = params?.id as string;
  const { data: event, isLoading: isEventLoading, error: eventError } = useEvent(eventId);
  const updateMutation = useUpdateEvent();
  const deleteMutation = useDeleteEvent();
  const { data: universities } = useUniversities();
  const uploadMutation = useUploadCoverImage();
  
  const [step, setStep] = useState(1);
  const [isInitialized, setIsInitialized] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('music');
  const [manualCategory, setManualCategory] = useState('');
  const [manualUniversityName, setManualUniversityName] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [imageInputMode, setImageInputMode] = useState<'file' | 'url'>('file');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isUniversityOnly, setIsUniversityOnly] = useState(false);
  const [universityId, setUniversityId] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('18:00');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('23:00');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('lagos');
  const [eventStatus, setEventStatus] = useState<'draft' | 'published' | 'cancelled'>('published');
  const [tiers, setTiers] = useState<TicketTierForm[]>([
    { name: 'Standard Gate', type: 'paid', price: '5000', quantity: '200', description: 'General access entry' }
  ]);

  // Pre-fill form when event data is loaded
  useEffect(() => {
    if (event && !isInitialized) {
      setTitle(event.title || '');
      setDescription(event.description || '');
      setCategory(event.category || 'music');
      setManualCategory(event.custom_category || '');
      setCoverImageUrl(event.cover_image_url || '');
      setIsUniversityOnly(!!event.is_university_only);
      
      if (event.university_id) {
        setUniversityId(event.university_id);
      } else if (event.custom_university) {
        setUniversityId('custom');
        setManualUniversityName(event.custom_university);
      } else {
        setUniversityId('');
      }

      if (event.event_date) {
        try {
          const d = new Date(event.event_date);
          const localYear = d.getFullYear();
          const localMonth = String(d.getMonth() + 1).padStart(2, '0');
          const localDate = String(d.getDate()).padStart(2, '0');
          setEventDate(`${localYear}-${localMonth}-${localDate}`);
          
          const localHours = String(d.getHours()).padStart(2, '0');
          const localMinutes = String(d.getMinutes()).padStart(2, '0');
          setEventTime(`${localHours}:${localMinutes}`);
        } catch (e) {
          console.error('Error parsing date:', e);
        }
      }
      
      if (event.end_date) {
        try {
          const d = new Date(event.end_date);
          const localYear = d.getFullYear();
          const localMonth = String(d.getMonth() + 1).padStart(2, '0');
          const localDate = String(d.getDate()).padStart(2, '0');
          setEndDate(`${localYear}-${localMonth}-${localDate}`);
          
          const localHours = String(d.getHours()).padStart(2, '0');
          const localMinutes = String(d.getMinutes()).padStart(2, '0');
          setEndTime(`${localHours}:${localMinutes}`);
        } catch (e) {
          console.error('Error parsing end date:', e);
        }
      }
      
      setVenue(event.venue || '');
      setCity(event.city || 'lagos');
      if (event.status === 'draft' || event.status === 'published' || event.status === 'cancelled') {
        setEventStatus(event.status);
      }

      if (event.tiers && event.tiers.length > 0) {
        setTiers(event.tiers.map((t: any) => ({
          id: t.id,
          name: t.name || '',
          type: (t.price === 0 || t.price === '0') ? 'free' : 'paid',
          price: String(t.price ? t.price / 100 : 0),
          quantity: String(t.quantity || 0),
          sold: Number(t.sold || 0),
          description: t.description || ''
        })));
      }

      setIsInitialized(true);
    }
  }, [event, isInitialized]);

  const inputCls = "h-11 w-full rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 text-sm text-zinc-100 placeholder-zinc-600 focus:border-[#d7ef00] focus:outline-none focus:ring-2 focus:ring-[#d7ef00]/20 transition-all";

  const handleAddTier = () => setTiers([...tiers, { name: '', type: 'paid', price: '', quantity: '', description: '' }]);
  const handleRemoveTier = (i: number) => {
    if (tiers.length === 1) {
      toast({ title: 'Minimum 1 tier required', variant: 'destructive' });
      return;
    }
    if ((tiers[i]?.sold || 0) > 0) {
      toast({ title: 'Cannot delete tier', description: `This tier already has ${tiers[i].sold} ticket(s) sold.`, variant: 'destructive' });
      return;
    }
    setTiers(tiers.filter((_, idx) => idx !== i));
  };
  const handleTierChange = (i: number, f: keyof TicketTierForm, v: string) => {
    const u = [...tiers];
    u[i] = { ...u[i], [f]: v, ...(f === 'type' && v === 'free' ? { price: '0' } : {}) };
    setTiers(u);
  };

  const handleNext = () => {
    if (step === 1) {
      const effectiveCoverUrl = coverImageUrl || (imageInputMode === 'url' ? imageUrlInput.trim() : '');
      if (title.trim().length < 3) {
        toast({ title: 'Title too short', description: 'Event title must be at least 3 characters.', variant: 'destructive' }); return;
      }
      if (description.trim().length < 10) {
        toast({ title: 'Description too short', description: 'Please write at least 10 characters describing your event.', variant: 'destructive' }); return;
      }
      if (!effectiveCoverUrl || !/^https?:\/\/.+/i.test(effectiveCoverUrl)) {
        toast({ title: 'Cover image required', description: 'Upload a cover image or enter a valid http(s) image URL.', variant: 'destructive' }); return;
      }
      if (effectiveCoverUrl !== coverImageUrl) {
        setCoverImageUrl(effectiveCoverUrl);
      }
      if (category === 'other' && !manualCategory.trim()) {
        toast({ title: 'Missing category', description: 'Please enter your custom category name.', variant: 'destructive' }); return;
      }
      if (isUniversityOnly && !universityId) {
        toast({ title: 'Select campus', description: 'Choose target university network.', variant: 'destructive' }); return;
      }
      if (isUniversityOnly && universityId === 'custom' && !manualUniversityName.trim()) {
        toast({ title: 'Missing university', description: 'Please enter your university name manually.', variant: 'destructive' }); return;
      }
    }
    if (step === 2) {
      if (!eventDate || !eventTime || !endDate || !endTime || venue.trim().length < 3) {
        toast({ title: 'Missing info', description: 'Complete start date, end date, time and a venue (at least 3 characters).', variant: 'destructive' }); return;
      }
      const startDt = new Date(`${eventDate}T${eventTime}`);
      const endDt = new Date(`${endDate}T${endTime}`);
      if (isNaN(startDt.getTime()) || isNaN(endDt.getTime()) || endDt <= startDt) {
        toast({ title: 'Invalid dates', description: 'Event end date and time must be after the start date and time.', variant: 'destructive' }); return;
      }
    }
    if (step === 3) {
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        const qty = parseInt(t.quantity, 10);
        const priceNum = parseFloat(t.price || '0');
        const sold = t.sold || 0;
        if (t.name.trim().length < 2) {
          toast({ title: `Tier #${i + 1} invalid`, description: 'Tier name must be at least 2 characters.', variant: 'destructive' }); return;
        }
        if (t.type === 'paid' && (isNaN(priceNum) || priceNum < 0 || !t.price)) {
          toast({ title: `Tier #${i + 1} invalid`, description: 'Enter a valid ticket price in Naira.', variant: 'destructive' }); return;
        }
        if (isNaN(qty) || qty < Math.max(1, sold)) {
          toast({
            title: `Tier #${i + 1} invalid`,
            description: sold > 0 ? `Quantity cannot be lower than the ${sold} tickets already sold.` : 'Ticket quantity must be at least 1.',
            variant: 'destructive'
          }); return;
        }
        if (t.description.trim().length > 0 && t.description.trim().length < 5) {
          toast({ title: `Tier #${i + 1} invalid`, description: 'Tier description must be at least 5 characters (or leave blank).', variant: 'destructive' }); return;
        }
      }
    }
    setStep(step + 1);
  };

  const handleSubmit = async () => {
    try {
      const isoEventDate = new Date(`${eventDate}T${eventTime}`).toISOString();
      const isoEndDate = new Date(`${endDate}T${endTime}`).toISOString();
      
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      if (category === 'other' && manualCategory.trim()) {
        formData.append('customCategory', manualCategory.trim());
      } else {
        formData.append('customCategory', '');
      }
      
      formData.append('cover_image_url', coverImageUrl);
      formData.append('is_university_only', String(isUniversityOnly));
      
      if (isUniversityOnly) {
        if (universityId === 'custom' && manualUniversityName.trim()) {
          formData.append('customUniversity', manualUniversityName.trim());
          formData.append('university_id', '');
        } else if (universityId) {
          formData.append('university_id', universityId);
          formData.append('customUniversity', '');
        }
      } else {
        formData.append('university_id', '');
        formData.append('customUniversity', '');
      }
      
      formData.append('event_date', isoEventDate);
      formData.append('end_date', isoEndDate);
      formData.append('venue', venue);
      formData.append('city', city.toLowerCase().replace(' ', '_'));
      formData.append('status', eventStatus);
      formData.append('ticket_tiers', JSON.stringify(
        tiers.map(t => ({
          id: t.id,
          name: t.name,
          price: t.type === 'free' ? 0 : Math.round(parseFloat(t.price || '0') * 100),
          quantity: parseInt(t.quantity),
          description: t.description || 'Standard access'
        }))
      ));

      await updateMutation.mutateAsync({ id: eventId, formData });
      toast({ title: 'Event Updated!', description: 'Your changes have been saved.', variant: 'success' });
      router.push('/dashboard');
    } catch (err: any) {
      toast({ title: 'Failed to update', description: err.response?.data?.message || err.message, variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you absolutely sure you want to delete this event? This action cannot be undone.')) {
      try {
        await deleteMutation.mutateAsync(eventId);
        toast({ title: 'Event Deleted', description: 'Your event has been successfully deleted.', variant: 'success' });
        router.push('/dashboard');
      } catch (err: any) {
        toast({ title: 'Failed to delete', description: err.response?.data?.message || err.message, variant: 'destructive' });
      }
    }
  };

  const universityOptions = [
    { value: '', label: 'Select University Network' },
    ...(universities?.map((u: any) => ({ value: u.id, label: `${u.name} (${u.short_code})` })) || []),
    { value: 'custom', label: 'Other / Custom University (Enter manually)' }
  ];

  if (isEventLoading) {
    return (
      <div className="w-full min-h-screen bg-[#242222] flex flex-col items-center justify-center gap-4 text-zinc-100 font-outfit">
        <Disc className="h-10 w-10 text-[#d7ef00] animate-spin" />
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Loading event data...</span>
      </div>
    );
  }

  if (eventError || !event) {
    return (
      <div className="w-full min-h-screen bg-[#242222] flex flex-col items-center justify-center gap-5 text-zinc-100 font-outfit">
        <h3 className="text-sm font-black uppercase tracking-wider text-red-500">Failed to load event</h3>
        <p className="text-xs text-zinc-500">Event may not exist or you lack authorization to modify it.</p>
        <button onClick={() => window.location.href = '/dashboard'} className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-zinc-800 text-zinc-300 hover:text-white transition-all text-xs font-black uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4" />Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#242222] font-outfit text-zinc-100">
      {/* Header */}
      <div className="w-full border-b border-zinc-900/80 bg-zinc-950/80 backdrop-blur-xl px-6 py-5 sticky top-0 z-30">
        <div className="mx-auto max-w-3xl flex items-center justify-between">
          <button onClick={() => router.push('/dashboard')} className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />Dashboard
          </button>
          <h1 className="text-sm font-black text-white font-syne uppercase tracking-widest">Edit Event</h1>
          <div className="text-xs font-black text-zinc-600 uppercase tracking-widest">Step {step}/4</div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-6 py-10">
        {/* Step indicator */}
        <div className="flex items-center mb-10 justify-center">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const done = step > s.num;
            const active = step === s.num;
            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => setStep(s.num)}
                  className="flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all ${done ? 'bg-[#d7ef00] border-[#d7ef00] text-white' : active ? 'bg-transparent border-[#d7ef00] text-[#d7ef00]' : 'bg-transparent border-zinc-800 text-zinc-600 hover:border-zinc-600'}`}>
                    {done ? <CheckCircle className="h-4.5 w-4.5" /> : <Icon className="h-4 w-4" />}
                  </div>
                  <span className={`text-[9px] font-black uppercase tracking-widest hidden sm:block ${active ? 'text-white' : done ? 'text-[#d7ef00]' : 'text-zinc-600'}`}>{s.label}</span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div className={`w-20 h-0.5 mx-2 transition-all ${step > s.num ? 'bg-[#d7ef00]' : 'bg-zinc-900'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Step content panel */}
        <div className="rounded-2xl border border-zinc-900 bg-zinc-950/40 backdrop-blur-xl p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="flex flex-col gap-5">
              <h2 className="text-lg font-black text-white font-syne uppercase tracking-tight flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#d7ef00]" />Event Information
              </h2>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Event Title</label>
                <input type="text" placeholder="e.g. Lagos Neon Waves Concert" value={title} onChange={e => setTitle(e.target.value)} className={inputCls} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Description</label>
                <textarea rows={4} placeholder="Tell attendees what the vibe is all about..." value={description} onChange={e => setDescription(e.target.value)} className="w-full rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:border-[#d7ef00] focus:outline-none focus:ring-2 focus:ring-[#d7ef00]/20 transition-all resize-none" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Category</label>
                  <SearchableSelect
                    variant="dark"
                    options={CATEGORY_OPTIONS}
                    value={category}
                    onChange={setCategory}
                    placeholder="Select a category..."
                  />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Event Cover Image</label>
                  {/* Mode toggle */}
                  <div className="flex rounded-xl border border-zinc-800 overflow-hidden">
                    <button type="button" onClick={() => setImageInputMode('file')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all ${ imageInputMode === 'file' ? 'bg-[#d7ef00] text-[#23251d]' : 'bg-zinc-950 text-zinc-500 hover:text-zinc-300' }`}>
                      <Upload className="h-3.5 w-3.5" /> Upload File
                    </button>
                    <button type="button" onClick={() => setImageInputMode('url')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all ${ imageInputMode === 'url' ? 'bg-[#d7ef00] text-[#23251d]' : 'bg-zinc-950 text-zinc-500 hover:text-zinc-300' }`}>
                      <LinkIcon className="h-3.5 w-3.5" /> Paste URL
                    </button>
                  </div>
                  {/* File mode */}
                  {imageInputMode === 'file' && (
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 5 * 1024 * 1024) {
                            toast({ title: 'File too large', description: 'Cover image must be 5MB or smaller.', variant: 'destructive' });
                            return;
                          }
                          try {
                            const url = await uploadMutation.mutateAsync(file);
                            setCoverImageUrl(url);
                            setImageUrlInput('');
                            toast({ title: 'Image Uploaded', description: 'Cover image uploaded successfully.', variant: 'success' });
                          } catch (err: any) {
                            toast({ title: 'Upload Failed', description: err.response?.data?.message || err.message, variant: 'destructive' });
                          }
                        }}
                        className="hidden"
                        id="cover-upload-edit"
                        disabled={uploadMutation.isPending}
                      />
                      <label
                        htmlFor="cover-upload-edit"
                        className={`flex items-center justify-center gap-2 h-11 w-full rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 text-sm text-zinc-100 cursor-pointer hover:border-[#d7ef00] hover:text-[#d7ef00] transition-all ${uploadMutation.isPending ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        {uploadMutation.isPending ? (
                          <><Disc className="h-4 w-4 animate-spin" /> Uploading...</>
                        ) : (
                          <><Upload className="h-4 w-4" /> Choose New File (max 5MB)</>
                        )}
                      </label>
                    </div>
                  )}
                  {/* URL mode */}
                  {imageInputMode === 'url' && (
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder="https://example.com/cover.jpg"
                        value={imageUrlInput}
                        onChange={e => {
                          const val = e.target.value;
                          setImageUrlInput(val);
                          if (/^https?:\/\/.+/i.test(val.trim())) {
                            setCoverImageUrl(val.trim());
                          }
                        }}
                        className={inputCls + ' flex-1'}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!imageUrlInput.trim()) return;
                          setCoverImageUrl(imageUrlInput.trim());
                          toast({ title: 'URL Set', description: 'Cover image URL applied.', variant: 'success' });
                        }}
                        className="px-4 h-11 rounded-xl border border-[#d7ef00] text-[#d7ef00] text-xs font-black uppercase tracking-widest hover:bg-[#d7ef00] hover:text-[#23251d] transition-all shrink-0"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                  {/* Preview thumbnail */}
                  {coverImageUrl && (
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-950/20 border border-emerald-800/30">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={coverImageUrl} alt="preview" className="h-10 w-16 rounded-lg object-cover shrink-0" />
                      <span className="text-xs text-emerald-400 font-bold flex-1 truncate">Cover image ready</span>
                      <button type="button" onClick={() => { setCoverImageUrl(''); setImageUrlInput(''); }} className="text-zinc-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest transition-colors">Remove</button>
                    </div>
                  )}
                </div>
              </div>
              {category === 'other' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Custom Category Name</label>
                  <input type="text" placeholder="e.g. Web3 Seminar, Art Exhibition" value={manualCategory} onChange={e => setManualCategory(e.target.value)} className={inputCls} />
                </div>
              )}
              <div className="border-t border-zinc-900 pt-5 flex flex-col gap-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={isUniversityOnly} onChange={e => setIsUniversityOnly(e.target.checked)} className="h-4 w-4 rounded border-zinc-700 text-[#d7ef00] bg-zinc-950 focus:ring-[#d7ef00]" />
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-purple-400" />
                    <span className="text-xs font-black text-zinc-300 uppercase tracking-wider">Restrict to university students (.edu.ng)</span>
                  </div>
                </label>
                {isUniversityOnly && (
                  <div className="flex flex-col gap-1.5 ml-7">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Target Campus</label>
                    <select value={universityId} onChange={e => setUniversityId(e.target.value)} className={inputCls}>
                      {universityOptions.map(o => <option key={o.value} value={o.value} className="bg-zinc-900">{o.label}</option>)}
                    </select>
                  </div>
                )}
                {isUniversityOnly && universityId === 'custom' && (
                  <div className="flex flex-col gap-1.5 ml-7">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">University Name (Manual Entry)</label>
                    <input type="text" placeholder="e.g. University of Lagos (UNILAG)" value={manualUniversityName} onChange={e => setManualUniversityName(e.target.value)} className={inputCls} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="flex flex-col gap-5">
              <h2 className="text-lg font-black text-white font-syne uppercase tracking-tight flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#d7ef00]" />Venue & Date
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Start Date</label>
                  <input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} className={inputCls} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Gate Opening Time</label>
                  <input type="time" value={eventTime} onChange={e => setEventTime(e.target.value)} className={inputCls} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">End Date</label>
                  <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className={inputCls} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">End Time</label>
                  <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Venue Address</label>
                <input type="text" placeholder="e.g. Landmark Beach Pavilion, Victoria Island" value={venue} onChange={e => setVenue(e.target.value)} className={inputCls} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">City</label>
                <SearchableSelect
                  variant="dark"
                  options={CITY_OPTIONS}
                  value={city}
                  onChange={setCity}
                  placeholder="Select a State / City..."
                />
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-white font-syne uppercase tracking-tight flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-[#d7ef00]" />Ticket Tiers
                </h2>
                <button onClick={handleAddTier} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-[#d7ef00] hover:text-[#d7ef00] transition-all text-[10px] font-black uppercase tracking-widest">
                  <Plus className="h-3.5 w-3.5" />Add Tier
                </button>
              </div>
              <div className="flex flex-col gap-4">
                {tiers.map((tier, idx) => (
                  <div key={idx} className="p-5 border border-zinc-900 rounded-2xl bg-zinc-950/40 flex flex-col gap-4 relative">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-[#d7ef00] uppercase tracking-widest">Tier #{idx + 1}</span>
                        {(tier.sold || 0) > 0 && (
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {tier.sold} sold
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveTier(idx)}
                        disabled={(tier.sold || 0) > 0}
                        title={(tier.sold || 0) > 0 ? 'Tiers with sold tickets cannot be deleted' : 'Remove tier'}
                        className="p-1.5 rounded-lg border border-zinc-800 hover:bg-red-950/30 text-zinc-500 hover:text-red-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="flex bg-zinc-900 p-1 rounded-xl w-full sm:w-fit justify-between sm:justify-start">
                        <button 
                          type="button"
                          onClick={() => handleTierChange(idx, 'type', 'free')}
                          className={`flex-1 sm:flex-none sm:px-6 px-4 py-2 sm:py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${tier.type === 'free' ? 'bg-[#d7ef00] text-[#23251d] shadow-md' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                          Free
                        </button>
                        <button 
                          type="button"
                          onClick={() => handleTierChange(idx, 'type', 'paid')}
                          className={`flex-1 sm:flex-none sm:px-6 px-4 py-2 sm:py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${tier.type === 'paid' ? 'bg-[#d7ef00] text-[#23251d] shadow-md' : 'text-zinc-500 hover:text-zinc-300'}`}
                        >
                          Paid
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Tier Name</label>
                          <input type="text" placeholder="VIP Pass" value={tier.name} onChange={e => handleTierChange(idx, 'name', e.target.value)} className={inputCls} />
                        </div>
                        {tier.type === 'paid' && (
                          <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Price (₦)</label>
                            <input type="number" placeholder="15000" value={tier.price} onChange={e => handleTierChange(idx, 'price', e.target.value)} className={inputCls} />
                          </div>
                        )}
                        <div className={`flex flex-col gap-1.5 ${tier.type === 'free' ? 'sm:col-span-2' : ''}`}>
                          <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Quantity</label>
                          <input type="number" placeholder="150" value={tier.quantity} onChange={e => handleTierChange(idx, 'quantity', e.target.value)} className={inputCls} />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Description</label>
                      <input type="text" placeholder="Includes complementary drinks at the lounge" value={tier.description} onChange={e => handleTierChange(idx, 'description', e.target.value)} className={inputCls} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="flex flex-col gap-5">
              <h2 className="text-lg font-black text-white font-syne uppercase tracking-tight flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-emerald-400" />Review & Save
              </h2>
              <div className="flex flex-col gap-3 p-5 rounded-2xl border border-zinc-900 bg-zinc-950/30 text-sm">
                {[
                  ['Event Title', title],
                  ['Venue', `${venue}, ${city}`],
                  ['Starts', `${eventDate} at ${eventTime}`],
                  ['Ends', `${endDate} at ${endTime}`],
                  ['Category', category === 'other' ? `Custom: ${manualCategory}` : CATEGORY_OPTIONS.find(o => o.value === category)?.label || category],
                  ['Campus Lock', isUniversityOnly ? (universityId === 'custom' ? `Custom Campus: ${manualUniversityName}` : 'ACTIVE — Student only') : 'Open to everyone'],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between items-center py-2.5 border-b border-zinc-900/60 last:border-0">
                    <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{label}</span>
                    <span className="font-bold text-white text-xs text-right max-w-[60%] truncate">{value}</span>
                  </div>
                ))}
                <div className="pt-3 flex flex-col gap-2">
                  <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Ticket Tiers</span>
                  {tiers.map((t, i) => (
                    <div key={i} className="flex justify-between items-center p-3 rounded-xl border border-zinc-900 bg-zinc-950">
                      <span className="text-xs font-bold text-zinc-200 uppercase">{t.name} × {t.quantity}</span>
                      <span className="text-sm font-black text-[#d7ef00]">{t.type === 'free' ? 'FREE' : formatNaira(parseFloat(t.price || '0') * 100)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Navigation row */}
          <div className="flex justify-between mt-8 pt-6 border-t border-zinc-900 gap-3">
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button type="button" onClick={() => setStep(step - 1)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white transition-all text-xs font-black uppercase tracking-widest">
                  <ArrowLeft className="h-4 w-4" />Back
                </button>
              )}
              <button type="button" onClick={() => router.push('/dashboard')} className="text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors px-3 py-2">
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleDelete} 
                disabled={deleteMutation.isPending}
                className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-red-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all ml-2"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Event'}
              </button>
            </div>
            {step < 4 ? (
              <button onClick={handleNext} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#d7ef00] hover:opacity-90 text-[#23251d] text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-[#d7ef00]/20">
                Next<ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={updateMutation.isPending} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-emerald-500/20 disabled:opacity-60">
                {updateMutation.isPending ? <Disc className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                Save Changes
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
