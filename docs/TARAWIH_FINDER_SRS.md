# Tarawih Finder — Project Specification

## Project Overview

**App Name:** Tarawih Finder (তারাবীহ ফাইন্ডার)
**Tagline:** Find the best Tarawih experience near you.
**Type:** Mobile-first responsive web application (PWA-ready)
**Timeline:** MVP in 3 days (Ramadan 2026 is live — every day counts)
**Target Audience:** Muslims in Bangladesh looking for quality Tarawih prayer experiences during Ramadan

### Problem Statement

During Ramadan, many Muslims want to attend Tarawih prayers — specifically Khatam Tarawih (full Quran recitation over ~27 nights) — at mosques with beautiful, meaningful recitation. Currently, there is no centralized way to discover which mosques offer Surah Tarawih vs. Khatam Tarawih, or to assess the quality of recitation. People rely on word-of-mouth, driving across cities to find the right mosque.

### Solution

A community-driven, map-based web app where users can discover, submit, and share mosques that host Tarawih prayers during Ramadan. The app shows mosque locations on a map, allows filtering by Tarawih type, and helps users find the nearest quality Tarawih experience.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14+ (App Router) |
| Styling | Tailwind CSS + Shadcn/UI |
| Animation | Framer Motion (minimal — page transitions, modals only) |
| Maps | Leaflet + react-leaflet (OpenStreetMap tiles) |
| Database | Supabase (PostgreSQL + PostGIS extensions) |
| Image Storage | Cloudinary (unsigned upload preset, client-side compression) |
| i18n | next-intl (Bangla default, English toggle) |
| Deployment | Vercel |
| Image Compression | browser-image-compression (client-side, before upload) |

---

## Database Schema

### Supabase Setup Requirements

**Extensions to enable:**
- `cube`
- `earthdistance`

### Table: `mosques`

```sql
create table mosques (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  name_bn text, -- Bangla name
  address text not null,
  area text not null, -- neighborhood/thana (e.g., "Mirpur", "Dhanmondi")
  city text not null default 'Dhaka',
  latitude float8 not null,
  longitude float8 not null,
  tarawih_type text not null check (tarawih_type in ('surah', 'khatam', 'both')),
  qari_name text,
  notes text, -- e.g., "beautiful recitation", "finishes by 10pm", "parking available"
  photo_url text, -- Cloudinary URL
  submitted_by text, -- just a name, no auth
  contact_number text,
  is_approved boolean default true,
  created_at timestamptz default now()
);
```

### RLS (Row Level Security) Policies

```sql
-- Enable RLS
alter table mosques enable row level security;

-- Public read access
create policy "Anyone can view approved mosques"
  on mosques for select
  using (is_approved = true);

-- Public insert access (community submissions)
create policy "Anyone can submit a mosque"
  on mosques for insert
  with check (true);

-- No public update/delete (admin only via Supabase dashboard)
```

### Geo Query Function

```sql
create or replace function nearby_mosques(
  lat float8,
  lng float8,
  radius_km float8 default 10,
  filter_type text default null
)
returns setof mosques as $$
  select * from mosques
  where is_approved = true
  and (filter_type is null or tarawih_type = filter_type or tarawih_type = 'both')
  and earth_distance(
    ll_to_earth(lat, lng),
    ll_to_earth(latitude, longitude)
  ) < radius_km * 1000
  order by earth_distance(
    ll_to_earth(lat, lng),
    ll_to_earth(latitude, longitude)
  );
$$ language sql;
```

### Duplicate Detection Query (for /add page)

```sql
create or replace function nearby_duplicate_check(
  lat float8,
  lng float8,
  radius_meters float8 default 200
)
returns setof mosques as $$
  select * from mosques
  where is_approved = true
  and earth_distance(
    ll_to_earth(lat, lng),
    ll_to_earth(latitude, longitude)
  ) < radius_meters
  order by earth_distance(
    ll_to_earth(lat, lng),
    ll_to_earth(latitude, longitude)
  );
$$ language sql;
```

---

## Pages & Routes

### 1. Home Page — `/`

**Purpose:** The main app screen. Map + mosque list with filters.

**Layout (mobile-first, 360px+ base):**
- **Top bar:** App logo/name + language toggle (BN/EN) + "Add Mosque" button
- **Filter bar:** Tarawih type pills (All / Surah / Khatam) + Area dropdown
- **Map section:** Leaflet map taking ~50% of viewport
  - Markers colored by type: Green for Khatam, Blue for Surah, Purple for Both
  - Clicking marker shows mini popup with mosque name + type + "View Details" link
  - "Use my location" button to center map on user
  - Default center: Dhaka (23.8103, 90.4125)
- **List section:** Below map, scrollable list of mosques sorted by nearest first
  - Each card shows: Name, Area, Tarawih type badge, distance (if location available), photo thumbnail (if available)
  - Clicking card navigates to `/mosque/[id]`
- **Floating Action Button:** "মসজিদ যোগ করুন / Add Mosque" → navigates to `/add`

**Data fetching:**
- On load: Fetch all mosques (or nearby if location permission granted)
- On filter change: Re-query with type filter
- On area select: Filter client-side or re-query

### 2. Add Mosque Page — `/add`

**Purpose:** Community submission form for adding new mosques.

**Form fields:**
| Field | Type | Required | Notes |
|---|---|---|---|
| Mosque Name | text input | Yes | |
| Mosque Name (Bangla) | text input | No | |
| Address | text input | Yes | |
| Area/Neighborhood | dropdown/text | Yes | Common areas pre-populated |
| City | dropdown | Yes | Default: Dhaka. Options: Major BD cities |
| Location | map pin | Yes | Leaflet map with: (1) "Use my current location" button, (2) Tap to drop pin, (3) Draggable marker for adjustment |
| Tarawih Type | radio/select | Yes | Surah / Khatam / Both |
| Qari Name | text input | No | |
| Notes | textarea | No | Placeholder: "Recitation quality, timing, parking, etc." |
| Mosque Photo | image upload | No | Single photo, compressed client-side before Cloudinary upload |
| Your Name | text input | No | Who submitted this |
| Contact Number | text input | No | Mosque contact |

**Duplicate detection:**
- When user drops a pin or selects location, query `nearby_duplicate_check(lat, lng, 200)`
- If results found, show warning banner: "এই এলাকায় ইতিমধ্যে এই মসজিদগুলো আছে" (These mosques already exist nearby) with list of nearby mosque names
- User can still proceed (it might be a genuinely different mosque nearby)

**Photo upload flow:**
1. User selects image
2. Client-side compression: max width 1200px, quality 0.7, target < 500kb using `browser-image-compression`
3. Upload directly to Cloudinary via unsigned upload preset (NO server-side routing)
4. Receive Cloudinary URL
5. Save URL with mosque data to Supabase

**On submit:** Insert to Supabase → show success message → redirect to home or mosque detail page

### 3. Mosque Detail Page — `/mosque/[id]`

**Purpose:** Individual mosque page. Optimized for sharing on social media.

**Content:**
- Mosque photo (hero, if available, fallback to placeholder/default image)
- Mosque name (BN + EN)
- Tarawih type badge
- Qari name (if available)
- Address + Area
- Notes
- Mini Leaflet map showing location with single marker
- "Get Directions" button → opens Google Maps with lat/lng
- Share buttons: WhatsApp, Facebook, Copy Link
- Contact number (if available, with click-to-call)

**Critical — OG Meta Tags (for social sharing):**
```
og:title → "{Mosque Name} — Tarawih Finder"
og:description → "{Tarawih Type} Tarawih at {Area}, {City} | {Qari Name if available}"
og:image → Mosque photo URL or default OG image
og:url → Full URL
```

This page MUST be server-side rendered for OG tags to work when shared on Facebook/WhatsApp. Use Next.js `generateMetadata` in the page.

### 4. About Page — `/about`

**Purpose:** Share the vision, build trust, encourage contributions.

**Content (emotional, not corporate):**
- Why this app was built — the personal story of struggling to find good Tarawih
- What Surah vs Khatam Tarawih means (brief explanation)
- How to contribute (add mosques, share with friends)
- Credit/attribution
- Contact info or social links

**Tone:** Personal, sincere, community-focused. This page will be screenshotted and shared — make it worth sharing.

---

## Internationalization (i18n)

**Library:** `next-intl` with Next.js App Router

**Supported Locales:**
- `bn` (Bangla) — **DEFAULT**
- `en` (English)

**Language toggle:** Visible in the top bar on all pages. Simple BN/EN switch.

**What gets translated:**
- All UI labels, buttons, placeholders, filter options, error messages, success messages
- About page content
- Tarawih type labels ("সূরা তারাবীহ" / "খতম তারাবীহ" / "উভয়")
- Meta descriptions for SEO

**What stays as-is:**
- User-submitted mosque data (stored as entered, could be mixed BN/EN)
- Mosque names, addresses, notes — these are user-generated content

**Translation file structure:**
```
/messages
  /bn.json
  /en.json
```

---

## Image Handling (Cloudinary)

**Setup:**
- Cloudinary account with unsigned upload preset
- Upload preset configured: folder = "tarawih-finder", allowed formats = jpg/png/webp

**Client-side compression (before upload):**
```
Using browser-image-compression:
- maxWidthOrHeight: 1200
- maxSizeMB: 0.5
- useWebWorker: true
- fileType: 'image/jpeg'
```

**Cloudinary upload:**
- Direct client-to-Cloudinary upload (no server involvement)
- Use unsigned upload preset
- Store returned `secure_url` in Supabase `photo_url` field

**Display:**
- Use Cloudinary URL transformations for thumbnails in list view (e.g., `w_400,h_300,c_fill`)
- Full image on detail page

---

## UI/UX Guidelines

### Design Principles
1. **Mobile-first:** 95%+ users will be on phones. Design for 360px minimum.
2. **Fast:** Minimal JS, lazy load map, compress images. Bangladeshi mobile data is slow.
3. **Shareable:** Every mosque detail page must generate beautiful link previews.
4. **Accessible:** Large tap targets (min 44px), readable fonts, good contrast.

### Color System (Suggestion)
- **Primary:** Deep green (Islamic association, mosque theme)
- **Khatam badge:** Green
- **Surah badge:** Blue
- **Both badge:** Purple
- **Background:** Light/warm white
- **Text:** Dark gray/black

### Map Markers
- Custom markers or colored circles
- Green = Khatam, Blue = Surah, Purple = Both
- Cluster markers if too many in one area (use `react-leaflet-cluster`)

### Animations (Framer Motion — MINIMAL)
- Page transitions: subtle fade/slide
- Modal/sheet open-close for mosque details on mobile
- Card hover effects (desktop only)
- **DO NOT** animate: list items staggering, map markers bouncing, parallax, scroll-triggered animations

### Responsive Breakpoints
- Mobile: 360px - 768px (primary target)
- Tablet: 768px - 1024px
- Desktop: 1024px+ (map takes left side, list takes right side — split view)

---

## Component Structure

```
/src
├── app/
│   ├── [locale]/
│   │   ├── layout.tsx          -- Root layout with locale provider
│   │   ├── page.tsx            -- Home (map + list)
│   │   ├── add/
│   │   │   └── page.tsx        -- Add mosque form
│   │   ├── mosque/
│   │   │   └── [id]/
│   │   │       └── page.tsx    -- Mosque detail (SSR for OG tags)
│   │   └── about/
│   │       └── page.tsx        -- About page
│   └── api/                    -- API routes if needed
├── components/
│   ├── map/
│   │   ├── MosqueMap.tsx       -- Main Leaflet map component
│   │   ├── MosqueMarker.tsx    -- Individual marker with popup
│   │   └── LocationPicker.tsx  -- Map for /add page (pin drop)
│   ├── mosque/
│   │   ├── MosqueCard.tsx      -- List item card
│   │   ├── MosqueList.tsx      -- Scrollable list of cards
│   │   ├── MosqueDetail.tsx    -- Full detail view
│   │   ├── MosqueFilters.tsx   -- Type filter pills + area dropdown
│   │   └── ShareButtons.tsx    -- WhatsApp, Facebook, Copy link
│   ├── forms/
│   │   ├── AddMosqueForm.tsx   -- Main submission form
│   │   ├── ImageUpload.tsx     -- Photo upload with compression + Cloudinary
│   │   └── DuplicateWarning.tsx -- Nearby mosque warning banner
│   ├── layout/
│   │   ├── Header.tsx          -- App bar with logo + language toggle
│   │   ├── Footer.tsx          -- Minimal footer
│   │   ├── LanguageToggle.tsx  -- BN/EN switch
│   │   └── FloatingAddButton.tsx
│   └── ui/                     -- Shadcn components
├── lib/
│   ├── supabase.ts             -- Supabase client init
│   ├── cloudinary.ts           -- Upload helper
│   ├── compression.ts          -- Image compression wrapper
│   └── types.ts                -- TypeScript types/interfaces
├── messages/
│   ├── bn.json                 -- Bangla translations
│   └── en.json                 -- English translations
└── hooks/
    ├── useGeolocation.ts       -- Browser geolocation hook
    ├── useMosques.ts           -- Fetch & filter mosques
    └── useNearbyCheck.ts       -- Duplicate detection on /add
```

---

## Key Technical Notes

### Leaflet SSR Issue
Leaflet does NOT work with SSR. Always dynamic import map components:
```tsx
const MosqueMap = dynamic(() => import('@/components/map/MosqueMap'), { ssr: false });
```

### Supabase Client
- Use `@supabase/supabase-js` v2
- Create browser client for client components
- Create server client for server components (mosque detail page SSR)
- Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Cloudinary
- Environment variables: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
- Upload directly from client, never through API routes

### Performance Priorities
1. Lazy load the map component
2. Use Next.js Image component for mosque photos with Cloudinary loader
3. Minimize client-side JS — use server components where possible
4. Consider loading mosque list data via server component, map via client component

---

## Build Priority Order

### Phase 1: Foundation (Day 1)
1. Next.js project setup with App Router
2. Tailwind + Shadcn initialization
3. Supabase project: create table, enable extensions, set RLS policies, create SQL functions
4. Cloudinary: create unsigned upload preset
5. i18n setup with next-intl (BN + EN base files)
6. `/add` page — complete submission form with map pin drop, photo upload, duplicate check
7. **SEED 10-15 MOSQUES MANUALLY**

### Phase 2: Core Product (Day 2)
8. `/` Home page — Leaflet map with colored markers
9. Mosque list view below map
10. Filter by Tarawih type
11. "Use my location" → center map + sort by nearest
12. Area/neighborhood filter
13. Mosque card component with type badges

### Phase 3: Shareability (Day 3)
14. `/mosque/[id]` — SSR detail page with full OG meta tags
15. Share buttons (WhatsApp, Facebook, Copy Link)
16. "Get Directions" → Google Maps deep link
17. `/about` page
18. Floating "Add Mosque" button on home page
19. Final polish: responsive check, loading states, error states
20. Deploy to Vercel, test OG tags with Facebook debugger

### Post-Launch (Ongoing during Ramadan)
- Monitor Supabase dashboard for spam/duplicates
- Share on Facebook groups, WhatsApp
- Collect feedback, iterate if critical bugs found
- Add area dropdown options based on real submissions

---

## Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=

# App
NEXT_PUBLIC_APP_URL=           # For OG tags, e.g., https://tarawih-finder.vercel.app
NEXT_PUBLIC_DEFAULT_LAT=23.8103  # Dhaka
NEXT_PUBLIC_DEFAULT_LNG=90.4125  # Dhaka
```

---

## Out of Scope (NOT for this MVP)

- User authentication / accounts
- Rating / review system
- Audio clips of Qari recitation
- Admin dashboard (use Supabase dashboard)
- Push notifications
- Native mobile app
- Multi-photo upload (single photo only)
- Advanced search / full-text search
- Favorites / bookmarks
- Comment system
- Prayer time integration
- Social features

---

## Success Metric

The app is successful if, by the end of Ramadan 2026:
- 50+ mosques are listed
- The link has been shared 100+ times on social media
- At least 5 mosques were submitted by users (not seeded by us)

Everything else is a bonus.
