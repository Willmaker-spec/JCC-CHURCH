import { useState } from 'react'
import { ArrowRight, Heart, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { submitPublicRecord } from '@/lib/churchEngagement'

const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-jcc-navy focus:ring-4 focus:ring-jcc-navy/10'

export default function NewBelieversPage() {
  const [form, setForm] = useState({ responseType: 'new_convert', fullName: '', email: '', phone: '', location: '', fellowship: '', consent: false })
  const [status, setStatus] = useState({ loading: false, message: '', error: false })

  async function submit(event) {
    event.preventDefault()
    setStatus({ loading: true, message: '', error: false })
    try {
      await submitPublicRecord('connect_responses', {
        response_type: form.responseType,
        full_name: form.fullName.trim(),
        email: form.email.trim().toLowerCase() || null,
        phone: form.phone.trim() || null,
        location: form.location.trim(),
        fellowship: form.fellowship.trim(),
        contact_consent: form.consent,
      })
      setForm({ responseType: 'new_convert', fullName: '', email: '', phone: '', location: '', fellowship: '', consent: false })
      setStatus({ loading: false, message: 'Thank you for reaching out. A JCC follow-up team member will contact you soon.', error: false })
    } catch (error) {
      setStatus({ loading: false, message: error.message, error: true })
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f7f3] text-jcc-navy">
      <section className="bg-jcc-navy px-4 py-20 text-white sm:px-6 md:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <Heart className="mx-auto h-10 w-10 text-jcc-gold" aria-hidden="true" />
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.24em] text-jcc-gold">Your next step</p>
          <h1 className="mt-3 font-heading text-4xl font-bold sm:text-5xl">We would love to walk with you</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
            Whether you are new to JCC, responding to the gospel, or ready to serve, let us know how we can connect with you.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)] md:py-20">
        <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <label className="block text-sm font-semibold text-slate-700">
            How would you like to connect?
            <select className={inputClass} value={form.responseType} onChange={event => setForm(current => ({ ...current, responseType: event.target.value }))}>
              <option value="new_convert">I made a decision to follow Jesus</option>
              <option value="rededication">I want to rededicate my life</option>
              <option value="first_time_visitor">I am a first-time visitor</option>
              <option value="volunteer">I am interested in volunteering</option>
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Full name
            <input className={inputClass} autoComplete="name" maxLength={120} required value={form.fullName} onChange={event => setForm(current => ({ ...current, fullName: event.target.value }))} />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Email
              <input className={inputClass} type="email" autoComplete="email" maxLength={320} required={!form.phone} value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Phone
              <input className={inputClass} type="tel" autoComplete="tel" maxLength={40} required={!form.email} value={form.phone} onChange={event => setForm(current => ({ ...current, phone: event.target.value }))} />
            </label>
          </div>
          <label className="block text-sm font-semibold text-slate-700">
            City or local area <span className="font-normal text-slate-500">(optional)</span>
            <input className={inputClass} autoComplete="address-level2" maxLength={160} value={form.location} onChange={event => setForm(current => ({ ...current, location: event.target.value }))} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Preferred local fellowship or community <span className="font-normal text-slate-500">(optional)</span>
            <input className={inputClass} maxLength={160} value={form.fellowship} onChange={event => setForm(current => ({ ...current, fellowship: event.target.value }))} />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
            <input className="mt-1 h-4 w-4 accent-jcc-navy" type="checkbox" required checked={form.consent} onChange={event => setForm(current => ({ ...current, consent: event.target.checked }))} />
            <span>I agree that JCC may store these details privately and contact me to provide the connection and follow-up I requested.</span>
          </label>
          <button type="submit" disabled={status.loading} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-jcc-navy px-6 py-3 text-sm font-bold text-white transition hover:bg-jcc-gold hover:text-jcc-navy disabled:cursor-wait disabled:opacity-60">
            {status.loading ? 'Sending securely…' : 'Connect with JCC'} <ArrowRight size={17} aria-hidden="true" />
          </button>
          {status.message && <p role={status.error ? 'alert' : 'status'} className={`text-sm ${status.error ? 'text-red-700' : 'text-emerald-800'}`}>{status.message}</p>}
        </form>

        <aside className="h-fit rounded-2xl bg-jcc-cream p-6 sm:p-8">
          <UsersRound className="h-8 w-8 text-jcc-navy" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-bold">A real person will follow up</h2>
          <p className="mt-3 text-sm leading-6 text-slate-700">
            Your response is visible only to authorized JCC follow-up workers. Share an email address or phone number so the team can reach you.
          </p>
          <Link to="/prayer-requests" className="mt-6 inline-flex min-h-11 items-center gap-2 font-bold text-jcc-navy underline decoration-jcc-gold decoration-2 underline-offset-4">
            Request prayer <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </aside>
      </section>
    </main>
  )
}
