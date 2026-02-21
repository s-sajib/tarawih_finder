# CLAUDE.md — Agent Rules for Tarawih Finder

## Project Overview

Tarawih Finder (তারাবীহ ফাইন্ডার) is a community-driven, map-based web app for discovering mosques that host Tarawih prayers during Ramadan in Bangladesh. Users can find nearby mosques offering Surah Tarawih or Khatam Tarawih, submit new mosques with photos, and share listings on social media. The app is mobile-first, bilingual (Bangla default + English), and designed to ship as an MVP within 3 days.

**Two types of Tarawih:**

- **Surah Tarawih (সূরা তারাবীহ):** Only selected Surahs are recited
- **Khatam Tarawih (খতম তারাবীহ):** Full Quran recited over ~27 nights

## Tech Stack

| Layer             | Technology                                                          |
| ----------------- | ------------------------------------------------------------------- |
| Framework         | Next.js 14+ (App Router, TypeScript, strict mode)                   |
| Styling           | Tailwind CSS + shadcn/ui                                            |
| Animation         | Framer Motion (minimal — page transitions, modals only)             |
| Maps              | Leaflet + react-leaflet (OpenStreetMap tiles)                       |
| Database          | Supabase (PostgreSQL + PostGIS via cube + earthdistance extensions) |
| Image Storage     | Cloudinary (unsigned upload preset, client-side compression)        |
| Image Compression | browser-image-compression (client-side, before upload)              |
| i18n              | next-intl (Bangla default, English toggle)                          |
| Anti-Spam         | Cloudflare Turnstile (on submission form)                           |
| Deployment        | Vercel                                                              |
| Package Manager   | pnpm — never use npm or yarn                                        |

## Project Structure

```
src/
├── app/
│   └── [locale]/
│       ├── layout.tsx              # Root layout with locale + font providers
│       ├── page.tsx                # Home — map + list + filters
│       ├── add/
│       │   └── page.tsx            # Add mosque form
│       ├── mosque/
│       │   └── [id]/
│       │       └── page.tsx        # Mosque detail (SSR for OG meta tags)
│       └── about/
│           └── page.tsx            # About / vision page
├── components/
│   ├── map/
│   │   ├── MosqueMap.tsx           # Main Leaflet map (dynamic import, ssr: false)
│   │   ├── MosqueMarker.tsx        # Individual marker with popup
│   │   └── LocationPicker.tsx      # Map for /add page (pin drop + drag)
│   ├── mosque/
│   │   ├── MosqueCard.tsx          # List item card
│   │   ├── MosqueList.tsx          # Scrollable list of cards
│   │   ├── MosqueDetail.tsx        # Full detail view
│   │   ├── MosqueFilters.tsx       # Type filter pills + area dropdown
│   │   └── ShareButtons.tsx        # WhatsApp, Facebook, Copy link
│   ├── forms/
│   │   ├── AddMosqueForm.tsx       # Main submission form
│   │   ├── ImageUpload.tsx         # Photo upload with compression + Cloudinary
│   │   └── DuplicateWarning.tsx    # Nearby mosque warning banner
│   ├── layout/
│   │   ├── Header.tsx              # App bar with logo + language toggle
│   │   ├── Footer.tsx              # Minimal footer
│   │   ├── LanguageToggle.tsx      # BN/EN switch
│   │   └── FloatingAddButton.tsx   # FAB → navigates to /add
│   └── ui/                         # shadcn/ui primitives
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser Supabase client
│   │   └── server.ts               # Server Supabase client (for SSR pages)
│   ├── cloudinary.ts               # Upload helper (unsigned preset)
│   ├── compression.ts              # browser-image-compression wrapper
│   ├── utils.ts                    # cn() helper, formatters
│   └── types.ts                    # Shared TypeScript types/interfaces
├── hooks/
│   ├── useGeolocation.ts           # Browser geolocation hook
│   ├── useMosques.ts               # Fetch & filter mosques
│   └── useNearbyCheck.ts           # Duplicate detection on /add
├── messages/
│   ├── bn.json                     # Bangla translations (DEFAULT)
│   └── en.json                     # English translations
└── constants/
    └── index.ts                    # Default coords, filter options, areas list
```

### Where code goes

- **Page routes** → `app/[locale]/` — keep them thin, delegate to components.
- **Reusable components** → `components/` organized by domain (map, mosque, forms, layout).
- **Data fetching / API logic** → `hooks/` or `lib/supabase/`.
- **Utilities and configs** → `lib/`.
- **Translations** → `messages/bn.json` and `messages/en.json`.
- **Before creating a new component or hook, check if one already exists.**

## Database

### Supabase Extensions (must be enabled manually)

- `cube`
- `earthdistance`

### Table: `mosques`

```sql
create table mosques (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  name_bn text,
  address text not null,
  area text not null,
  city text not null default 'Dhaka',
  latitude float8 not null,
  longitude float8 not null,
  tarawih_type text not null check (tarawih_type in ('surah', 'khatam', 'both')),
  qari_name text,
  notes text,
  photo_url text,
  submitted_by text,
  contact_number text,
  is_approved boolean default true,
  created_at timestamptz default now()
);
```

### RLS Policies

```sql
alter table mosques enable row level security;

-- Public read (approved only)
create policy "Anyone can view approved mosques"
  on mosques for select using (is_approved = true);

-- Public insert (community submissions)
create policy "Anyone can submit a mosque"
  on mosques for insert with check (true);

-- No public update/delete — admin only via Supabase dashboard
```

### SQL Functions

```sql
-- Nearby mosques with optional type filter
create or replace function nearby_mosques(
  lat float8, lng float8, radius_km float8 default 10, filter_type text default null
) returns setof mosques as $$
  select * from mosques
  where is_approved = true
  and (filter_type is null or tarawih_type = filter_type or tarawih_type = 'both')
  and earth_distance(ll_to_earth(lat, lng), ll_to_earth(latitude, longitude)) < radius_km * 1000
  order by earth_distance(ll_to_earth(lat, lng), ll_to_earth(latitude, longitude));
$$ language sql;

-- Duplicate detection (200m radius)
create or replace function nearby_duplicate_check(
  lat float8, lng float8, radius_meters float8 default 200
) returns setof mosques as $$
  select * from mosques
  where is_approved = true
  and earth_distance(ll_to_earth(lat, lng), ll_to_earth(latitude, longitude)) < radius_meters
  order by earth_distance(ll_to_earth(lat, lng), ll_to_earth(latitude, longitude));
$$ language sql;
```

## Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=

# Cloudflare Turnstile
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=              # Server-side only — verify in API route

# App
NEXT_PUBLIC_APP_URL=               # e.g., https://tarawih-finder.vercel.app
NEXT_PUBLIC_DEFAULT_LAT=23.8103    # Dhaka
NEXT_PUBLIC_DEFAULT_LNG=90.4125    # Dhaka
```

## Commands

```bash
pnpm dev          # Dev server (Turbopack)
pnpm build        # Production build
pnpm lint         # ESLint
pnpm typecheck    # tsc --noEmit
```

## Workflow

1. Read the codebase and understand the problem before writing any code.
2. Write a plan to `tasks/todo.md` with checkable todo items.
3. **Stop and wait for approval before writing code.**
4. Work through items one at a time, checking them off.
5. After each task, give a one-line summary of what changed.
6. After all tasks, add a review section to `tasks/todo.md` summarizing changes.

## Validation — Run After Every Change

```bash
pnpm lint
pnpm typecheck
```

Fix errors before moving on. Do not leave broken code.

## Code Style

### Imports

- **Absolute imports (`@/`)** for anything crossing directories.
- **Relative imports (`./`)** only for same-directory siblings.
- `import { Button } from "@/components/ui/button"` — correct
- `import { MosqueCard } from "./MosqueCard"` — correct (sibling)
- `import { MosqueCard } from "../../components/mosque/MosqueCard"` — never

### TypeScript

- Strict mode. No `any` unless unavoidable (add `// TODO: type properly` comment).
- Define interfaces for all props, API responses, state shapes.
- Prefer `interface` for objects, `type` for unions/intersections.

### Components

- Functional components only. Named exports.
- Default export only for `page.tsx` and `layout.tsx`.
- Keep under ~150 lines — split if larger.

### Leaflet — Critical SSR Rule

Leaflet does NOT work with SSR. **Always** dynamic import map components:

```tsx
import dynamic from "next/dynamic";
const MosqueMap = dynamic(() => import("@/components/map/MosqueMap"), {
  ssr: false,
});
```

Never directly import Leaflet or react-leaflet in a server component or at module top-level of a shared component.

### Styling

- Tailwind utility classes only. No inline styles. No CSS modules.
- `cn()` helper from `@/lib/utils` for conditional classes.
- shadcn/ui as base — customize via Tailwind, don't fork.
- Framer Motion for animations — **only** page transitions and modal open/close. No staggered lists, no parallax, no bouncing markers.

### i18n

- All user-facing strings must go through `next-intl` translation files.
- Bangla (`bn`) is the default locale.
- Translation keys: use flat, descriptive keys like `"home.filter.all"`, `"add.form.mosqueName"`.
- User-submitted content (mosque names, notes) is stored as-is — not translated.

### Image Upload Flow

1. User selects image.
2. Client compresses via `browser-image-compression` (max 1200px, quality 0.7, target < 500kb).
3. Upload directly to Cloudinary (unsigned preset). **Never** route through API routes.
4. Store returned `secure_url` in Supabase `photo_url` field.
5. Display using Cloudinary URL transformations (e.g., `w_400,h_300,c_fill` for thumbnails).

### Anti-Spam (Cloudflare Turnstile)

- Turnstile widget rendered on `/add` page.
- On form submit, send Turnstile token to a Next.js API route.
- API route verifies token with Cloudflare (`TURNSTILE_SECRET_KEY`) before inserting to Supabase.
- **Never** insert directly from client to Supabase on the add form — always go through the API route for Turnstile verification.

### OG Meta Tags (Social Sharing)

- `/mosque/[id]` **must** be server-side rendered.
- Use Next.js `generateMetadata()` to set OG tags dynamically per mosque.
- Required tags: `og:title`, `og:description`, `og:image`, `og:url`.
- Test with Facebook Sharing Debugger after deploy.

### Error Handling

- Handle loading, error, and empty states in every component that fetches data.
- Toast notifications (sonner) for user-facing errors and success messages.
- Graceful fallback if geolocation is denied — default to Dhaka center.

## Map Conventions

- **Default center:** Dhaka (23.8103, 90.4125), zoom 12.
- **Marker colors:** Green = Khatam, Blue = Surah, Purple = Both.
- **Clustering:** Use `react-leaflet-cluster` if markers overlap.
- **"Use my location" button:** Centers map on user + sorts list by nearest.
- **LocationPicker (on /add):** Supports "Use my location" + tap-to-drop-pin + draggable marker.

## Design Guidelines

- **Mobile-first.** Design for 360px minimum width. 95%+ users are on phones.
- **Color system:** Deep green primary (Islamic/mosque association). Light/warm white background.
- **Responsive breakpoints:** Mobile (360-768px), Tablet (768-1024px), Desktop (1024px+ split view: map left, list right).
- **Tap targets:** Minimum 44px.
- **Performance:** Lazy load map, compress images client-side, use Next.js server components where possible.

## Pages

| Route          | Rendering                         | Purpose                                                        |
| -------------- | --------------------------------- | -------------------------------------------------------------- |
| `/`            | Client (map) + Server (list data) | Map + mosque list + filters                                    |
| `/add`         | Client                            | Submission form + Turnstile + photo upload + duplicate warning |
| `/mosque/[id]` | **SSR (required for OG tags)**    | Detail + share buttons + directions                            |
| `/about`       | Static                            | Vision, story, CTA                                             |

## Out of Scope — Do NOT Build

- User authentication / accounts
- Rating / review system
- Audio clips of Qari recitation
- Admin dashboard (use Supabase dashboard directly)
- Push notifications
- Native mobile app
- Multi-photo upload (single photo only)
- Full-text search
- Favorites / bookmarks
- Comment system
- Prayer time integration
- Social features

## Principles

1. **Ship fast, iterate later.** This is a Ramadan MVP — every hour spent on polish is an hour not spent getting mosques listed.
2. **Mobile-first is non-negotiable.** If it doesn't work on a cheap Android phone on 3G, it doesn't work.
3. **Shareability is the product.** If the `/mosque/[id]` page doesn't generate beautiful WhatsApp/Facebook previews, the app won't spread.
4. **Simplicity over cleverness.** One table. One photo. No auth. No ratings. Solve the problem, nothing more.
5. **Bangla first.** Default locale is `bn`. Every string must have a Bangla translation.
6. **Type safety is non-negotiable.** Fix TypeScript errors — don't suppress them.
7. **No dead code.** If you replace something, delete the old code.
8. **Read before you write.** Follow existing patterns. Consistency beats preference.
