import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowUpRight, MessageSquareQuote } from 'lucide-react'
import { fetchApprovedTestimonies, submitPublicRecord } from '@/lib/churchEngagement'

const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-jcc-navy focus:ring-4 focus:ring-jcc-navy/10'
const categoryLabels = {
  salvation: 'Salvation',
  healing: 'Healing',
  provision: 'Provision',
  restoration: 'Restoration',
  other: 'Other',
}

function safeVideoUrl(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ['youtube.com', 'www.youtube.com', 'youtu.be', 'vimeo.com', 'www.vimeo.com'].includes(url.hostname)
      ? url.toString()
      : null
  } catch {
    return null
  }
}

export default function TestimoniesPage() {
  const location = useLocation()
  const [testimonies, setTestimonies] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState({ fullName: location.state?.fullName || '', category: 'other', testimony: location.state?.testimony || '', videoUrl: '', privacyConsent: false, consentToPublish: false, publishName: false })
  const [status, setStatus] = useState({ loading: false, message: '', error: false })

  useEffect(() => {
    let active = true
    fetchApprovedTestimonies()
      .then(items => {
        if (active) setTestimonies(items)
      })
      .catch(error => {
        if (active) setLoadError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function submit(event) {
    event.preventDefault()
    const videoUrl = form.videoUrl.trim() ? safeVideoUrl(form.videoUrl.trim()) : null
    if (form.videoUrl.trim() && !videoUrl) {
      setStatus({ loading: false, message: 'Enter a valid HTTPS YouTube or Vimeo link.', error: true })
      return
    }
    setStatus({ loading: true, message: '', error: false })
    try {
      await submitPublicRecord('testimony_submissions', {
        full_name: form.fullName.trim() || null,
        category: form.category,
        testimony: form.testimony.trim(),
        video_url: videoUrl,
        privacy_consent: form.privacyConsent,
        consent_to_publish: form.consentToPublish,
        publish_name: form.publishName && Boolean(form.fullName.trim()),
      })
      setForm({ fullName: '', category: 'other', testimony: '', videoUrl: '', privacyConsent: false, consentToPublish: false, publishName: false })
      setStatus({ loading: false, message: 'Thank you for sharing. Your testimony is private until our team reviews it.', error: false })
    } catch (error) {
      setStatus({ loading: false, message: error.message, error: true })
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f7f3] text-jcc-navy">
      <section className="bg-jcc-navy px-4 py-20 text-white sm:px-6 md:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <MessageSquareQuote className="mx-auto h-10 w-10 text-jcc-gold" aria-hidden="true" />
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.24em] text-jcc-gold">Stories of hope</p>
          <h1 className="mt-3 font-heading text-4xl font-bold sm:text-5xl">Share what God has done</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
            Testimonies are reviewed before publication. We will only publish your story with your permission.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.85fr)] lg:py-20">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-jcc-orange">JCC testimony archive</p>
          <h2 className="mt-2 text-3xl font-bold">Stories from our community</h2>
          {loading && <p className="mt-6 text-sm text-slate-600">Loading approved testimonies…</p>}
          {loadError && <p role="alert" className="mt-6 text-sm text-red-700">{loadError}</p>}
          {!loading && !loadError && testimonies.length === 0 && (
            <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm leading-6 text-slate-600">
              Approved testimonies will appear here. Submissions are not published automatically.
            </p>
          )}
          <div className="mt-6 space-y-4">
            {testimonies.map(item => (
              <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-widest text-jcc-orange">{categoryLabels[item.category] || 'Testimony'}</p>
                <blockquote className="mt-3 whitespace-pre-line text-base leading-7 text-slate-700">{item.testimony}</blockquote>
                <p className="mt-4 text-sm font-semibold text-jcc-navy">{item.public_name || 'A JCC community member'}</p>
                {item.video_url && (
                  <a href={item.video_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-jcc-navy underline decoration-jcc-gold decoration-2 underline-offset-4">
                    Watch video testimony <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>

        <form onSubmit={submit} className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold">Submit your testimony</h2>
          <label className="block text-sm font-semibold text-slate-700">
            Category
            <select className={inputClass} value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))}>
              {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Your story
            <textarea className={`${inputClass} min-h-40 resize-y`} minLength={20} maxLength={5000} required value={form.testimony} onChange={event => setForm(current => ({ ...current, testimony: event.target.value }))} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Name <span className="font-normal text-slate-500">(optional)</span>
            <input className={inputClass} autoComplete="name" maxLength={120} value={form.fullName} onChange={event => setForm(current => ({ ...current, fullName: event.target.value }))} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Video link <span className="font-normal text-slate-500">(optional; YouTube or Vimeo)</span>
            <input className={inputClass} type="url" inputMode="url" maxLength={500} placeholder="https://" value={form.videoUrl} onChange={event => setForm(current => ({ ...current, videoUrl: event.target.value }))} />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
            <input className="mt-1 h-4 w-4 accent-jcc-navy" type="checkbox" required checked={form.privacyConsent} onChange={event => setForm(current => ({ ...current, privacyConsent: event.target.checked }))} />
            <span>I agree that JCC may store this submission privately so the team can review it.</span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
            <input className="mt-1 h-4 w-4 accent-jcc-navy" type="checkbox" checked={form.consentToPublish} onChange={event => setForm(current => ({ ...current, consentToPublish: event.target.checked, publishName: event.target.checked ? current.publishName : false }))} />
            <span>I give JCC permission to publish this testimony if it is approved. If unchecked, it will remain private.</span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-600">
            <input className="mt-1 h-4 w-4 accent-jcc-navy" type="checkbox" disabled={!form.fullName.trim() || !form.consentToPublish} checked={form.publishName} onChange={event => setForm(current => ({ ...current, publishName: event.target.checked }))} />
            <span>Publish my name with my testimony. If unchecked, the published story will be anonymous.</span>
          </label>
          <button type="submit" disabled={status.loading} className="min-h-12 rounded-xl bg-jcc-navy px-6 py-3 text-sm font-bold text-white transition hover:bg-jcc-gold hover:text-jcc-navy disabled:cursor-wait disabled:opacity-60">
            {status.loading ? 'Submitting…' : 'Submit for review'}
          </button>
          {status.message && <p role={status.error ? 'alert' : 'status'} className={`text-sm ${status.error ? 'text-red-700' : 'text-emerald-800'}`}>{status.message}</p>}
        </form>
      </section>
    </main>
  )
}
