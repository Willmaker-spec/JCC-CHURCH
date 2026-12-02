import { supabase } from './supabase'

export async function submitPublicRecord(table, record) {
  if (!supabase) {
    throw new Error('This form is temporarily unavailable. Please try again later.')
  }

  const { error } = await supabase.from(table).insert(record)
  if (error) {
    console.error(`Unable to submit ${table}:`, error)
    throw new Error('We could not submit your information right now. Please try again later.')
  }
}

export async function fetchPublicAnnouncements() {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('church_announcements')
    .select('id, title, body, event_slug, is_urgent, publish_at, expires_at')
    .eq('is_published', true)
    .lte('publish_at', new Date().toISOString())
    .order('is_urgent', { ascending: false })
    .order('publish_at', { ascending: false })

  if (error) {
    console.error('Unable to load public announcements:', error)
    throw new Error('Announcements are temporarily unavailable.')
  }

  const now = Date.now()
  return (data || []).filter(item => !item.expires_at || Date.parse(item.expires_at) > now)
}

export async function fetchApprovedTestimonies() {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('published_testimonies')
    .select('id, public_name, category, testimony, video_url, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Unable to load published testimonies:', error)
    throw new Error('Testimonies are temporarily unavailable.')
  }

  return data || []
}
