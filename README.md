# Jubilee Christian Centre Church

Vite + React single-page application. Page navigation is handled by React Router; the existing page modules live under `app/` and are explicitly registered in `src/App.jsx`.

## Run locally

```sh
npm install
npm run dev
```

Build and preview the production app with:

```sh
npm run build
npm run preview
```

The site is installable as a PWA. The service worker precaches the built app shell and static assets; forms and Supabase-backed content still require an internet connection. Deploy over HTTPS and configure your host to serve `index.html` for app routes. The install icons are generated from `public/images/jcc-logo.png` in `public/icons/`.

## Routes

- `/` — Home
- `/about`, `/contact`, `/admin`, `/staff`
- `/announcements`, `/media`, `/new-believers`, `/prayer-requests`, `/testimonies`
- `/devotionals` and `/devotionals/:slug`
- `/events` and the individual event pages under `/events/`
- `/give`, `/map`, `/ministries`, `/quick-links`

`/media` combines live services and the recorded sermon library. The legacy `/live` and `/sermons` links redirect to the appropriate section of the media page.

Vite serves `index.html` for nested routes so direct links and browser refreshes work.

Set `VITE_SITE_URL` to the canonical public URL when the church domain is purchased. The sitemap remains empty until this value is configured.

## Supabase setup

The app uses Supabase for devotional publishing, event management and registrations, and newsletter sign-ups. The initial database setup is in [the initial migration](./supabase/migrations/20261103000000_initial_church_backend.sql).

1. In Supabase, open **SQL Editor**, create a query, paste the contents of the migration file, and run it once. It creates the tables, access policies, and public devotional image bucket.
2. In **Project Settings → API**, copy the Project URL and publishable key. Put them in the root `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. This project already has a `.env`; keep the values there and do not replace it with `.env.example`. The client also accepts the older `VITE_SUPABASE_ANON_KEY` name. Do not use a secret or service-role key in the browser.
3. In **Authentication → Users**, create your pastor account. Copy its user ID and run this in SQL Editor, replacing the placeholder:

   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-ADMIN-USER-UUID-HERE');
   ```

4. Restart `npm run dev`, open `/admin`, and sign in with that pastor account. This is the pastor-only portal for confidential records, engagement oversight, staff access, events, and devotionals. The session signs out after one minute away from either staff portal; returning sooner keeps it. Create a test devotional and verify it appears at `/devotionals`. Future-dated posts stay hidden from visitors until their scheduled time.
5. Event form submissions are saved in `event_registrations`; newsletter emails are saved in `newsletter_subscribers`. Pastors can review, search, filter, and export event registrations under **Event registrations** in `/admin`. Public visitors can submit but cannot read registration records. The Supabase **Table Editor** remains available for direct inspection. EmailJS confirmations remain client-side; newsletter sign-ups are stored in Supabase but are not yet synced to EmailOctopus.
6. To enable admin-created events, open Supabase **SQL Editor**, paste and run [the dynamic events migration](./supabase/migrations/20261103010000_dynamic_events.sql) once, after the initial setup. This adds the `events` table and updates registration rules without deleting existing registrations; do not rerun or replace the initial migration.
7. Run [the event countdown and image storage migration](./supabase/migrations/20261112000000_event_countdowns_and_images.sql) after the dynamic events migration. It adds the exact event start timestamp and a public event-image bucket with admin-only upload and delete access. Admins can upload JPG, PNG, WebP, or GIF event images up to 5 MB.
8. Run [the church engagement migration](./supabase/migrations/20261201000000_church_engagement.sql) after the migrations above. It adds private prayer requests, new-believer and visitor responses, testimony moderation, announcements, staff roles, and privacy-consent fields. Public users can submit records but cannot read them; testimony publication requires staff approval and the contributor's publication consent. Existing administrator accounts continue to work. To authorize staff, first create their account in Supabase Authentication, then use **Authorized staff** in `/admin` to add their Auth user UUID and role.
9. Run [the event lifecycle migration](./supabase/migrations/20261202000000_event_lifecycle.sql) after the church engagement migration. It adds event end timestamps, validates that an end follows the start, and prevents registrations for finished events. Apply it once after the earlier migrations; existing published events need an end date/time entered in `/admin` before they can accept registrations or move automatically into the previous-events archive.
10. In `/admin`, create and publish events with exact start and end date/times. Events are automatically grouped as upcoming, live/in progress, or previous events on `/events`; no manual status updates are needed. Published events can be added to the archive by entering a start/end range in the past. They accept registrations while **Accept registrations** is enabled and before their end time. Review sign-ups in `event_registrations`. Event date/time fields are entered in the administrator's local time zone; visitor-facing labels can include the church's time zone.
11. Run [the pastor and staff access migration](./supabase/migrations/20261203000000_pastor_and_staff_access.sql) after the church-engagement and event-lifecycle migrations. It restricts prayer, follow-up, testimony, event-registration, and church-worker records to pastor accounts. Authorized media staff can manage events and announcements but cannot access private submissions or registration records. Apply this migration before using `/staff`; otherwise the existing database policies may still grant staff broader record access.
12. Staff sign in separately at `/staff`. Assign the `media` role to staff who publish announcements and manage events. `prayer` and `follow_up` staff roles do not grant access to confidential records; pastors manage those records in `/admin`. The `admin` role must be granted by adding the pastor's Auth user ID to `admin_users`; it cannot be assigned as a staff role in the dashboard.
13. To enable the embedded livestream, set `VITE_YOUTUBE_LIVE_VIDEO_ID` in `.env` to the 11-character ID of the current JCC YouTube stream and restart the app. Without this setting, `/media` links visitors to the JCC YouTube channel. Sermon discovery uses `VITE_YOUTUBE_API_KEY` and `VITE_YOUTUBE_CHANNEL_ID`. Event detail pages generate downloadable QR codes locally in the browser; the codes point directly to the event registration page.

This is a Vite + React app. Files in `app/api/` are not running backend routes here; forms now use the Supabase client directly. Public forms can be abused by automated submissions, so add an Edge Function with rate limiting/CAPTCHA before relying on them for high-volume or sensitive sign-ups. Never expose a Supabase service-role key in frontend code or any `VITE_` variable.

## Other integrations

Set `VITE_YOUTUBE_API_KEY`, `VITE_YOUTUBE_CHANNEL_ID`, and the EmailJS public keys in `.env` if those integrations are used. Set `VITE_SITE_URL` to the canonical public URL when the church domain is ready.
