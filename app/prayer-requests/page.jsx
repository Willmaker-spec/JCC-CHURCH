import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { HeartHandshake, ShieldCheck } from 'lucide-react'
import { submitPublicRecord } from '@/lib/churchEngagement'

const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-jcc-navy focus:ring-4 focus:ring-jcc-navy/10'

export default function PrayerRequestsPage() {
  const location = useLocation()
  const [form, setForm] = useState({
    fullName: location.state?.fullName || '',
    email: '',
    phone: '',
    request: location.state?.request || '',
    privacyConsent: false,
    contactConsent: false,
  })
  const [status, setStatus] = useState({ loading: false, message: '', error: false })

  async function submit(event) {
    event.preventDefault()
    if (form.contactConsent && !form.email.trim() && !form.phone.trim()) {
      setStatus({ loading: false, message: 'Add an email address or phone number if you would like us to contact you.', error: true })
      return
    }
    setStatus({ loading: true, message: '', error: false })
    try {
      await submitPublicRecord('prayer_requests', {
        full_name: form.fullName.trim() || null,
        email: form.email.trim().toLowerCase() || null,
        phone: form.phone.trim() || null,
        request: form.request.trim(),
        privacy_consent: form.privacyConsent,
        consent_to_contact: form.contactConsent,
      })
      setForm({ fullName: '', email: '', phone: '', request: '', privacyConsent: false, contactConsent: false })
      setStatus({ loading: false, message: 'Your request has been received privately. Our prayer team will stand with you.', error: false })
    } catch (error) {
      setStatus({ loading: false, message: error.message, error: true })
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f7f3] text-jcc-navy">
      <section className="bg-jcc-navy px-4 py-20 text-white sm:px-6 md:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <HeartHandshake className="mx-auto h-10 w-10 text-jcc-gold" aria-hidden="true" />
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.24em] text-jcc-gold">Prayer and care</p>
          <h1 className="mt-3 font-heading text-4xl font-bold sm:text-5xl">How can we pray with you?</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
            Share only what you are comfortable sharing. Your request is private and is not published on this website.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)] md:py-20">
        <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <h2 className="text-xl font-bold">Send a private prayer request</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Name <span className="font-normal text-slate-500">(optional)</span>
              <input className={inputClass} autoComplete="name" maxLength={120} value={form.fullName} onChange={event => setForm(current => ({ ...current, fullName: event.target.value }))} />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Phone <span className="font-normal text-slate-500">(optional)</span>
              <input className={inputClass} type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={event => setForm(current => ({ ...current, phone: event.target.value }))} />
            </label>
          </div>
          <label className="block text-sm font-semibold text-slate-700">
            Email <span className="font-normal text-slate-500">(optional)</span>
            <input className={inputClass} type="email" autoComplete="email" maxLength={320} value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Your prayer request
            <textarea className={`${inputClass} min-h-36 resize-y`} maxLength={3000} required value={form.request} onChange={event => setForm(current => ({ ...current, request: event.target.value }))} />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
            <input className="mt-1 h-4 w-4 accent-jcc-navy" type="checkbox" required checked={form.privacyConsent} onChange={event => setForm(current => ({ ...current, privacyConsent: event.target.checked }))} />
            <span>I understand my request will be stored privately and shared only with authorized JCC prayer team members.</span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
            <input className="mt-1 h-4 w-4 accent-jcc-navy" type="checkbox" checked={form.contactConsent} onChange={event => setForm(current => ({ ...current, contactConsent: event.target.checked }))} />
            <span>JCC may contact me about this request using the contact details I provided.</span>
          </label>
          <button type="submit" disabled={status.loading} className="min-h-12 rounded-xl bg-jcc-navy px-6 py-3 text-sm font-bold text-white transition hover:bg-jcc-gold hover:text-jcc-navy disabled:cursor-wait disabled:opacity-60">
            {status.loading ? 'Sending securely…' : 'Submit prayer request'}
          </button>
          {status.message && <p role={status.error ? 'alert' : 'status'} className={`text-sm ${status.error ? 'text-red-700' : 'text-emerald-800'}`}>{status.message}</p>}
        </form>

        <aside className="h-fit rounded-2xl bg-jcc-cream p-6 sm:p-8">
          <ShieldCheck className="h-8 w-8 text-jcc-navy" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-bold">Your privacy matters</h2>
          <p className="mt-3 text-sm leading-6 text-slate-700">
            Prayer requests are not displayed publicly. Access is limited to authorized church administrators and prayer team members. Please do not include passwords, financial account details, or information you do not want us to receive.
          </p>
        </aside>
      </section>
    </main>
  )
}
