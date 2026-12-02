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
      and role <> 'admin'
      and role = any(allowed_roles)
  );
$$;

revoke all on function public.has_church_role(text[]) from public;
grant execute on function public.has_church_role(text[]) to authenticated;

drop policy if exists "Prayer team reads assigned requests" on public.prayer_requests;
drop policy if exists "Prayer team updates assigned requests" on public.prayer_requests;
drop policy if exists "Pastors manage prayer requests" on public.prayer_requests;
create policy "Pastors manage prayer requests"
on public.prayer_requests for all to authenticated
using (public.has_church_role(array['admin']))
with check (public.has_church_role(array['admin']));

drop policy if exists "Follow-up team reads assigned responses" on public.connect_responses;
drop policy if exists "Follow-up team updates assigned responses" on public.connect_responses;
drop policy if exists "Pastors manage connection responses" on public.connect_responses;
create policy "Pastors manage connection responses"
on public.connect_responses for all to authenticated
using (public.has_church_role(array['admin']))
with check (public.has_church_role(array['admin']));

drop policy if exists "Review team reads all testimonies" on public.testimony_submissions;
drop policy if exists "Review team manages testimonies" on public.testimony_submissions;
drop policy if exists "Admins delete testimonies" on public.testimony_submissions;
drop policy if exists "Pastors manage testimony submissions" on public.testimony_submissions;
create policy "Pastors manage testimony submissions"
on public.testimony_submissions for all to authenticated
using (public.has_church_role(array['admin']))
with check (
  public.has_church_role(array['admin'])
  and (status <> 'approved' or consent_to_publish)
);

drop policy if exists "Admins can manage events" on public.events;
drop policy if exists "Admins and media staff manage events" on public.events;
create policy "Admins and media staff manage events"
on public.events for all to authenticated
using (public.has_church_role(array['admin', 'media']))
with check (public.has_church_role(array['admin', 'media']));

drop policy if exists "Admins can view event registrations" on public.event_registrations;
drop policy if exists "Pastors can view event registrations" on public.event_registrations;
create policy "Pastors can view event registrations"
on public.event_registrations for select to authenticated
using (public.has_church_role(array['admin']));

drop policy if exists "Admins can upload event images" on storage.objects;
drop policy if exists "Admins and media staff can upload event images" on storage.objects;
create policy "Admins and media staff can upload event images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'event-images'
  and public.has_church_role(array['admin', 'media'])
);

drop policy if exists "Admins can delete event images" on storage.objects;
drop policy if exists "Admins and media staff can delete event images" on storage.objects;
create policy "Admins and media staff can delete event images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'event-images'
  and public.has_church_role(array['admin', 'media'])
);
