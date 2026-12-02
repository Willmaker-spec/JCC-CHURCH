create table if not exists public.church_workers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  role text not null check (role in ('admin', 'follow_up', 'prayer', 'media')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.church_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 3 and 160),
  body text not null check (char_length(trim(body)) between 3 and 5000),
  event_slug text,
  is_urgent boolean not null default false,
  is_published boolean not null default false,
  publish_at timestamptz not null default now(),
  expires_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (expires_at is null or expires_at > publish_at)
);

create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text check (full_name is null or char_length(trim(full_name)) between 2 and 120),
  email text check (email is null or (char_length(email) <= 320 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  phone text check (phone is null or char_length(trim(phone)) between 5 and 40),
  request text not null check (char_length(trim(request)) between 5 and 3000),
  privacy_consent boolean not null,
  consent_to_contact boolean not null default false,
  status text not null default 'new' check (status in ('new', 'praying', 'closed')),
  assigned_to uuid references public.church_workers(user_id) on delete set null,
  private_notes text not null default '' check (char_length(private_notes) <= 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.connect_responses (
  id uuid primary key default gen_random_uuid(),
  response_type text not null check (response_type in ('new_convert', 'rededication', 'first_time_visitor', 'volunteer')),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text check (email is null or (char_length(email) <= 320 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  phone text check (phone is null or char_length(trim(phone)) between 5 and 40),
  location text not null default '' check (char_length(location) <= 160),
  fellowship text not null default '' check (char_length(fellowship) <= 160),
  contact_consent boolean not null,
  status text not null default 'new' check (status in ('new', 'assigned', 'contacted', 'connected', 'closed')),
  assigned_to uuid references public.church_workers(user_id) on delete set null,
  follow_up_notes text not null default '' check (char_length(follow_up_notes) <= 3000),
  created_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);

create table if not exists public.testimony_submissions (
  id uuid primary key default gen_random_uuid(),
  full_name text check (full_name is null or char_length(trim(full_name)) between 2 and 120),
  category text not null check (category in ('salvation', 'healing', 'provision', 'restoration', 'other')),
  testimony text not null check (char_length(trim(testimony)) between 20 and 5000),
  video_url text check (
    video_url is null or (
      char_length(video_url) <= 500
      and video_url ~* '^https://(www\.)?(youtube\.com|youtu\.be|vimeo\.com)/'
    )
  ),
  privacy_consent boolean not null,
  consent_to_publish boolean not null default false,
  publish_name boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (not publish_name or consent_to_publish)
);

create index if not exists church_announcements_publication_idx
  on public.church_announcements (publish_at desc)
  where is_published;
create index if not exists prayer_requests_assignment_idx
  on public.prayer_requests (assigned_to, status, created_at desc);
create index if not exists connect_responses_assignment_idx
  on public.connect_responses (assigned_to, status, created_at desc);
create index if not exists testimony_submissions_review_idx
  on public.testimony_submissions (status, created_at desc);

create or replace function public.prevent_testimony_content_edits()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.full_name is distinct from old.full_name
    or new.category is distinct from old.category
    or new.testimony is distinct from old.testimony
    or new.video_url is distinct from old.video_url
    or new.privacy_consent is distinct from old.privacy_consent
    or new.consent_to_publish is distinct from old.consent_to_publish
    or new.publish_name is distinct from old.publish_name
  then
    raise exception 'Submitted testimony and consent records cannot be edited.';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_testimony_content_edits() from public;

drop trigger if exists preserve_testimony_submission on public.testimony_submissions;
create trigger preserve_testimony_submission
before update on public.testimony_submissions
for each row execute function public.prevent_testimony_content_edits();

alter table public.event_registrations
  add column if not exists privacy_consent boolean;

alter table public.newsletter_subscribers
  add column if not exists privacy_consent boolean;

alter table public.events
  add column if not exists guest_ministers text not null default '';

create or replace function public.has_church_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  ) or exists (
    select 1
    from public.church_workers
    where user_id = (select auth.uid())
      and is_active
      and role = any(allowed_roles)
  );
$$;

revoke all on function public.has_church_role(text[]) from public;
grant execute on function public.has_church_role(text[]) to authenticated;

alter table public.church_workers enable row level security;
alter table public.church_announcements enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.connect_responses enable row level security;
alter table public.testimony_submissions enable row level security;

grant select, insert, update, delete on public.church_workers to authenticated;
grant select, insert, update, delete on public.church_announcements to authenticated;
grant select, insert, update, delete on public.prayer_requests to authenticated;
grant select, insert, update, delete on public.connect_responses to authenticated;
grant select, insert, update, delete on public.testimony_submissions to authenticated;
grant select on public.church_announcements to anon;
grant insert on public.prayer_requests to anon, authenticated;
grant insert on public.connect_responses to anon, authenticated;
grant insert on public.testimony_submissions to anon, authenticated;

drop policy if exists "Admins manage church workers" on public.church_workers;
create policy "Admins manage church workers"
on public.church_workers for all to authenticated
using (public.has_church_role(array['admin']))
with check (public.has_church_role(array['admin']));

drop policy if exists "Workers can read their own profile" on public.church_workers;
create policy "Workers can read their own profile"
on public.church_workers for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Visitors read current announcements" on public.church_announcements;
create policy "Visitors read current announcements"
on public.church_announcements for select to anon, authenticated
using (
  is_published
  and publish_at <= now()
  and (expires_at is null or expires_at > now())
);

drop policy if exists "Staff manage announcements" on public.church_announcements;
create policy "Staff manage announcements"
on public.church_announcements for all to authenticated
using (public.has_church_role(array['admin', 'media']))
with check (public.has_church_role(array['admin', 'media']));

drop policy if exists "Visitors submit prayer requests" on public.prayer_requests;
create policy "Visitors submit prayer requests"
on public.prayer_requests for insert to anon, authenticated
with check (
  status = 'new'
  and assigned_to is null
  and private_notes = ''
  and privacy_consent
  and (
    not consent_to_contact
    or email is not null
    or phone is not null
  )
);

drop policy if exists "Prayer team reads assigned requests" on public.prayer_requests;
create policy "Prayer team reads assigned requests"
on public.prayer_requests for select to authenticated
using (
  public.has_church_role(array['admin'])
  or (
    assigned_to = (select auth.uid())
    and public.has_church_role(array['prayer'])
  )
);

drop policy if exists "Prayer team updates assigned requests" on public.prayer_requests;
create policy "Prayer team updates assigned requests"
on public.prayer_requests for update to authenticated
using (
  public.has_church_role(array['admin'])
  or (
    assigned_to = (select auth.uid())
    and public.has_church_role(array['prayer'])
  )
)
with check (
  public.has_church_role(array['admin'])
  or (
    assigned_to = (select auth.uid())
    and public.has_church_role(array['prayer'])
  )
);

drop policy if exists "Visitors submit connection responses" on public.connect_responses;
create policy "Visitors submit connection responses"
on public.connect_responses for insert to anon, authenticated
with check (
  status = 'new'
  and assigned_to is null
  and follow_up_notes = ''
  and contact_consent
  and (email is not null or phone is not null)
);

drop policy if exists "Follow-up team reads assigned responses" on public.connect_responses;
create policy "Follow-up team reads assigned responses"
on public.connect_responses for select to authenticated
using (
  public.has_church_role(array['admin'])
  or (
    assigned_to = (select auth.uid())
    and public.has_church_role(array['follow_up'])
  )
);

drop policy if exists "Follow-up team updates assigned responses" on public.connect_responses;
create policy "Follow-up team updates assigned responses"
on public.connect_responses for update to authenticated
using (
  public.has_church_role(array['admin'])
  or (
    assigned_to = (select auth.uid())
    and public.has_church_role(array['follow_up'])
  )
)
with check (
  public.has_church_role(array['admin'])
  or (
    assigned_to = (select auth.uid())
    and public.has_church_role(array['follow_up'])
  )
);

drop policy if exists "Visitors submit testimony for review" on public.testimony_submissions;
create policy "Visitors submit testimony for review"
on public.testimony_submissions for insert to anon, authenticated
with check (
  status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and privacy_consent
);

drop policy if exists "Visitors read approved testimonies" on public.testimony_submissions;

create or replace view public.published_testimonies as
select
  id,
  case when publish_name then full_name else null end as public_name,
  category,
  testimony,
  video_url,
  created_at
from public.testimony_submissions
where status = 'approved'
  and consent_to_publish is true;

revoke all on public.published_testimonies from public;
grant select on public.published_testimonies to anon, authenticated;

drop policy if exists "Review team reads all testimonies" on public.testimony_submissions;
create policy "Review team reads all testimonies"
on public.testimony_submissions for select to authenticated
using (public.has_church_role(array['admin', 'media']));

drop policy if exists "Review team manages testimonies" on public.testimony_submissions;
create policy "Review team manages testimonies"
on public.testimony_submissions for update to authenticated
using (public.has_church_role(array['admin', 'media']))
with check (
  public.has_church_role(array['admin', 'media'])
  and (status <> 'approved' or consent_to_publish)
);

drop policy if exists "Admins delete testimonies" on public.testimony_submissions;
create policy "Admins delete testimonies"
on public.testimony_submissions for delete to authenticated
using (public.has_church_role(array['admin']));

drop policy if exists "Admins can read every devotional" on public.devotionals;
create policy "Admins can read every devotional"
on public.devotionals for select to authenticated
using (public.has_church_role(array['admin']));

drop policy if exists "Admins can create devotionals" on public.devotionals;
create policy "Admins can create devotionals"
on public.devotionals for insert to authenticated
with check (public.has_church_role(array['admin']));

drop policy if exists "Admins can update devotionals" on public.devotionals;
create policy "Admins can update devotionals"
on public.devotionals for update to authenticated
using (public.has_church_role(array['admin']))
with check (public.has_church_role(array['admin']));

drop policy if exists "Admins can delete devotionals" on public.devotionals;
create policy "Admins can delete devotionals"
on public.devotionals for delete to authenticated
using (public.has_church_role(array['admin']));

drop policy if exists "Admins can manage events" on public.events;
create policy "Admins can manage events"
on public.events for all to authenticated
using (public.has_church_role(array['admin']))
with check (public.has_church_role(array['admin']));

drop policy if exists "Admins can view event registrations" on public.event_registrations;
create policy "Admins can view event registrations"
on public.event_registrations for select to authenticated
using (public.has_church_role(array['admin']));

drop policy if exists "Visitors can submit event registrations" on public.event_registrations;
create policy "Visitors can submit event registrations"
on public.event_registrations for insert to anon, authenticated
with check (
  privacy_consent is true
  and (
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
    )
  )
);

drop policy if exists "Visitors can subscribe to the newsletter" on public.newsletter_subscribers;
create policy "Visitors can subscribe to the newsletter"
on public.newsletter_subscribers for insert to anon, authenticated
with check (privacy_consent is true);

drop policy if exists "Admins can upload devotional images" on storage.objects;
create policy "Admins can upload devotional images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'devotional-images'
  and public.has_church_role(array['admin'])
);

drop policy if exists "Admins can update devotional images" on storage.objects;
create policy "Admins can update devotional images"
on storage.objects for update to authenticated
using (
  bucket_id = 'devotional-images'
  and public.has_church_role(array['admin'])
)
with check (
  bucket_id = 'devotional-images'
  and public.has_church_role(array['admin'])
);

drop policy if exists "Admins can delete devotional images" on storage.objects;
create policy "Admins can delete devotional images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'devotional-images'
  and public.has_church_role(array['admin'])
);

drop policy if exists "Admins can upload event images" on storage.objects;
create policy "Admins can upload event images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'event-images'
  and public.has_church_role(array['admin'])
);

drop policy if exists "Admins can delete event images" on storage.objects;
create policy "Admins can delete event images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'event-images'
  and public.has_church_role(array['admin'])
);
