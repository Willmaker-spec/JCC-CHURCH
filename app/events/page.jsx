"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, Radio } from 'lucide-react';
import { fetchPublishedEvents, formatEventRange, getEventStartTimestamp, getEventStatus, getEventStatusLabel } from '@/lib/events';
import { supabase } from '@/lib/supabase';

function EventCountdown({ startsAt }) {
  const timestamp = startsAt ? Date.parse(startsAt) : Number.NaN;
  const [currentTime, setCurrentTime] = useState(null);

  useEffect(() => {
    if (!Number.isFinite(timestamp)) return;

    let intervalId;
    const updateCountdown = () => {
      const now = Date.now();
      setCurrentTime(now);
      if (now >= timestamp) window.clearInterval(intervalId);
    };
    const timeoutId = window.setTimeout(updateCountdown, 0);
    intervalId = window.setInterval(updateCountdown, 1000);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [timestamp]);

  if (!startsAt || !Number.isFinite(timestamp)) {
    return <p className="mt-5 rounded-xl bg-[#f7f8fa] px-4 py-3 text-xs font-semibold text-jcc-navy/60">Next date and time to be announced</p>;
  }
  if (currentTime === null) {
    return <p className="mt-5 rounded-xl bg-[#f7f8fa] px-4 py-3 text-xs font-semibold text-jcc-navy/60">Preparing countdown…</p>;
  }

  const secondsLeft = Math.max(0, Math.floor((timestamp - currentTime) / 1000));
  if (secondsLeft === 0) {
    return <p className="mt-5 rounded-xl bg-jcc-cream px-4 py-3 text-xs font-bold text-jcc-navy">This gathering is underway</p>;
  }

  const units = [
    { label: 'Days', value: Math.floor(secondsLeft / 86400) },
    { label: 'Hours', value: Math.floor((secondsLeft % 86400) / 3600) },
    { label: 'Mins', value: Math.floor((secondsLeft % 3600) / 60) },
    { label: 'Secs', value: secondsLeft % 60 },
  ];

  return <div className="mt-5 rounded-xl bg-[#f7f8fa] p-4">
    <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-jcc-navy/55">Countdown to start</p>
    <div role="timer" aria-live="off" aria-label={`Starts in ${units.map(unit => `${unit.value} ${unit.label.toLowerCase()}`).join(', ')}`} className="grid grid-cols-4 gap-2">
      {units.map(unit => <div key={unit.label} className="rounded-lg bg-white px-2 py-2 text-center">
        <span className="block font-mono text-lg font-bold tabular-nums text-jcc-navy sm:text-xl">{String(unit.value).padStart(2, '0')}</span>
        <span className="mt-1 block text-[9px] font-bold uppercase tracking-wider text-jcc-navy/50">{unit.label}</span>
      </div>)}
    </div>
  </div>;
}

function EventStatusBadge({ status }) {
  const styles = {
    upcoming: 'bg-white/95 text-jcc-navy',
    live: 'bg-red-600 text-white',
    started: 'bg-amber-100 text-amber-950',
    past: 'bg-slate-100 text-slate-600',
    unscheduled: 'bg-white/95 text-jcc-navy',
  };

  return <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] shadow-sm ${styles[status] || styles.unscheduled}`}>
    {status === 'live' && <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-white" />}
    {getEventStatusLabel(status)}
  </span>;
}

function EventCard({ event, status }) {
  return <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
    <Link href={event.ctaLink} aria-label={`View ${event.title} details`} className="relative block h-56 overflow-hidden bg-jcc-navy/5 sm:h-64">
      <Image src={event.image} alt="" fill unoptimized className="object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
      <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-jcc-navy">
        {event.type || 'Gathering'}
      </span>
      <span className="absolute right-4 top-4"><EventStatusBadge status={status} /></span>
      {status === 'live' && <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-white">
        <Radio size={15} aria-hidden="true" /> Happening now
      </span>}
    </Link>

    <div className="flex flex-1 flex-col p-5 sm:p-6">
      {event.tagline && <p className="text-xs font-bold uppercase tracking-[0.16em] text-jcc-orange">{event.tagline}</p>}
      <h3 className="mt-2 font-heading text-2xl font-bold leading-tight text-jcc-navy">
        <Link href={event.ctaLink} className="transition-colors hover:text-jcc-orange focus:outline-none focus:ring-2 focus:ring-jcc-orange">{event.title}</Link>
      </h3>
      <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">{event.description || 'Join us for worship, fellowship, and an opportunity to grow together.'}</p>

      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
        <p className="flex items-start gap-3 font-semibold text-slate-800">
          <CalendarDays size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-jcc-orange" />
          <span>{formatEventRange(event)}</span>
        </p>
        {event.location && <p className="flex items-start gap-3 text-slate-600">
          <MapPin size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-jcc-orange" />
          <span>{event.location}</span>
        </p>}
      </div>

      {status === 'upcoming' && <EventCountdown startsAt={event.event_start_at} />}
      {status === 'started' && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold leading-relaxed text-amber-950">
        This event has started. Its end time has not been added yet.
      </p>}
      <Link href={event.ctaLink} className="mt-5 inline-flex min-h-11 items-center justify-between border-t border-slate-100 pt-4 text-sm font-bold text-jcc-navy transition-colors hover:text-jcc-orange">
        {status === 'past' ? 'View event details' : status === 'live' ? 'Join this event' : 'View event details'}
        <ArrowUpRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
      </Link>
    </div>
  </article>;
}

export default function EventsPage() {
  const [dynamicEvents, setDynamicEvents] = useState([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    async function loadPublishedEvents() {
      const events = await fetchPublishedEvents();
      if (!active) return;
      setDynamicEvents(events.map(event => ({
        ...event,
        id: event.slug,
        type: event.event_type,
        image: event.image || '/images/event-hero.jpg',
        ctaLink: `/events/${event.slug}`,
      })));
    }

    loadPublishedEvents().catch(error => {
      if (!active) return;
      console.error('Unable to load published events:', error);
      setLoadError('The event schedule is temporarily unavailable. Please try again later.');
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let intervalId;
    const timeoutId = window.setTimeout(() => {
      setNow(Date.now());
      intervalId = window.setInterval(() => setNow(Date.now()), 15000);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  const eventsWithStatus = dynamicEvents.map(event => ({ ...event, status: getEventStatus(event, now) }));
  const sortByStart = (first, second) => (
    (getEventStartTimestamp(first) ?? Number.MAX_SAFE_INTEGER)
    - (getEventStartTimestamp(second) ?? Number.MAX_SAFE_INTEGER)
  );
  const activeEvents = eventsWithStatus.filter(event => event.status === 'live' || event.status === 'started').sort(sortByStart);
  const upcomingEvents = eventsWithStatus.filter(event => event.status === 'upcoming' || event.status === 'unscheduled').sort(sortByStart);
  const previousEvents = eventsWithStatus.filter(event => event.status === 'past').sort((first, second) => (
    Date.parse(second.event_end_at) - Date.parse(first.event_end_at)
  ));

  return <main className="min-h-screen bg-[#f8f7f3] text-jcc-navy">
    <section className="relative overflow-hidden bg-jcc-navy text-white">
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-jcc-gold/10 blur-3xl" />
      <div className="container relative mx-auto grid items-center gap-12 px-4 pb-14 pt-24 sm:px-6 md:pb-20 md:pt-28 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div className="max-w-2xl">
          <p className="mb-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-jcc-gold">
            <span className="h-px w-8 bg-jcc-gold" />
            Gather, grow, and belong
          </p>
          <h1 id="events-title" className="font-heading text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Make room for <span className="text-jcc-gold">what matters.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/75 md:text-xl">
            Find worship services, crusades, conferences, and community gatherings at Jubilee Christian Centre. See what is happening now, what is coming up, and revisit previous events.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <a href="#event-schedule" className="inline-flex min-h-14 items-center gap-3 rounded-lg bg-jcc-gold px-6 py-4 text-sm font-bold text-jcc-navy transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-jcc-navy">
              Explore events <ArrowRight size={18} />
            </a>
            <Link href="/contact" className="inline-flex min-h-14 items-center gap-3 rounded-lg border border-white/35 px-6 py-4 text-sm font-bold text-white transition-colors hover:border-jcc-gold hover:text-jcc-gold focus:outline-none focus:ring-2 focus:ring-jcc-gold">
              Ask a question <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/15 pt-6 text-sm font-medium text-white/70">
            <span>Worship</span>
            <span aria-hidden="true" className="text-jcc-gold">/</span>
            <span>Prayer</span>
            <span aria-hidden="true" className="text-jcc-gold">/</span>
            <span>Community</span>
          </div>
        </div>

        <div className="relative min-h-[320px] overflow-hidden rounded-2xl sm:min-h-[420px]">
          <Image
            src="/images/church-gathering.jpg"
            alt="People gathering at Jubilee Christian Centre"
            fill
            priority
            unoptimized
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-jcc-navy/85 via-jcc-navy/10 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-jcc-gold">You are welcome here</p>
            <p className="mt-2 max-w-md text-2xl font-semibold leading-snug text-white sm:text-3xl">
              Come as you are. Find a place to belong.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section id="event-schedule" aria-labelledby="event-schedule-title" className="container mx-auto px-4 py-14 sm:px-6 md:py-20 lg:px-8">
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Happening now', value: activeEvents.length, accent: 'text-red-600' },
          { label: 'Coming up', value: upcomingEvents.length, accent: 'text-jcc-orange' },
          { label: 'Previous events', value: previousEvents.length, accent: 'text-slate-500' },
        ].map(item => <div key={item.label} className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{item.label}</p>
          <p className={`mt-2 text-3xl font-extrabold ${item.accent}`}>{item.value}</p>
        </div>)}
      </div>

      <div className="mb-12 flex flex-col gap-4 border-b border-jcc-navy/10 pb-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-jcc-orange">Join us in person or online</p>
          <h2 id="event-schedule-title" className="font-heading text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">The event calendar</h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-jcc-navy/65">
          Event labels update automatically using each event&apos;s scheduled start and end times.
        </p>
      </div>

      {loadError && <p role="alert" className="mb-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{loadError}</p>}
      {loading && <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Loading events…</p>}

      {!loading && !loadError && <div className="space-y-14">
        <section aria-labelledby="happening-now-title">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-red-50 text-red-600"><Radio size={19} aria-hidden="true" /></span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-red-600">Live and in progress</p>
              <h3 id="happening-now-title" className="text-2xl font-bold">Happening now</h3>
            </div>
          </div>
          {activeEvents.length ? <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {activeEvents.map(event => <EventCard key={event.id} event={event} status={event.status} />)}
          </div> : <p className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-5 py-6 text-sm text-slate-600">There are no events in progress right now. Check what is coming up next.</p>}
        </section>

        <section aria-labelledby="upcoming-title">
          <div className="mb-6">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-jcc-orange">Plan your visit</p>
            <h3 id="upcoming-title" className="mt-1 text-2xl font-bold">Upcoming events</h3>
          </div>
          {upcomingEvents.length ? <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {upcomingEvents.map(event => <EventCard key={event.id} event={event} status={event.status} />)}
          </div> : <p className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-5 py-6 text-sm text-slate-600">No upcoming events have been announced yet. Please check back soon.</p>}
        </section>

        <section aria-labelledby="previous-events-title">
          <div className="mb-6">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-500">The moments we share</p>
            <h3 id="previous-events-title" className="mt-1 text-2xl font-bold">Previous events</h3>
          </div>
          {previousEvents.length ? <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {previousEvents.map(event => <EventCard key={event.id} event={event} status={event.status} />)}
          </div> : <p className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-5 py-6 text-sm text-slate-600">Completed events will be archived here after their scheduled end time.</p>}
        </section>
      </div>}
    </section>

    <section className="bg-jcc-cream py-14 md:py-20">
      <div className="container mx-auto flex flex-col gap-7 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-jcc-orange">We would love to help</p>
          <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight sm:text-4xl">Have a question before you come?</h2>
          <p className="mt-3 text-base leading-relaxed text-jcc-navy/70">
            Contact our team for directions, accessibility information, or details about a gathering.
          </p>
        </div>
        <Link href="/contact" className="inline-flex min-h-14 shrink-0 items-center justify-center gap-3 bg-jcc-navy px-6 py-4 text-sm font-bold text-white transition-colors hover:bg-jcc-orange focus:outline-none focus:ring-2 focus:ring-jcc-orange focus:ring-offset-2">
          Contact our team <ArrowUpRight size={18} />
        </Link>
      </div>
    </section>
  </main>;
}
