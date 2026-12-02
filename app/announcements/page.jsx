import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchPublicAnnouncements } from '@/lib/churchEngagement'

function formattedDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchPublicAnnouncements()
      .then(items => {
        if (active) setAnnouncements(items)
      })
      .catch(loadError => {
        if (active) setError(loadError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  return (
    <main className="min-h-screen bg-[#f8f7f3] text-jcc-navy">
      <section className="bg-jcc-navy px-4 py-20 text-white sm:px-6 md:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <Bell className="mx-auto h-10 w-10 text-jcc-gold" aria-hidden="true" />
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.24em] text-jcc-gold">Stay informed</p>
          <h1 className="mt-3 font-heading text-4xl font-bold sm:text-5xl">Church announcements</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
            Important updates and programme information from Jubilee Christian Centre.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 md:py-20">
        {loading && <p role="status" className="text-center text-sm text-slate-600">Loading announcements…</p>}
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {!loading && !error && announcements.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <h2 className="text-xl font-bold">No current announcements</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Please check our events page for upcoming gatherings.</p>
            <Link to="/events" className="mt-5 inline-flex items-center gap-2 font-bold text-jcc-navy underline decoration-jcc-gold decoration-2 underline-offset-4">
              Explore events <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
        <div className="space-y-4">
          {announcements.map(item => (
            <article key={item.id} className={`rounded-2xl border bg-white p-6 shadow-sm sm:p-8 ${item.is_urgent ? 'border-jcc-orange/50' : 'border-slate-200'}`}>
              {item.is_urgent && (
                <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-orange-800">
                  <AlertCircle size={14} aria-hidden="true" /> Important update
                </p>
              )}
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{formattedDate(item.publish_at)}</p>
              <h2 className="mt-2 text-2xl font-bold">{item.title}</h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700 sm:text-base">{item.body}</p>
              {item.event_slug && (
                <Link to={`/events/${item.event_slug}`} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-jcc-navy underline decoration-jcc-gold decoration-2 underline-offset-4">
                  Event details <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
