# B-VERTE (clone rebuild)

Rebuild of the public feed at https://b-verte.com/feed, following the
pre-clone analysis in [`docs/feed-analysis.md`](docs/feed-analysis.md).

**« Connecter, Vérifier, Alerter, Former, Agir »** — a French, mobile-first
environmental community feed (PWA) for DRC actions: *salongo* clean-ups,
Club RFI Beni/Bukavu/Kinshasa, Fondation Save Life, anti-plastic campaigns.

## Stack

- Frontend: Vite + React + TypeScript + Tailwind CSS v4, React Router
- Backend: Supabase (Postgres + Auth + Storage) — project `b-verte`
  (`vcjhcotikzercjfntiur`, eu-west-1)
- PWA: `public/manifest.webmanifest` + install prompt

## Routes

| Route | Description |
|---|---|
| `/` → `/feed` | Public feed (avatar + name + French relative time + `Vert` badge + media + caption) |
| `/post/:id` | Single publication (public; liking requires an account) |
| `/profile/:id` | Author profile + their posts |
| `/auth` | Login / signup (`?reason=auth_required&from=…` supported) |
| `/new` | Create a post (login required; optional image → `media` bucket) |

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
