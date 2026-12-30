# B-VERTE — `/feed` analysis (pre-clone)

Date analysed: 2026-12-30 · Source: https://b-verte.com/feed (live)
Target repo at analysis time: `frankbulongo3-coder/b-verte.com` — **empty**
(created 2026-12-30, `main` = initial commit, `README.md` only, contains just
the `/feed` URL, GitHub `size: 0`, no language detected).

> Status: **analysis only — nothing has been cloned or rebuilt yet.**

---

## 1. What /feed is

A French-language, mobile-first social feed for an environmental community
platform ("B-VERTE"), centred on the DRC (Beni, Bukavu, Kinshasa, Uvira):
Club RFI Beni/Bukavu/Kinshasa, Fondation Save Life, "Mégaphones de la Nature",
local clean-up actions (*salongo*), plastic pollution, Congo Basin forest.

- Page title: `Feed · B-VERTE`
- `/` renders the same feed (same title).
- Tagline shown on the auth screen: **« Connecter, Vérifier, Alerter, Former, Agir »**
- It is an installable **PWA**: logged-out shell shows
  "Installer B-Verte — Clique sur [icon] dans la barre d'adresse, puis
  « Installer B-Verte »." with logo `/__l5e/assets-v1/…/logo-bverte.png`.

## 2. Routes observed

| Route | Behaviour when logged out |
|---|---|
| `/`, `/feed` | Public feed (server/prerendered HTML for crawlers — see §5) |
| `/post/<uuid>` | Redirects to `/auth?reason=auth_required&from=/post/<uuid>` |
| `/profile/<uuid>` | Redirects to `/auth?reason=auth_required&from=/profile/<uuid>` |
| `/auth` | "Connexion · B-Verte" screen with tagline above |

So: feed cards are public teaser content, but opening a post or a profile
requires an account (deep links force signup/login).

## 3. Feed card structure (from prerendered HTML)

Each item in the feed list is:

1. Author avatar (image, or initial-letter fallback e.g. "J", "N", "A")
2. Author display name → links to `/profile/<author-uuid>`
3. Relative time in French (`il y a 3 mois`, `il y a 4 mois`, …)
4. A `Vert` badge/tag on every card sampled
5. Post image (optional — at least one sampled post is text-only), whose
   alt text is the post caption
6. Caption text (often multi-line, hashtags like `#ClubRFIBeni`, external links)
7. Whole card links to `/post/<post-uuid>`

No like/comment/share counts were visible in the public prerendered HTML
(they may exist behind auth/JS — unverified).

### Content sample (first ~20 posts, chunks 0–2 of the prerender)

Authors seen: John, Roland BULAMBO, Nicole BAHATI, Benoît Kalonji,
Oscar NYAKASANE, Kikurusi Blair Sadji, Kasereka kaniki junior,
Chérubin NTALE, Apollinaire ME… KASINDI, Alain Pro (×4), Kwetu nature,
MUSA ABEMA, Elonga Buyimbi, … Posts dated 3–6 months before analysis.
Recurring themes: Club RFI environmental actions, *salongo* clean-ups in
Beni, orphans' school-kit action in Bukavu, plastic/microplastics
campaigns, Congo Basin forest defence.

## 4. Backend — Supabase (inferred from media URLs)

- Post images are served from Supabase Storage:
  `https://dlwxbcxbtklvpurgfoyo.supabase.co/storage/v1/object/sign/media/<author-uuid>/<file-uuid>.jpg|jpeg`
  → live project ref is **`dlwxbcxbtklvpurgfoyo`**, bucket **`media`**,
  private bucket using **signed URLs** (token TTL ≈ 1 h: `exp − iat = 3600`).
- Author UUIDs in storage paths match profile UUIDs → Supabase Auth user IDs.
- Implied schema (to confirm): `profiles(id = auth user id, display_name,
  avatar_path, …)`, `posts(id, author_id, body, media_path, category='Vert',
  created_at)`, plus presumably likes/comments/follows behind auth.

### Connector check (2026-12-30)

- **Supabase connector** (ON): only project visible is **`mabi`**
  (`pebfxixbavotdhkhekmg`, INACTIVE/paused — DB queries fail with
  "Database is possibly not accessible"). **This is not the live B-VERTE
  project** (`dlwxbcxbtklvpurgfoyo`). The live backend is not reachable
  through the connector.
- **Vercel connector** (ON): **0 projects** in the connected account —
  the live site is not deployed from that Vercel account.

## 5. Frontend / hosting fingerprints

- SPA shell (`__l5e/assets-v1/…` asset path) with Open Graph image hosted on
  `storage.googleapis.com/gpt-engineer-file-uploads/…` → generated/published
  via a GPT-Engineer/Lovable-style pipeline; typical stack for that lineage
  is **React + Vite + TypeScript + Tailwind (+ shadcn/ui)** — *inferred,
  not confirmed from source*.
- The prerender seen by fetchers is **flaky**: sometimes the full feed HTML,
  sometimes only the PWA-install shell. Suggests bot-detection/prerender
  caching rather than true SSR.
- Direct `curl` from this sandbox is blocked (outbound only to GitHub/npm/
  PyPI), so JS/CSS bundles could not be downloaded or audited here.

## 6. Issues spotted on the live feed

1. **Broken avatars**: many authors render an image whose alt is
   `Object not found` (missing avatar object in Storage) instead of the
   initial-letter fallback used for others.
2. **Signed-URL expiry vs public feed**: media tokens last ~1 h, so cached
   prerendered feed pages will show dead images unless re-signed — a
   structural tension with a public/SEO feed.
3. **Auth-gated shares**: public cards link to `/post/…` and `/profile/…`,
   which immediately bounce logged-out visitors to `/auth`.
4. **No source of truth**: no code, schema, migrations, or env config in
   GitHub — the repo is a placeholder created the same day as this analysis.

## 7. What "clone" can and cannot mean here

| Option | Feasible? | Notes |
|---|---|---|
| Copy the original source code | ❌ | No source repo exists/linked; site is a compiled SPA |
| Connect to the live Supabase backend | ❌ (for now) | Live ref `dlwxbcxbtklvpurgfoyo…` ≠ connected project `mabi` (paused); would need that project's URL + anon key from its owner |
| **Rebuild an equivalent app** | ✅ | Recreate UI/routes + fresh Supabase schema, seed with demo data (not real users' posts) |
| Scrape/republish live posts & photos | ⚠️ avoid | User-generated content of real people; rebuild should use placeholder/demo content unless written permission exists |

## 8. Proposed rebuild (pending go-ahead)

1. **Frontend**: Vite + React + TS + Tailwind, FR UI, PWA manifest +
   install prompt (mirroring observed behaviour), green "Vert" branding.
   Routes: `/` → `/feed`, `/post/:id`, `/profile/:id`, `/auth`.
2. **Feed**: card = avatar w/ initial fallback (fixing issue 1), name,
   relative time (`il y a …`), `Vert` badge, media, caption, link to post.
3. **Backend**: new Supabase project — Auth (email), `profiles` + `posts`
   tables with RLS (public read of feed, owner-only write), private
   `media` bucket with signed URLs *or* public bucket if the feed stays
   public (decision needed), storage paths `<user-id>/<file>`.
4. **Deploy**: Vercel via connector (currently empty account) or GitHub
   Pages; custom domain `b-verte.com` only with DNS control.
5. Seed with fictional demo posts in French on the same themes — no real
   users' content carried over.

## 9. Open decisions before cloning

1. Scope: UI-only replica with mock data, or full rebuild with its own
   Supabase backend?
2. Stack: Vite SPA (closest to original) vs Next.js (real SSR feed)?
3. Media privacy: private bucket + signed URLs (like live) or public bucket?
4. Do we have access/permission for the live Supabase project
   `dlwxbcxbtklvpurgfoyo`, or should the clone start its own backend?
