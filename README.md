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
| `/new` | Create a post (login required; optional image → `media` bucket) |

## Complete app experience

Mobile-first social app (5-tab floating glass bottom nav: Accueil · Communautés · ＋ · Messages · Profil):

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
| `/auth` | Login / register (interests) / forgot password + social buttons |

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
