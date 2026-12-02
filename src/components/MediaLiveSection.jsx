import { useEffect, useState } from 'react'
import { ArrowUpRight, CalendarDays, CirclePlay, Radio } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchPublishedUpcomingEvents, getLegacyEventStart } from '@/lib/events'
import { supabase } from '@/lib/supabase'

const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@jccchurch'
const configuredVideoId = import.meta.env.VITE_YOUTUBE_LIVE_VIDEO_ID || ''
const liveVideoId = /^[a-zA-Z0-9_-]{11}$/.test(configuredVideoId) ? configuredVideoId : ''

export default function MediaLiveSection() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    let active = true
    fetchPublishedUpcomingEvents()
      .then(items => {
        if (active) setEvents(items.slice(0, 3))
      })
      .catch(loadError => {
        console.error('Unable to load online programme schedule:', loadError)
        if (active) setError('The programme schedule is temporarily unavailable.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  return (
    <section id="live" aria-labelledby="live-title" className="scroll-mt-24 border-y border-white/10 bg-[#101721] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-9 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em] text-jcc-gold">
              <Radio size={15} aria-hidden="true" /> Join JCC online
            </p>
            <h2 id="live-title" className="mt-3 font-anton text-3xl uppercase text-white sm:text-4xl">Watch live</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
              Join a service from wherever you are. When a live broadcast is not active, visit our channel for the latest updates and recordings.
            </p>
          </div>
          <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-lg border border-white/20 px-4 py-3 text-sm font-bold text-white transition-colors hover:border-jcc-gold hover:text-jcc-gold md:self-auto">
            JCC YouTube channel <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.8fr)]">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-xl">
            <div className="aspect-video">
              {liveVideoId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${liveVideoId}?rel=0`}
                  title="Jubilee Christian Centre Church live stream"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
                  <CirclePlay className="h-11 w-11 text-jcc-gold" aria-hidden="true" />
                  <h3 className="mt-4 text-xl font-bold">Join the next broadcast</h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-white/65">
                    The live player will appear here when the current stream video ID is configured.
                  </p>
                  <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-jcc-gold px-5 py-3 text-sm font-bold text-jcc-navy hover:bg-white">
                    Open JCC YouTube <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>

          <aside className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-jcc-gold">Meet us here</p>
                <h3 className="mt-1 text-xl font-bold text-white">Upcoming programmes</h3>
              </div>
              <Link to="/events" className="shrink-0 text-xs font-bold text-white underline decoration-jcc-gold decoration-2 underline-offset-4">All events</Link>
            </div>

            {loading && <p className="mt-5 text-sm text-slate-300">Loading programme schedule…</p>}
            {error && <p role="alert" className="mt-5 text-sm text-red-300">{error}</p>}
            {!loading && events.length === 0 && !error && <p className="mt-5 text-sm leading-6 text-slate-300">No upcoming programmes have been published yet.</p>}

            <div className="mt-5 space-y-3">
              {events.map(item => (
                <Link key={item.slug} to={`/events/${item.slug}`} className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-4 transition hover:border-jcc-gold/60">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-jcc-gold" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block font-bold text-white">{item.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-300">
                      {[item.event_date, item.event_time, item.location].filter(Boolean).join(' · ') || (item.event_start_at || getLegacyEventStart(item) ? new Date(item.event_start_at || getLegacyEventStart(item)).toLocaleString() : 'Details to be announced')}
                    </span>
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="text-sm font-bold text-white">Need prayer or a next step?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/prayer-requests" className="rounded-lg bg-jcc-gold px-3 py-2.5 text-xs font-bold text-jcc-navy hover:bg-white">Request prayer</Link>
                <Link to="/new-believers" className="rounded-lg border border-white/20 px-3 py-2.5 text-xs font-bold text-white hover:border-jcc-gold">Connect with JCC</Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
