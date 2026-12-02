import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bell, HeartHandshake, MessageSquareQuote, UsersRound } from 'lucide-react'
import { supabase } from '@/lib/supabase'

const cardClass = 'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'
const fieldClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-jcc-navy focus:ring-2 focus:ring-jcc-navy/10'
const statusLabels = {
  new: 'New',
  praying: 'In prayer',
  closed: 'Closed',
  assigned: 'Assigned',
  contacted: 'Contacted',
  connected: 'Connected',
  approved: 'Approved',
  rejected: 'Not approved',
  pending: 'Awaiting review',
}
const roleLabels = {
  admin: 'Administrator',
  follow_up: 'Follow-up worker',
  prayer: 'Prayer team',
  media: 'Media and communications',
}
const assignableRoles = Object.entries(roleLabels).filter(([role]) => role !== 'admin')

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString()
}

function RecordHeader({ eyebrow, title, description, count }) {
  return (
    <div className="border-b border-slate-100 bg-slate-50 p-5 sm:p-6">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-jcc-gold-dark">{eyebrow}</p>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-jcc-navy">{title}</h2>
        <span className="text-xs font-semibold text-slate-500">{count} records loaded</span>
      </div>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
    </div>
  )
}

function AssignmentSelect({ value, workers, allowedRole, onChange, disabled }) {
  return (
    <select aria-label="Assign to worker" className={fieldClass} value={value || ''} disabled={disabled} onChange={event => onChange(event.target.value || null)}>
      <option value="">Unassigned</option>
      {workers.filter(worker => worker.is_active && worker.role === allowedRole).map(worker => (
        <option key={worker.user_id} value={worker.user_id}>{worker.full_name} · {roleLabels[worker.role]}</option>
      ))}
    </select>
  )
}

export default function EngagementDashboard({ role }) {
  const [prayerRequests, setPrayerRequests] = useState([])
  const [responses, setResponses] = useState([])
  const [testimonies, setTestimonies] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [workers, setWorkers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadVersion, setReloadVersion] = useState(0)
  const [announcementForm, setAnnouncementForm] = useState({ title: '', body: '', eventSlug: '', urgent: false, expiresAt: '' })
  const [workerForm, setWorkerForm] = useState({ userId: '', fullName: '', role: 'follow_up' })
  const [saving, setSaving] = useState(false)

  const permissions = useMemo(() => ({
    prayer: role === 'admin',
    followUp: role === 'admin',
    media: role === 'admin',
    announcements: role === 'admin' || role === 'media',
    admin: role === 'admin',
  }), [role])

  const refresh = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      setError('Supabase is not configured.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const queries = []
      if (permissions.prayer) {
        queries.push(supabase.from('prayer_requests').select('id, full_name, email, phone, request, status, assigned_to, private_notes, created_at').order('created_at', { ascending: false }).limit(100).then(result => ['prayer', result]))
      }
      if (permissions.followUp) {
        queries.push(supabase.from('connect_responses').select('id, response_type, full_name, email, phone, location, fellowship, status, assigned_to, follow_up_notes, created_at').order('created_at', { ascending: false }).limit(100).then(result => ['responses', result]))
      }
      if (permissions.media) {
        queries.push(supabase.from('testimony_submissions').select('id, full_name, category, testimony, video_url, consent_to_publish, publish_name, status, created_at').order('created_at', { ascending: false }).limit(100).then(result => ['testimonies', result]))
      }
      if (permissions.announcements) {
        queries.push(supabase.from('church_announcements').select('id, title, body, event_slug, is_urgent, is_published, publish_at, expires_at').order('created_at', { ascending: false }).limit(100).then(result => ['announcements', result]))
      }
      if (permissions.admin) {
        queries.push(supabase.from('church_workers').select('user_id, full_name, role, is_active, created_at').order('full_name').limit(200).then(result => ['workers', result]))
      }

      const results = await Promise.all(queries)
      for (const [key, result] of results) {
        if (result.error) throw new Error(result.error.message)
        if (key === 'prayer') setPrayerRequests(result.data || [])
        if (key === 'responses') setResponses(result.data || [])
        if (key === 'testimonies') setTestimonies(result.data || [])
        if (key === 'announcements') setAnnouncements(result.data || [])
        if (key === 'workers') setWorkers(result.data || [])
      }
    } catch (loadError) {
      console.error('Unable to load church engagement records:', loadError)
      setError(`Could not load workspace records: ${loadError instanceof Error ? loadError.message : 'Please try again.'}`)
    } finally {
      setLoading(false)
    }
  }, [permissions])

  useEffect(() => {
    const timerId = window.setTimeout(() => refresh(), 0)
    return () => window.clearTimeout(timerId)
  }, [refresh, reloadVersion])

  async function saveRecord(table, id, updates, message) {
    setSaving(true)
    setNotice('')
    try {
      let payload = updates
      if (table === 'testimony_submissions') {
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError) throw new Error(userError.message)
        payload = { ...updates, reviewed_by: user?.id || null }
      }
      const { data: savedRecord, error: saveError } = await supabase.from(table).update(payload).eq('id', id).select('id').maybeSingle()
      if (saveError) throw new Error(saveError.message)
      if (!savedRecord) throw new Error('This record changed or your access to it was removed. Refresh and try again.')
      setNotice(message)
      setReloadVersion(version => version + 1)
    } catch (saveError) {
      console.error(`Unable to update ${table}:`, saveError)
      setError(`Could not save this update: ${saveError instanceof Error ? saveError.message : 'Please try again.'}`)
    } finally {
      setSaving(false)
    }
  }

  async function publishAnnouncement(event) {
    event.preventDefault()
    setSaving(true)
    setNotice('')
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError) throw new Error(userError.message)
      const { error: insertError } = await supabase.from('church_announcements').insert({
        title: announcementForm.title.trim(),
        body: announcementForm.body.trim(),
        event_slug: announcementForm.eventSlug.trim() || null,
        is_urgent: announcementForm.urgent,
        is_published: true,
        publish_at: new Date().toISOString(),
        expires_at: announcementForm.expiresAt ? new Date(announcementForm.expiresAt).toISOString() : null,
        created_by: user?.id || null,
      })
      if (insertError) throw new Error(insertError.message)
      setAnnouncementForm({ title: '', body: '', eventSlug: '', urgent: false, expiresAt: '' })
      setNotice('Announcement published.')
      setReloadVersion(version => version + 1)
    } catch (saveError) {
      console.error('Unable to publish announcement:', saveError)
      setError(`Could not publish the announcement: ${saveError instanceof Error ? saveError.message : 'Please try again.'}`)
    } finally {
      setSaving(false)
    }
  }

  async function deleteAnnouncement(id) {
    if (!window.confirm('Delete this announcement?')) return
    setSaving(true)
    setNotice('')
    try {
      const { data: deletedRecord, error: deleteError } = await supabase.from('church_announcements').delete().eq('id', id).select('id').maybeSingle()
      if (deleteError) throw new Error(deleteError.message)
      if (!deletedRecord) throw new Error('This announcement could not be found or your access was removed.')
      setNotice('Announcement deleted.')
      setReloadVersion(version => version + 1)
    } catch (deleteError) {
      console.error('Unable to delete announcement:', deleteError)
      setError(`Could not delete the announcement: ${deleteError instanceof Error ? deleteError.message : 'Please try again.'}`)
    } finally {
      setSaving(false)
    }
  }

  async function addWorker(event) {
    event.preventDefault()
    setSaving(true)
    setNotice('')
    try {
      const { error: insertError } = await supabase.from('church_workers').insert({
        user_id: workerForm.userId.trim(),
        full_name: workerForm.fullName.trim(),
        role: workerForm.role,
      })
      if (insertError) throw new Error(insertError.message)
      setWorkerForm({ userId: '', fullName: '', role: 'follow_up' })
      setNotice('Staff access added. The worker can now sign in with their existing Supabase account.')
      setReloadVersion(version => version + 1)
    } catch (saveError) {
      console.error('Unable to add church worker:', saveError)
      setError(`Could not add staff access: ${saveError instanceof Error ? saveError.message : 'Check the account ID and try again.'}`)
    } finally {
      setSaving(false)
    }
  }

  async function toggleWorker(worker) {
    const confirmed = window.confirm(`${worker.is_active ? 'Deactivate' : 'Reactivate'} ${worker.full_name}'s workspace access?`)
    if (!confirmed) return
    setSaving(true)
    setNotice('')
    try {
      const { data: updatedWorker, error: updateError } = await supabase.from('church_workers').update({ is_active: !worker.is_active }).eq('user_id', worker.user_id).select('user_id').maybeSingle()
      if (updateError) throw new Error(updateError.message)
      if (!updatedWorker) throw new Error('This staff record could not be found or your access was removed.')
      setNotice(`Access ${worker.is_active ? 'deactivated' : 'reactivated'}.`)
      setReloadVersion(version => version + 1)
    } catch (updateError) {
      console.error('Unable to update church worker access:', updateError)
      setError(`Could not update staff access: ${updateError instanceof Error ? updateError.message : 'Please try again.'}`)
    } finally {
      setSaving(false)
    }
  }

  const summaryCards = permissions.admin ? [
    { label: 'Open prayer requests · latest 100', value: prayerRequests.filter(item => item.status !== 'closed').length, icon: HeartHandshake },
    { label: 'Open connections · latest 100', value: responses.filter(item => item.status !== 'closed' && item.status !== 'connected').length, icon: UsersRound },
    { label: 'Awaiting testimony review', value: testimonies.filter(item => item.status === 'pending').length, icon: MessageSquareQuote },
    { label: 'Published announcements · latest 100', value: announcements.filter(item => item.is_published).length, icon: Bell },
  ] : []

  return (
    <section className="mt-10 space-y-8" aria-labelledby="engagement-dashboard-title">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-jcc-gold-dark">{permissions.admin ? 'Admin overview' : 'Communications team'}</p>
          <h2 id="engagement-dashboard-title" className="mt-2 font-anton text-3xl uppercase tracking-wide text-jcc-navy">{permissions.admin ? 'Church records & oversight' : 'Announcements'}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{permissions.admin ? 'Review confidential submissions, coordinate follow-up, and manage staff access.' : 'Publish and manage public church updates. Private submissions and statistics are reserved for administrators.'}</p>
        </div>
        <button type="button" onClick={() => setReloadVersion(version => version + 1)} disabled={loading || saving} className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-jcc-navy hover:bg-slate-50 disabled:opacity-50">
          {loading ? 'Loading…' : 'Refresh records'}
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
      {loading && <p role="status" className="text-sm text-slate-600">Loading authorized records…</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(card => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5">
            <card.icon className="h-5 w-5 text-jcc-orange" aria-hidden="true" />
            <p className="mt-4 text-2xl font-bold text-jcc-navy">{card.value}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">{card.label}</p>
          </div>
        ))}
      </div>

      {permissions.admin && (
        <section className={cardClass}>
          <RecordHeader eyebrow="Access control" title="Authorized staff" description="Only add people who already have a JCC Supabase Auth account. Use their account UUID." count={workers.length} />
          <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <form onSubmit={addWorker} className="space-y-3">
              <label className="block text-xs font-bold text-slate-600">Auth user UUID
                <input className={`${fieldClass} mt-2 font-mono`} value={workerForm.userId} onChange={event => setWorkerForm(current => ({ ...current, userId: event.target.value }))} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" required pattern="[0-9a-fA-F-]{36}" />
              </label>
              <label className="block text-xs font-bold text-slate-600">Full name
                <input className={`${fieldClass} mt-2`} value={workerForm.fullName} onChange={event => setWorkerForm(current => ({ ...current, fullName: event.target.value }))} maxLength={120} required />
              </label>
              <label className="block text-xs font-bold text-slate-600">Workspace role
                <select className={`${fieldClass} mt-2`} value={workerForm.role} onChange={event => setWorkerForm(current => ({ ...current, role: event.target.value }))}>
                  {assignableRoles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <button disabled={saving} className="min-h-10 rounded-lg bg-jcc-navy px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-jcc-navy-light disabled:opacity-50">
                Add authorized staff
              </button>
            </form>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
              {workers.length === 0 && <p className="p-4 text-sm text-slate-500">No staff accounts added through this workspace yet.</p>}
              {workers.map(worker => (
                <div key={worker.user_id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-800">{worker.full_name}</p>
                    <p className="mt-1 text-xs text-slate-500">{roleLabels[worker.role]} · {worker.is_active ? 'Active' : 'Inactive'}</p>
                  </div>
                  <button type="button" onClick={() => toggleWorker(worker)} disabled={saving} className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                    {worker.is_active ? 'Deactivate' : 'Reactivate'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {permissions.announcements && (
        <section id={permissions.admin ? undefined : 'staff-announcements'} className={`${cardClass} scroll-mt-24`}>
          <RecordHeader eyebrow="Communication centre" title="Announcements" description="Publish programme updates, event notices, and urgent changes." count={announcements.length} />
          <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <form onSubmit={publishAnnouncement} className="space-y-3">
              <label className="block text-xs font-bold text-slate-600">Announcement title
                <input className={`${fieldClass} mt-2`} value={announcementForm.title} onChange={event => setAnnouncementForm(current => ({ ...current, title: event.target.value }))} maxLength={160} minLength={3} required />
              </label>
              <label className="block text-xs font-bold text-slate-600">Message
                <textarea className={`${fieldClass} mt-2 min-h-28 resize-y`} value={announcementForm.body} onChange={event => setAnnouncementForm(current => ({ ...current, body: event.target.value }))} maxLength={5000} minLength={3} required />
              </label>
              <label className="block text-xs font-bold text-slate-600">Related event slug <span className="font-normal">(optional)</span>
                <input className={`${fieldClass} mt-2`} value={announcementForm.eventSlug} onChange={event => setAnnouncementForm(current => ({ ...current, eventSlug: event.target.value }))} maxLength={100} placeholder="event-name" pattern="[a-z0-9]+(-[a-z0-9]+)*" />
              </label>
              <label className="block text-xs font-bold text-slate-600">Remove announcement after <span className="font-normal">(optional)</span>
                <input className={`${fieldClass} mt-2`} type="datetime-local" value={announcementForm.expiresAt} onChange={event => setAnnouncementForm(current => ({ ...current, expiresAt: event.target.value }))} />
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" className="h-4 w-4 accent-jcc-navy" checked={announcementForm.urgent} onChange={event => setAnnouncementForm(current => ({ ...current, urgent: event.target.checked }))} />
                Mark as an important update
              </label>
              <button disabled={saving} className="min-h-10 rounded-lg bg-jcc-navy px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-jcc-navy-light disabled:opacity-50">Publish announcement</button>
            </form>
            <div className="max-h-[440px] space-y-3 overflow-y-auto">
              {announcements.length === 0 && <p className="text-sm text-slate-500">No announcements yet.</p>}
              {announcements.map(item => (
                <article key={item.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-800">{item.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.is_published ? 'Published' : 'Draft'} · {item.is_urgent ? 'Important · ' : ''}{formatDate(item.publish_at)}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => saveRecord('church_announcements', item.id, { is_published: !item.is_published }, `Announcement ${item.is_published ? 'unpublished' : 'published'}.`)} disabled={saving} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{item.is_published ? 'Unpublish' : 'Publish'}</button>
                      <button type="button" onClick={() => deleteAnnouncement(item.id)} disabled={saving} className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Delete</button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {permissions.prayer && (
        <section className={cardClass}>
          <RecordHeader eyebrow="Private records · Prayer team" title="Prayer requests" description="These records are never visible on public pages." count={prayerRequests.length} />
          <div className="divide-y divide-slate-100">
            {prayerRequests.length === 0 && <p className="p-5 text-sm text-slate-500">No prayer requests to display.</p>}
            {prayerRequests.map(item => (
              <article key={item.id} className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_230px]">
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-bold text-slate-800">{item.full_name || 'Anonymous request'}</h3>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">{statusLabels[item.status]}</span>
                    <time className="text-xs text-slate-500">{formatDate(item.created_at)}</time>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">{item.request}</p>
                  {(item.email || item.phone) && <p className="mt-2 text-xs text-slate-500">{[item.email, item.phone].filter(Boolean).join(' · ')}</p>}
                  <label className="mt-3 block text-xs font-bold text-slate-600">Private team notes
                    <textarea className={`${fieldClass} mt-1 min-h-16`} defaultValue={item.private_notes} maxLength={2000} onBlur={event => {
                      if (event.target.value !== item.private_notes) saveRecord('prayer_requests', item.id, { private_notes: event.target.value }, 'Prayer request updated.')
                    }} />
                  </label>
                </div>
                <div className="space-y-3">
                  {permissions.admin && <AssignmentSelect value={item.assigned_to} workers={workers} allowedRole="prayer" disabled={saving} onChange={assignedTo => saveRecord('prayer_requests', item.id, { assigned_to: assignedTo }, 'Prayer request assignment updated.')} />}
                  <select aria-label="Prayer request status" className={fieldClass} value={item.status} disabled={saving} onChange={event => saveRecord('prayer_requests', item.id, { status: event.target.value }, 'Prayer request status updated.')}>
                    <option value="new">New</option><option value="praying">In prayer</option><option value="closed">Closed</option>
                  </select>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {permissions.followUp && (
        <section className={cardClass}>
          <RecordHeader eyebrow="Private records · Follow-up team" title="Visitor and response follow-up" description="Manage new-believer, rededication, first-visit, and volunteer responses." count={responses.length} />
          <div className="divide-y divide-slate-100">
            {responses.length === 0 && <p className="p-5 text-sm text-slate-500">No responses to display.</p>}
            {responses.map(item => (
              <article key={item.id} className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_230px]">
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-bold text-slate-800">{item.full_name}</h3>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">{statusLabels[item.status]}</span>
                    <time className="text-xs text-slate-500">{formatDate(item.created_at)}</time>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-jcc-orange">{item.response_type.replace(/_/g, ' ')}</p>
                  <p className="mt-2 text-xs text-slate-500">{[item.email, item.phone, item.location, item.fellowship ? `Preferred fellowship: ${item.fellowship}` : ''].filter(Boolean).join(' · ')}</p>
                  <label className="mt-3 block text-xs font-bold text-slate-600">Follow-up notes
                    <textarea className={`${fieldClass} mt-1 min-h-16`} defaultValue={item.follow_up_notes} maxLength={3000} onBlur={event => {
                      if (event.target.value !== item.follow_up_notes) saveRecord('connect_responses', item.id, { follow_up_notes: event.target.value }, 'Follow-up notes updated.')
                    }} />
                  </label>
                </div>
                <div className="space-y-3">
                  {permissions.admin && <AssignmentSelect value={item.assigned_to} workers={workers} allowedRole="follow_up" disabled={saving} onChange={assignedTo => saveRecord('connect_responses', item.id, { assigned_to: assignedTo, status: assignedTo ? 'assigned' : 'new' }, 'Follow-up assignment updated.')} />}
                  <select aria-label="Follow-up status" className={fieldClass} value={item.status} disabled={saving} onChange={event => saveRecord('connect_responses', item.id, { status: event.target.value }, 'Follow-up status updated.')}>
                    <option value="new">New</option><option value="assigned">Assigned</option><option value="contacted">Contacted</option><option value="connected">Connected</option><option value="closed">Closed</option>
                  </select>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {permissions.media && (
        <section className={cardClass}>
          <RecordHeader eyebrow="Private until approved · Media team" title="Testimony review" description="Publishing requires the contributor’s permission. Unapproved submissions are not public." count={testimonies.length} />
          <div className="divide-y divide-slate-100">
            {testimonies.length === 0 && <p className="p-5 text-sm text-slate-500">No testimonies to review.</p>}
            {testimonies.map(item => (
              <article key={item.id} className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_190px]">
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-bold text-slate-800">{item.full_name || 'Anonymous contributor'}</h3>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">{statusLabels[item.status]}</span>
                    <time className="text-xs text-slate-500">{formatDate(item.created_at)}</time>
                  </div>
                  <p className="mt-2 text-xs font-bold uppercase tracking-wider text-jcc-orange">{item.category}</p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">{item.testimony}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    Publication consent: {item.consent_to_publish ? 'Yes' : 'No'} · Name display: {item.publish_name ? 'Yes' : 'Anonymous'}
                  </p>
                  {item.video_url && <a className="mt-2 inline-block text-xs font-bold text-jcc-navy underline" href={item.video_url} target="_blank" rel="noopener noreferrer">Open submitted video</a>}
                </div>
                <div className="flex flex-col gap-2">
                  <button type="button" disabled={saving || !item.consent_to_publish} onClick={() => saveRecord('testimony_submissions', item.id, { status: 'approved', reviewed_at: new Date().toISOString() }, 'Testimony approved and published.')} className="min-h-10 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">Approve & publish</button>
                  <button type="button" disabled={saving} onClick={() => saveRecord('testimony_submissions', item.id, { status: 'rejected', reviewed_at: new Date().toISOString() }, 'Testimony marked not approved.')} className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Do not publish</button>
                  {permissions.admin && <button type="button" disabled={saving} onClick={async () => {
                    if (!window.confirm('Delete this testimony permanently?')) return
                    setSaving(true)
                    setNotice('')
                    try {
                      const { data: deletedRecord, error: deleteError } = await supabase.from('testimony_submissions').delete().eq('id', item.id).select('id').maybeSingle()
                      if (deleteError) throw new Error(deleteError.message)
                      if (!deletedRecord) throw new Error('This testimony could not be found or your access was removed.')
                      setNotice('Testimony deleted.')
                      setReloadVersion(version => version + 1)
                    } catch (deleteError) {
                      console.error('Unable to delete testimony:', deleteError)
                      setError(`Could not delete the testimony: ${deleteError instanceof Error ? deleteError.message : 'Please try again.'}`)
                    } finally {
                      setSaving(false)
                    }
                  }} className="min-h-10 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Delete permanently</button>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  )
}
