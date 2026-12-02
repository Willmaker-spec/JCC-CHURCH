import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Image from 'next/image'
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react'
import { registerEvent } from '@/lib/registerEvent'
import { supabase } from '@/lib/supabase'
import EventQrCode from '@/components/engagement/EventQrCode'
import { formatEventRange, getEventStatus, getEventStatusLabel } from '@/lib/events'

export default function DynamicEventPage() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', privacyConsent: false })
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(0)

  useEffect(() => {
    let active = true

    async function loadEvent() {
      if (!supabase) {
        setMessage('Event details are temporarily unavailable.')
        setLoading(false)
        return
      }

      const baseFields = 'slug, title, tagline, description, event_date, event_time, location, guest_ministers, event_type, image, registration_open'
      let result = await supabase
        .from('events')
        .select(`${baseFields}, event_start_at, event_end_at`)
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle()

      if (result.error && /event_(start|end)_at/i.test(result.error.message)) {
        console.warn('Event lifecycle migration is not applied; loading legacy event dates until it is run.')
        result = await supabase
          .from('events')
          .select(`${baseFields}, event_start_at`)
          .eq('slug', slug)
          .eq('is_published', true)
          .maybeSingle()
      }

      if (result.error && /event_start_at/i.test(result.error.message)) {
        result = await supabase
          .from('events')
          .select(baseFields)
          .eq('slug', slug)
          .eq('is_published', true)
          .maybeSingle()
      }

      const { data, error } = result
      if (!active) return
      if (error) {
        console.error('Unable to load event:', error)
        setMessage('Unable to load this event right now. Please try again later.')
      } else if (!data) {
        setMessage('This event could not be found.')
      } else {
        setEvent(data)
        document.title = `${data.title} | Jubilee Christian Centre Church`
      }
      setLoading(false)
    }

    loadEvent()
    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    let intervalId
    const timeoutId = window.setTimeout(() => {
      setNow(Date.now())
      intervalId = window.setInterval(() => setNow(Date.now()), 15000)
    }, 0)
    return () => {
      window.clearTimeout(timeoutId)
      window.clearInterval(intervalId)
    }
  }, [])

  async function submitRegistration(e) {
    e.preventDefault()
    if (!event || !registrationAvailable) return

    setSubmitting(true)
    setMessage('')
    try {
      await registerEvent(event.slug, form)
      setMessage('Thank you! Your registration has been received.')
      setForm({ fullName: '', email: '', phone: '', privacyConsent: false })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save your registration right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <p className="px-6 py-24 text-center text-jcc-navy">Loading event…</p>
  }

  if (!event) {
    return (
      <main className="min-h-[60vh] px-6 py-24 text-center text-jcc-navy">
        <p role="status" className="mb-8">{message}</p>
        <Link to="/events" className="inline-flex items-center gap-2 font-bold uppercase tracking-widest hover:text-jcc-gold">
          <ArrowLeft size={18} /> All events
        </Link>
      </main>
    )
  }

  const inputClass = 'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 focus:border-jcc-navy focus:outline-none focus:ring-2 focus:ring-jcc-navy/10'
  const eventStatus = getEventStatus(event, now)
  const registrationAvailable = Boolean(
    event?.registration_open
    && eventStatus !== 'past'
    && (event.event_end_at || event.event_end_at === undefined)
  )

  return (
    <main className="min-h-screen bg-[#fafafa] text-jcc-navy">
      <section className="relative flex min-h-[45vh] items-end overflow-hidden bg-jcc-navy px-6 py-16 text-white md:min-h-[60vh] md:px-12">
        <Image src={event.image || '/images/event-hero.jpg'} alt="" fill priority unoptimized className="object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-t from-jcc-navy via-jcc-navy/40 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <Link to="/events" className="mb-10 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-white/80 hover:text-jcc-gold">
            <ArrowLeft size={18} /> All events
          </Link>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-jcc-gold">{event.event_type}</p>
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] ${
              eventStatus === 'live' ? 'bg-red-600 text-white' :
              eventStatus === 'past' ? 'bg-white/15 text-white/80' :
              eventStatus === 'started' ? 'bg-amber-100 text-amber-950' : 'bg-white text-jcc-navy'
            }`}>
              {eventStatus === 'live' && <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-white" />}
              {getEventStatusLabel(eventStatus)}
            </span>
          </div>
          <h1 className="max-w-4xl font-anton text-5xl uppercase leading-[0.95] tracking-tight md:text-8xl">{event.title}</h1>
          {event.tagline && <p className="mt-5 max-w-2xl text-lg font-medium text-white/80 md:text-2xl">{event.tagline}</p>}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-5 md:px-12 md:py-24">
        <div className="space-y-8 md:col-span-3">
          <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm font-semibold text-jcc-navy/70">
            <span className="inline-flex items-center gap-2"><CalendarDays size={18} className="text-jcc-orange" /> {formatEventRange(event)}</span>
            {event.location && <span className="inline-flex items-center gap-2"><MapPin size={18} /> {event.location}</span>}
          </div>
          {eventStatus === 'past' && <p className="rounded-xl border border-slate-200 bg-slate-100 px-5 py-4 text-sm font-semibold text-slate-700">
            This event has finished. Thank you to everyone who joined us.
          </p>}
          {eventStatus === 'started' && <p className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-950">
            This event has started. Its scheduled end time has not been added yet.
          </p>}
          {event.description && <p className="whitespace-pre-line text-lg leading-relaxed text-gray-700">{event.description}</p>}
          {event.guest_ministers && (
            <section aria-labelledby="guest-ministers-title" className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 id="guest-ministers-title" className="text-sm font-bold uppercase tracking-widest text-jcc-navy">Guest ministers & speakers</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">{event.guest_ministers}</p>
            </section>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:col-span-2 md:p-8">
          <h2 className="font-anton text-3xl uppercase">{registrationAvailable ? 'Register for this event' : 'Registration closed'}</h2>
          {registrationAvailable ? (
            <form onSubmit={submitRegistration} className="mt-6 space-y-4">
              <label className="block text-sm font-semibold text-gray-700">
                Full name
                <input className={`${inputClass} mt-2`} autoComplete="name" value={form.fullName} onChange={e => setForm(current => ({ ...current, fullName: e.target.value }))} required maxLength={200} />
              </label>
              <label className="block text-sm font-semibold text-gray-700">
                Email
                <input className={`${inputClass} mt-2`} type="email" autoComplete="email" value={form.email} onChange={e => setForm(current => ({ ...current, email: e.target.value }))} required maxLength={320} />
              </label>
              <label className="block text-sm font-semibold text-gray-700">
                Phone
                <input className={`${inputClass} mt-2`} type="tel" autoComplete="tel" value={form.phone} onChange={e => setForm(current => ({ ...current, phone: e.target.value }))} required maxLength={40} />
              </label>
              <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
                <input className="mt-1 h-4 w-4 accent-jcc-navy" type="checkbox" required checked={form.privacyConsent} onChange={e => setForm(current => ({ ...current, privacyConsent: e.target.checked }))} />
                <span>I agree that JCC may store my registration details privately and contact me about this event.</span>
              </label>
              <button type="submit" disabled={submitting} className="w-full rounded-xl bg-jcc-navy px-6 py-4 text-sm font-bold uppercase tracking-widest text-white transition-colors hover:bg-jcc-gold hover:text-jcc-navy disabled:opacity-60">
                {submitting ? 'Submitting…' : 'Submit registration'}
              </button>
              {message && <p role="status" className="text-sm font-medium text-gray-700">{message}</p>}
            </form>
          ) : (
            <p className="mt-4 text-gray-600">
              {eventStatus === 'past'
                ? 'This event has finished. Registration is no longer available.'
                : !event.event_end_at
                  ? 'Registration is unavailable until an event end date and time have been added.'
                  : 'Registration for this event is currently closed.'}
            </p>
          )}
          <EventQrCode eventSlug={event.slug} eventTitle={event.title} />
        </div>
      </section>
    </main>
  )
}
