import { supabase } from './supabase.js';

export function getLegacyEventStart(event) {
  if (!event.event_date || !event.event_time) return null;
  const timestamp = Date.parse(`${event.event_date} ${event.event_time}`);
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString();
}

export function getEventStartTimestamp(event) {
  const timestamp = Date.parse(event.event_start_at || getLegacyEventStart(event) || '');
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function getEventStatus(event, now) {
  const startsAt = getEventStartTimestamp(event);
  if (startsAt === null) return 'unscheduled';
  if (now < startsAt) return 'upcoming';

  const endsAt = Date.parse(event.event_end_at || '');
  if (!Number.isFinite(endsAt)) return 'started';
  return now < endsAt ? 'live' : 'past';
}

export function getEventStatusLabel(status) {
  return ({
    upcoming: 'Upcoming',
    live: 'Live now',
    started: 'Started',
    past: 'Finished',
    unscheduled: 'Date to be announced',
  })[status] || 'Date to be announced';
}

export function formatEventRange(event) {
  const startsAt = getEventStartTimestamp(event);
  const endsAt = Date.parse(event.event_end_at || '');
  if (startsAt !== null && Number.isFinite(endsAt)) {
    const start = new Date(startsAt);
    const end = new Date(endsAt);
    const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
    const timeFormatter = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
    const startDate = dateFormatter.format(start);
    const endDate = dateFormatter.format(end);

    return startDate === endDate
      ? `${startDate} · ${timeFormatter.format(start)}–${timeFormatter.format(end)}`
      : `${startDate}, ${timeFormatter.format(start)} – ${endDate}, ${timeFormatter.format(end)}`;
  }

  return [event.event_date, event.event_time].filter(Boolean).join(' · ') || 'Date and time to be announced';
}

export const isUpcomingEvent = event => {
  const startsAt = getEventStartTimestamp(event);
  if (startsAt !== null) return startsAt > Date.now();

  const date = event.event_date?.trim();
  if (!date) return true;
  if (/\b(ended|past|finished|concluded|archived|cancelled|canceled)\b/i.test(date)) return false;

  const timestamp = Date.parse(date);
  if (Number.isNaN(timestamp)) return true;

  const eventDay = new Date(timestamp);
  eventDay.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return eventDay >= today;
};

export async function fetchPublishedEvents() {
  const fields = 'slug, title, tagline, description, event_date, event_time, location, event_type, image';
  let result = await supabase
    .from('events')
    .select(`${fields}, event_start_at, event_end_at`)
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (result.error && /event_(start|end)_at/i.test(result.error.message)) {
    console.warn('Event date migrations are not fully applied; retrying with the available event date fields.');
    result = await supabase
      .from('events')
      .select(`${fields}, event_start_at`)
      .eq('is_published', true)
      .order('created_at', { ascending: false });
  }

  if (result.error && /event_start_at/i.test(result.error.message)) {
    result = await supabase
      .from('events')
      .select(fields)
      .eq('is_published', true)
      .order('created_at', { ascending: false });
  }

  if (result.error) throw result.error;
  return result.data || [];
}

export async function fetchPublishedUpcomingEvents() {
  return (await fetchPublishedEvents()).filter(isUpcomingEvent);
}
