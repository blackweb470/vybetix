'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';
import { useToast } from '../../../components/ui/toast';
import { QrCode, Disc, MapPin, Calendar, ArrowRight } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';

interface AssignedEvent {
  id: string;
  title: string;
  slug: string;
  cover_image_url: string;
  event_date: string;
  venue: string;
  city: string;
}

export default function StaffScanPortal() {
  const { user } = useAuth();
  const [events, setEvents] = useState<AssignedEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (user && user.role !== 'organizer' && user.role !== 'admin' && user.role !== 'gate_staff') {
      setIsLoading(false);
      return;
    }

    const fetchAssignedEvents = async () => {
      try {
        const response = await api.get('/api/events/staff/assigned');
        setEvents(response.data.data || []);
      } catch (err: any) {
        toast({ title: 'Error', description: err.response?.data?.message || 'Failed to load assigned events', variant: 'destructive' });
      } finally {
        setIsLoading(false);
      }
    };

    fetchAssignedEvents();
  }, [user, toast]);

  const monoStyle = { fontFamily: "var(--font-space-mono), 'Space Mono', monospace" };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-36 bg-[#242222] min-h-screen text-[#f4f0e5]">
        <Disc className="h-9 w-9 text-[#d7ef00] animate-spin mb-4" />
        <span className="text-xs uppercase tracking-widest text-[#f4f0e5]/60" style={monoStyle}>
          Loading assigned events...
        </span>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#242222] text-[#f4f0e5]"
      style={{ fontFamily: "var(--font-arimo), 'Arimo', sans-serif" }}
    >
      <div className="w-full border-b border-white/10 bg-[#242222] px-5 sm:px-9 py-7">
        <div className="mx-auto max-w-4xl">
          <p className="text-[11px] uppercase tracking-wider text-[#d7ef00] mb-1.5" style={monoStyle}>
            GATE PORTAL · OFFLINE-READY
          </p>
          <h1 className="text-3xl sm:text-5xl uppercase tracking-tight text-[#f4f0e5] flex items-center gap-3">
            <QrCode className="h-8 w-8 text-[#d7ef00]" />
            Scan Tickets
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-5 sm:px-9 py-10">
        <div className="mb-8">
          <h2 className="text-sm uppercase tracking-wider text-[#f4f0e5]" style={monoStyle}>
            Assigned Events
          </h2>
          <p className="text-sm text-[#f4f0e5]/65 mt-1">
            Select an event to open the live &amp; zero-signal gate scanner.
          </p>
        </div>

        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4 border border-white/15 rounded-2xl bg-white/5 text-center px-6">
            <QrCode className="h-10 w-10 text-[#d7ef00]" />
            <div>
              <p className="text-lg uppercase text-[#f4f0e5] mb-1">No Assigned Events</p>
              <p className="text-sm text-[#f4f0e5]/65">
                You haven’t been added to the gate team for any upcoming events.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {events.map((event) => (
              <Link key={event.id} href={`/scan/${event.id}`} className="block">
                <div className="group flex flex-col sm:flex-row items-center gap-4 p-4 rounded-[16px] bg-[#fff9ed] text-[#23251d] hover:-translate-y-0.5 transition-transform h-full">
                  <div className="relative w-full sm:w-24 h-32 sm:h-24 rounded-xl overflow-hidden shrink-0 bg-[#1d3013]">
                    {event.cover_image_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={event.cover_image_url}
                        alt={event.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#d7ef00] text-xs uppercase" style={monoStyle}>
                        LIVE
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col flex-1 min-w-0 w-full py-1">
                    <h3 className="text-lg uppercase font-bold text-[#23251d] line-clamp-1 mb-1">
                      {event.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] uppercase text-[#59594e] mb-1" style={monoStyle}>
                      <Calendar className="h-3 w-3" />
                      {new Date(event.event_date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] uppercase text-[#59594e] line-clamp-1" style={monoStyle}>
                      <MapPin className="h-3 w-3" />
                      {event.venue}, {event.city}
                    </div>
                    <div
                      className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#20211f] text-[#d9ed00] text-[10px] uppercase w-fit"
                      style={monoStyle}
                    >
                      Open Scanner <ArrowRight className="h-3 w-3" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
