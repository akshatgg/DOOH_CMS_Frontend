# markai-Web-cms — CLAUDE guide

The **Next.js admin dashboard (CMS)** for Mark AI DOOH signage. It talks to
`markai-signage-api`. See the root `../CLAUDE.md` for the big picture.

## WHY this exists (read this first)
The APK plays ads and the backend stores everything — but a **human needs a screen to
actually run the business**. This CMS is that control panel:
- **Book ad campaigns** onto specific screens with fully custom timing (continuous for N
  days, hourly, a specific time/day, N-times-per-day, or custom).
- **See the screen fleet** live — which screens are online, what they're playing, their
  full device info.
- **Manage people** — create admin/user accounts (no public signup); control who can do what.
- **Expose the API** to outside partners — mint API keys (id + secret + prefix) so third
  parties can book programmatically via `/api/ext/*`.
- **View reports** — proof-of-play (how many times each ad ran) for billing advertisers.

Think of it as Mark AI's own version of a signage CMS (the reference the user pointed to
was ScreenOx's CMS at saas.screenox.in), themed on the Mark AI brand.

## FUTURE direction (important context)
Right now this CMS is a **standalone operator dashboard**. The plan is to **connect the
main Mark AI product** (the advertiser-facing site / `markai-frontend` and its booking
flow) **to this same backend + CMS** — so advertiser bookings made on the main Mark AI
site flow into these same `bookings`, screens, and proof-of-play. When building here,
keep the backend the single source of truth so that future integration is clean (this
CMS and the future main-app both just call `markai-signage-api`).

## How it fits
```
THIS CMS  → /api/cms/* (JWT) →  markai-signage-api  → schedule →  markai-player-apk on screens
                                         ↑ proof-of-play / live status flows back to the CMS
```

## Stack
Next.js (App Router) · React 19 · TypeScript · Tailwind CSS v4 (CSS `@theme`, no
config file) · lucide-react icons. Minimal deps on purpose. Brand: gradient logo
(blue→teal→green), primary `#3b82f6`. Logo at `public/mark-ai-logo.png` (copied from
`markai-frontend`).

## Run
```bash
npm install
npm run dev          # http://localhost:3001
```
Backend must be running on `:8000`. Login: **`superadmin` / `Admin@123`**.
Config: `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`); the api client
prepends `/api`, so it calls e.g. `/api/cms/screens`.

## Structure (`src/`)
- `lib/api.ts` — typed fetch client (injects Bearer token, 401 → logout/redirect,
  friendly "backend unreachable" error). `lib/types.ts` — types matching backend JSON.
  `lib/auth-store.ts` (localStorage), `lib/utils.ts` (schedule helpers: date+HH:MM→ISO,
  HH:MM→minute-of-day, days-of-week CSV Mon=0).
- `context/AuthContext.tsx` — auth + role helpers (`isSuperadmin`, `isAdminOrSuper`,
  `canManageApiKeys`).
- `components/` — Sidebar (role-filtered), Topbar, ui.tsx (Button/Card/Badge/Table/
  Modal/Input/Select/states), Toast, StatCard, PageHeader.
- `app/login/` and `app/(dashboard)/` with pages: `/`, `/screens` + `[id]`,
  `/bookings` + `[id]` + `/new`, `/content`, `/users`, `/api-keys`.

## Roles in the UI (must match backend)
- **superadmin**: everything (delete users, toggle `can_manage_api_keys`, API keys).
- **admin**: create admin/user (not superadmin), bookings/content; API Keys page only if
  own `can_manage_api_keys`.
- **user**: VIEW-ONLY — hide Content/Users/API-keys nav and all create/edit buttons.

## Conventions
- No signup anywhere — login only.
- Never put secrets in `NEXT_PUBLIC_*`. API-key secrets are shown ONCE on creation
  (copyable box) and never again — that's by design.
- Keep all business logic (scheduling, permissions) authoritative in the backend; the
  CMS just renders and calls it.
- Verified: `tsc --noEmit` + `npm run build` pass; `/login` renders branded.
