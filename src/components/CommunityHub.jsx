import { useEffect, useState } from 'react'
import { ArrowUpRight, Bell, HeartHandshake, MessageSquareQuote, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchPublicAnnouncements } from '@/lib/churchEngagement'

const nextSteps = [
  {
    title: 'Request prayer',
    description: 'Share a request privately with our prayer team.',
    href: '/prayer-requests',
    icon: HeartHandshake,
  },
  {
    title: 'Connect with JCC',
    description: 'Tell us about your visit or your response to the gospel.',
    href: '/new-believers',
    icon: UsersRound,
  },
  {
    title: 'Share your testimony',
    description: 'Submit your story for review and possible publication.',
    href: '/testimonies',
    icon: MessageSquareQuote,
  },
  {
    title: 'Watch & listen',
    description: 'Join a live service or explore the message library.',
    href: '/media',
    icon: Bell,
  },
]

export default function CommunityHub() {
  const [announcement, setAnnouncement] = useState(null)

  useEffect(() => {
    let active = true
    fetchPublicAnnouncements()
      .then(items => {
        if (active) setAnnouncement(items.find(item => item.is_urgent) || items[0] || null)
      })
      .catch(error => console.error('Unable to load the homepage announcement:', error))
    return () => { active = false }
  }, [])

  return (
    <section className="bg-white px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-5 border-b border-slate-200 pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-jcc-orange">Stay connected</p>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-jcc-navy sm:text-4xl">Your next step starts here</h2>
          </div>
          <p className="max-w-lg text-sm leading-6 text-slate-600 sm:text-base">Find support, stay informed, and take part in the life of Jubilee Christian Centre.</p>
        </div>

        {announcement && (
          <Link to="/announcements" className={`mt-8 flex items-start gap-4 rounded-xl border p-5 transition hover:shadow-sm ${announcement.is_urgent ? 'border-jcc-orange/40 bg-orange-50' : 'border-jcc-navy/10 bg-[#f8f7f3]'}`}>
            <Bell className="mt-1 h-5 w-5 shrink-0 text-jcc-orange" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-jcc-orange">{announcement.is_urgent ? 'Important update' : 'Latest announcement'}</span>
              <span className="mt-1 block font-bold text-jcc-navy">{announcement.title}</span>
              <span className="mt-1 block line-clamp-2 text-sm leading-6 text-slate-600">{announcement.body}</span>
            </span>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-jcc-navy" aria-hidden="true" />
          </Link>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {nextSteps.map(item => (
            <Link key={item.href} to={item.href} className="group rounded-2xl border border-slate-200 bg-[#f8f7f3] p-6 transition hover:-translate-y-1 hover:border-jcc-gold hover:bg-white hover:shadow-lg">
              <item.icon className="h-7 w-7 text-jcc-orange" aria-hidden="true" />
              <h3 className="mt-5 text-lg font-bold text-jcc-navy">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-jcc-navy">
                Explore <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
