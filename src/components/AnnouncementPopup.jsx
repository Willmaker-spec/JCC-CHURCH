import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, CalendarDays, ExternalLink, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchPublicAnnouncements } from '@/lib/churchEngagement'

const DISMISSED_ANNOUNCEMENT_KEY = 'jcc-dismissed-announcement-id'

function formattedDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function AnnouncementPopup() {
  const [announcement, setAnnouncement] = useState(null)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    let active = true
    let openTimer

    fetchPublicAnnouncements()
      .then(items => {
        if (!active || !items.length) return

        const latest = items[0]
        const dismissedId = window.sessionStorage.getItem(DISMISSED_ANNOUNCEMENT_KEY)
        if (dismissedId === String(latest.id)) return

        openTimer = window.setTimeout(() => {
          if (active) setAnnouncement(latest)
        }, 650)
      })
      .catch(error => console.error('Unable to load the announcement popup:', error))

    return () => {
      active = false
      window.clearTimeout(openTimer)
    }
  }, [])

  const dismiss = useCallback(() => {
    setAnnouncement(current => {
      if (current) {
        window.sessionStorage.setItem(DISMISSED_ANNOUNCEMENT_KEY, String(current.id))
      }
      return null
    })
  }, [])

  useEffect(() => {
    if (!announcement) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = event => {
      if (event.key === 'Escape') dismiss()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [announcement, dismiss])

  if (!announcement) return null

  const eventLink = announcement.event_slug ? `/events/${announcement.event_slug}` : '/announcements'

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget) dismiss()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-popup-title"
        aria-describedby="announcement-popup-body"
        className="relative max-h-[calc(100vh-1.5rem)] w-full max-w-xl overflow-y-auto rounded-[24px] border border-white/20 bg-white shadow-[0_30px_100px_rgba(15,23,42,0.45)] sm:max-h-[calc(100vh-3rem)]"
      >
        <div className="relative overflow-hidden rounded-t-[23px] bg-jcc-navy px-5 pb-6 pt-5 text-white sm:px-8 sm:pb-8 sm:pt-7">
          <div className="absolute -right-12 -top-16 h-40 w-40 rounded-full border border-jcc-gold/25" aria-hidden="true" />
          <div className="absolute -right-5 -top-9 h-24 w-24 rounded-full border border-jcc-gold/15" aria-hidden="true" />

          <button
            ref={closeButtonRef}
            type="button"
            onClick={dismiss}
            className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white hover:text-jcc-navy focus:outline-none focus:ring-2 focus:ring-jcc-gold"
            aria-label="Close announcement"
          >
            <X size={19} aria-hidden="true" />
          </button>

          <div className="relative pr-12">
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-jcc-gold">
              <Bell size={14} aria-hidden="true" />
              {announcement.is_urgent ? 'Important update' : 'Latest announcement'}
            </p>
            <h2 id="announcement-popup-title" className="mt-3 font-heading text-2xl font-bold leading-tight sm:text-3xl">
              {announcement.title}
            </h2>
          </div>
        </div>

        <div className="px-5 py-6 sm:px-8 sm:py-8">
          {announcement.publish_at && (
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <CalendarDays size={15} className="text-jcc-orange" aria-hidden="true" />
              {formattedDate(announcement.publish_at)}
            </p>
          )}
          <p id="announcement-popup-body" className="mt-4 max-h-48 overflow-y-auto whitespace-pre-line text-sm leading-7 text-slate-700 sm:text-base">
            {announcement.body}
          </p>

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={dismiss}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-jcc-navy/30"
            >
              Maybe later
            </button>
            <Link
              to={eventLink}
              onClick={dismiss}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-jcc-navy px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-jcc-navy-light focus:outline-none focus:ring-2 focus:ring-jcc-gold"
            >
              {announcement.event_slug ? 'View event' : 'View announcement'}
              <ExternalLink size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
