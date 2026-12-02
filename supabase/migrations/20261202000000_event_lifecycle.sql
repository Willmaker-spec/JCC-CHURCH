alter table public.events
  add column if not exists event_end_at timestamptz;

alter table public.events
  drop constraint if exists events_valid_event_window;

alter table public.events
  add constraint events_valid_event_window
  check (
    event_end_at is null
    or (event_start_at is not null and event_end_at > event_start_at)
  );

create index if not exists events_published_schedule_idx
  on public.events (event_start_at, event_end_at)
  where is_published;

drop policy if exists "Visitors can submit event registrations" on public.event_registrations;
create policy "Visitors can submit event registrations"
on public.event_registrations for insert to anon, authenticated
with check (
  event_slug in (
    'heart-room',
    'rooted',
    'manual',
    'nation-takers-webinar',
    'understanding-salvation',
    'unlearning-conference'
  )
  or exists (
    select 1 from public.events
    where events.slug = event_registrations.event_slug
      and events.is_published
      and events.registration_open
      and events.event_end_at > now()
  )
);
