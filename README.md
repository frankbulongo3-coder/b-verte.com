# B-VERTE (clone rebuild)

Rebuild of the public feed at https://b-verte.com/feed, following the
pre-clone analysis in [`docs/feed-analysis.md`](docs/feed-analysis.md).

**« Connecter, Vérifier, Alerter, Former, Agir »** — a French, mobile-first
environmental community feed (PWA) for DRC actions: *salongo* clean-ups,
Club RFI Beni/Bukavu/Kinshasa, Fondation Save Life, anti-plastic campaigns.

## Stack

- Frontend: Vite + React (latest 19.3.x) + TypeScript + Tailwind CSS v4, React Router
- Icons: latest `react-icons` (5.7.0) — **Phosphor** set (`react-icons/pi`), the new-generation rounded Flaticon-style family; liked/saved states use its Fill variants
- Backend: Supabase (Postgres + Auth + Storage) — project `b-verte`
  (`vcjhcotikzercjfntiur`, eu-west-1)
- PWA: `public/manifest.webmanifest` + install prompt
- Typography: Apple system font only — SF Pro (display/body) + SF Mono (tiny labels) via system stack, no webfonts loaded
- Languages: French (default) and English across the whole app, switchable in Settings > Language (FR/EN), persisted in localStorage (`bv-lang`) and applied to all UI strings, dates, numbers and relative times

## Routes

| Route | Description |
|---|---|
| `/` → `/feed` | Public feed (avatar + name + French relative time + `Vert` badge + media + caption) |
| `/post/:id` | Single publication (public; liking requires an account) |
| `/profile/:id` | Author profile + their posts |
| `/auth` | Login / signup (`?reason=auth_required&from=…` supported) |
| `/new` | Create a post (optional image/video → `media` bucket; gallery or camera capture) |

## Complete app experience

Mobile-first social app (4-tab floating glass bottom nav: Accueil · Communautés · ＋ · Profil; Messages lives in the top header):

| Route | Screen |
|---|---|
| `/welcome` | Splash + onboarding (3 slides, shown once) |
| `/feed` | Home: hero stats, stories, composer card, topic categories (Climat/Énergie/Santé/Innovation), activity chart, hashtag filters, desktop sidebar |
| `/post/:id` | Publication + comments thread |
| `/new` | Publisher: type, topic, location, hashtags, audience, media upload, drafts |
| `/explore` | Search + trends, people, communities, projects, posts |
| `/communities`, `/community/:id` | Communities list/detail (join, create, tabs) |
| `/learn` | VERTER learning center (courses, progress) |
| `/alerts` | Alerts center (verified vs community, clearly labelled) |
| `/messages`, `/messages/:id` | Conversations list + working chat (demo threads) |
| `/profile/:id` | Profile: cover, verified badge, follow/message, stats, tabs |
| `/notifications` | Notification center (grouped, mark-all-read) |
| `/projects` | Projects & events |
| `/settings` | Settings & privacy (toggles persisted locally) |
| `/auth` | Manual login / register (interests) / forgot password + Gmail login/signup |

Day/night mode: sun/moon switch icon in the header (also on splash/auth and in Paramètres → Mode nuit), persisted in `bv-theme`, defaults to the OS preference.

Brand palette: forest `#075B36`, primary `#119447`, fresh `#39B54A`, solar `#F7C843`
(tokens in `src/index.css`). Showcase data (communities/courses/alerts/chats…)
lives in `src/lib/showcase.ts`; posts/profiles are real (Supabase or guest-local).
6 topic sample posts are seeded — delete them anytime with
`delete from public.posts;` in Supabase SQL editor.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the publishable (anon) key — never service_role
npm run dev                  # http://localhost:5173
```

Without Supabase env vars the app falls back to built-in demo data
(`src/lib/demo.ts`), so the UI still works offline.

## Database

Schema + RLS + public `media` bucket + signup trigger live in
`supabase/migrations/0001_create_bverte_schema.sql` (already applied to the
`b-verte` Supabase project, all sample posts have been deleted (0 posts; profiles kept). Seed SQL is retained in `supabase/seed.sql` / `supabase/seed-live-sample.sql` if you want to repopulate using
the generated images in `public/demo/`; see `supabase/seed.sql`).

Auth note: email autoconfirm is **on** for this clone project so signup works
without SMTP — turn it off and configure SMTP before any production use.

## Google / Gmail login

The auth screen offers **Se connecter avec Gmail** on the login tab and
**S’inscrire avec Gmail** on the signup tab (OAuth via Supabase,
`signInWithOAuth({ provider: 'google' })`, with the Google account chooser
forced). To enable it:

1. Google Cloud Console → APIs & Services → Credentials → OAuth client ID
   (Web application). Add the authorized redirect URI
   `https://vcjhcotikzercjfntiur.supabase.co/auth/v1/callback`.
2. Supabase dashboard → Authentication → Providers → Google: enable it and
   paste the Client ID and Client Secret.
3. Supabase dashboard → Authentication → URL Configuration: set the Site URL
   and add Redirect URLs for `https://b-verte.com/**` and
   `http://localhost:5173/**` (or your other deployment origins).

After a successful Google sign-in the user is sent back to `/feed` (or the
original `?from=` destination) and a profile is created automatically by the
existing signup trigger.

### Google login inside the Android app

The native shell opens Google sign-in in Chrome Custom Tabs via
`@capacitor/browser` and returns to the app through the deep link
`bverte://login`. In the Supabase dashboard → Authentication → URL
Configuration, add `bverte://login` to the Redirect URLs. No extra Google
Cloud redirect URI is needed: Supabase still receives the Google callback and
then redirects to the app.

## DRC map

The publisher (`/new`) has a **Choisir sur la carte** button that opens a
Leaflet map centred on the Democratic Republic of the Congo, with major cities
and provincial capitals (Beni, Bukavu, Goma, Kinshasa, Lubumbashi, …). Tapping
a city fills the location field as `Ville, Province`.

Map tiles are loaded from OpenStreetMap (attribution appears on the map) and
therefore need an internet connection; the city markers still appear if tiles
cannot load. The map data is in `src/lib/drc.ts` and the component is
`src/components/DrcMap.tsx`.

## Admin / moderation panel

`/admin` is a **standalone desktop-web page** — it has no link anywhere in the
public app, the mobile site or the Android shell. Admins share the direct URL
with their team. Mobile/native visitors (and any window under 900 px) are sent
back to the public feed, and the page is marked `noindex, nofollow`.

It is a Facebook-style moderation and security console:

- **Overview** — posts, members, likes, hidden posts, open reports and banned
  accounts.
- **Publications** — search, hide/show and delete posts.
- **Membres** — verify/unverify members, grant/revoke the admin role, and
  ban/unban with a written reason.
- **Signalements** — a moderation queue fed by the **Signaler** button on every
  post (Spam, Harassment, False information, Other), with resolve, dismiss,
  hide and delete actions.
- **Alertes** — compose and push a public alert (priority, category, source,
  recommended action) with a full push history.
- **Sécurité** — security checklist, admin accounts, banned accounts, the
  administrator audit log and a “sign out all devices” control.

### Apply the migrations

In the Supabase SQL editor run, in order:

1. `supabase/migrations/0002_admin.sql` — adds `profiles.is_admin`,
   `profiles.verified`, `posts.hidden`, initial RLS policies and the
   first admin guard trigger.
2. `supabase/migrations/0003_admin_services.sql` — adds the reports queue,
   audit log, ban fields, hardened RLS and the audited server-side functions.
3. `supabase/migrations/0004_alerts.sql` — adds the public alerts table, the
   alert-push RPCs, audit entries and the Realtime publication entry.

If you already applied earlier migrations, only run the missing ones.
An admin without the migrations sees a clear migration notice instead of a
broken panel.

Then promote the first administrator (and use the same console to promote the
rest):

```sql
update public.profiles
set is_admin = true
where id = (select id from auth.users where email = 'you@example.com');
```

### Security model

- Access is enforced by **Supabase Auth + row-level security**; the panel
  itself is only a UI. `VITE_ADMIN_EMAILS` (optional, comma-separated) only
  makes the panel visible for those accounts before their profile flag is set.
- Admin actions that change content use **`security definer` functions**
  (`admin_set_post_hidden`, `admin_delete_post`, `admin_set_profile_verified`,
  `admin_set_profile_admin`, `admin_set_profile_banned`,
  `admin_set_report_status`, `admin_push_alert`, `admin_delete_alert`). The
  direct admin update/delete policies are
  intentionally removed, so a browser-side admin cannot quietly edit rows
  without an audit entry.
- Every admin action writes to `admin_audit_log`, which administrators can
  read but cannot edit or delete from the client.
- Banned members cannot post, edit posts, like or report. A suspension banner
  appears in the app; RLS is the actual enforcement.
- Server-side guards prevent self-banning, banning another admin, removing the
  last admin and self-demotion.
- Only the public `anon` key is used by the app. **Never ship the
  `service_role` key** in `.env.local`, the web build or the Android app.
- Operational hardening: use a strong admin Google account, enable MFA on the
  Supabase/GitHub accounts, keep redirect URLs restricted to `bverte://login`
  and your web origin, and review the audit log regularly.

Without Supabase env vars the panel runs in local demo mode with built-in
content. Reports sent from the demo feed are stored in `localStorage` and appear
in the demo Signalements tab. Demo alerts are stored in `localStorage` too.

## Push alerts

The Alertes page has an **Alertes push** card. It asks for notification
permission (on some browsers the permission prompt must be triggered by tapping
the card's **Activer** button). Once enabled:

- the app shows a test notification immediately;
- new admin-pushed alerts are shown while the app is open (Supabase Realtime
  for signed-in/configured builds, storage events in the local demo);
- alerts published while the app was away are pulled and notified on the next
  open;
- browser/PWA notifications use a service worker (`public/sw.js`), while the
  Android app uses Capacitor Local Notifications with the `bverte-alerts`
  channel.

Publishing from **Administration → Alertes** inserts into `public.alerts`
through `admin_push_alert`; the alert is immediately visible on the Alertes page
and in the admin history. Public users can read alerts, but only administrators
can write them, and every push/delete is audited.

**Closed-app push limitation:** real background push while the app is completely
closed needs Firebase Cloud Messaging (Android) and/or Web Push with VAPID keys
and a sender. This repository currently delivers local/foreground notifications
and catches up on the next open; no Firebase/VAPID credentials are bundled.

The admin panel now uses a black-and-white monochrome design with Phosphor
icons (`react-icons/pi`). The previously used Flaticon assets remain credited in
[`CREDITS.md`](CREDITS.md) and at `/flaticon-credits.html` in the app.

## Video uploads

- The feed's **Photo** and **Vidéo** shortcuts open `/new?type=image|video`
  with that media type preselected.
- `/new` offers **Galerie** and **Caméra** buttons. On a phone the camera input
  uses `capture="environment"` and opens the native camera directly for video
  (or a photo for image mode); desktop browsers that ignore `capture` fall back
  to the file picker.
- Choosing a video automatically switches the post to **Vidéo**, and video-only
  posts can be published without a caption.
- Videos are previewed before publishing and render in the feed/post page with
  native controls, `playsInline` and metadata preload.
- Limits: **100 MB** per video, **20 MB** per image; images include JPEG, PNG,
  WebP, GIF, AVIF, HEIC/HEIF, and videos include MP4, MOV, WebM, 3GP, M4V, Ogg
  and MPEG.
- Signed-in users upload to the public `media` bucket. Guests/demo videos are
  kept in IndexedDB (not `localStorage`) so they survive a page refresh.

Apply [`supabase/migrations/0005_media_video.sql`](supabase/migrations/0005_media_video.sql)
to raise the Supabase media bucket to 100 MB and allow the video MIME types.
The project's global Storage upload limit must also be at least 100 MB for
larger phone videos.

## Deviations from the live site (deliberate)

- **Fully open, no account needed**: browsing, liking and publishing all work
  as a guest ("Invité"). Guest posts/likes are stored locally in the browser
  (`localStorage`) and merged into the feed client-side; they are not synced
  to Supabase. Creating an account (optional) makes activity durable/shared.
- Media bucket is **public** (no 1-hour signed URLs expiring on cached pages).
- Missing avatars fall back to an initial-letter avatar instead of the live
  site's broken `Object not found` image.
- Demo content is fictional/generated — no real users' posts were copied.

## Deploy

`npm run build` → deploy `dist/` anywhere static (Vercel/Netlify/GitHub
Pages), set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` at build time.

### Vercel

`vercel.json` is configured for the Vite SPA (including the service worker and
manifest headers). Both the Vercel CLI and Supabase CLI are installed.

```bash
vercel login                 # browser authorization, once
vercel link                  # link this folder to the BVERTE Vercel project
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
npm run deploy
```

Use the public anon/publishable key in Vercel, never the `service_role` key.
After the first deployment, add the Vercel URL and your custom domain to
Supabase Authentication → URL Configuration redirect URLs.

### Supabase remote project

```bash
supabase login               # browser authorization, once
npm run supabase:link        # links vcjhcotikzercjfntiur
npm run supabase:push        # pushes migrations to the linked project
```

Local `supabase/config.jsonc` was initialized with `supabase init`. The remote
link and migration push still require your Supabase account login and database
password.

PWA installation requires **HTTPS** (a local `http://192.168…` address will not
show a working install prompt). The app ships 192/512 PNG icons, a maskable
icon, a standalone manifest, a service worker and a fallback
“Add to Home screen” hint for browsers without the native prompt.

### Connect the Android app to Supabase

Release builds refuse to build without a real backend so a demo APK cannot be
shipped by mistake.

1. Open the BVERTE Supabase project (`vcjhcotikzercjfntiur`).
2. Go to **Project Settings → API** and copy the **publishable/anon** key.
   Never put the `service_role` key in the app.
3. Create `.env.local` in the project root:

   ```dotenv
   VITE_SUPABASE_URL=https://vcjhcotikzercjfntiur.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_your_real_key
   VITE_ADMIN_EMAILS=
   ```

4. Apply the SQL migrations 0002–0005 in Supabase if they are not already
   applied, and add `bverte://login` to the Authentication redirect URLs.
5. Rebuild the signed release with `npm run android:release`.

The app shows the “Mode démo, backend Supabase non configuré” banner whenever
either variable is missing.

## Android app / APK

The project includes a Capacitor 7 Android shell (`android/`) with the
official App, Browser (Google login), Splash Screen, Status Bar and Keyboard
plugins, app icons and splash screens.

Requirements: **JDK 21** and the Android SDK (set `ANDROID_HOME`, or let the
build script find `%LOCALAPPDATA%\\Android\\Sdk`). Android Studio is optional.

```bash
npm install
npx cap sync android
```

One-command debug APK (Windows, macOS or Linux):

```bash
npm run android:apk
```

The script finds JDK 21, builds the web app, syncs Capacitor and runs Gradle.
The APK is written to:

`android/app/build/outputs/apk/debug/app-debug.apk`

### Signed release for Google Play

Play Protect is designed to warn about sideloaded APKs. The reliable way for
clients to install BVERTE without that warning is to distribute it through
**Google Play**.

```bash
npm run android:release
```

This builds the release web app, signs it with the BVERTE upload key and
creates:

- `android/app/build/outputs/bundle/release/app-release.aab` — upload this to
  Play Console;
- `android/app/build/outputs/apk/release/app-release.apk` — for internal testers
  only, not for public sharing.

The upload key lives at `android/bverte-upload.jks` and its passwords at
`android/keystore.properties`; both are gitignored. **Back them up securely.**
Losing the upload key means you cannot push updates to the Play listing.
The current release is version `1.0.1` (`versionCode 2`).

Do not hand the release APK to clients: a sideloaded APK can still trigger a
Play Protect warning. Publish the AAB in Play Console and share the Play Store
link. See [`docs/PLAY_STORE.md`](docs/PLAY_STORE.md) for the full checklist.

To open the project in Android Studio instead:

```bash
npm run android:build   # build web + cap sync
npm run cap:open        # opens Android Studio
```

Notes:

- **Stop the `npm run dev` server while running `npm run android:apk`** so
  Vite does not hold Windows file handles in the copied Android assets.
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` before
  building if the APK should use the real backend and Google login. Without
  them the APK runs in demo mode.
- Google login needs `bverte://login` in Supabase redirect URLs (see above).
- The generated debug APK is installable on a phone with "Install unknown apps"
  enabled, but it is signed with the Android debug key and is not a client
  distribution build. Use the signed AAB and Google Play for clients.
- If installation is refused: allow **Install unknown apps** for the
  browser/file manager, choose **Install anyway** if Play Protect asks, and
  uninstall an older BVERTE if Android reports a package/signature conflict.
  The APK cannot be installed on an iPhone; use the HTTPS site's
  **Add to Home Screen** instead.
- The app icon and splash screen sources are in `assets/`
  (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`,
  `splash-dark.png`). After changing them, run `npm run android:assets`, then
  rebuild the APK.
