import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Download, QrCode } from 'lucide-react'

export default function EventQrCode({ eventSlug, eventTitle }) {
  const [image, setImage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const eventUrl = new URL(`/events/${eventSlug}`, window.location.origin).toString()
    QRCode.toDataURL(eventUrl, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320,
      color: { dark: '#1a365d', light: '#ffffff' },
    })
      .then(dataUrl => {
        if (active) setImage(dataUrl)
      })
      .catch(generateError => {
        console.error('Unable to generate event QR code:', generateError)
        if (active) setError('The event QR code could not be generated.')
      })
    return () => { active = false }
  }, [eventSlug])

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center" aria-labelledby="event-qr-title">
      <div className="flex items-center justify-center gap-2 text-jcc-navy">
        <QrCode size={18} aria-hidden="true" />
        <h3 id="event-qr-title" className="text-sm font-bold">Share this event</h3>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-600">Scan to open the event details and registration form.</p>
      {image && <img src={image} alt={`QR code for ${eventTitle}`} className="mx-auto mt-4 h-40 w-40 rounded-lg border border-slate-200 bg-white p-2" />}
      {!image && !error && <p role="status" className="mt-4 text-xs text-slate-500">Creating QR code…</p>}
      {error && <p role="alert" className="mt-4 text-xs text-red-700">{error}</p>}
      {image && (
        <a
          href={image}
          download={`jcc-${eventSlug}-qr.png`}
          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-jcc-navy transition hover:border-jcc-gold"
        >
          <Download size={15} aria-hidden="true" /> Download QR code
        </a>
      )}
    </section>
  )
}
