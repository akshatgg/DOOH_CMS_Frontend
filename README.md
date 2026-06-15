# Mark AI — Web CMS

Admin dashboard for **Mark AI** digital signage. Operators log in to manage
screens, book ad campaigns, manage users and API keys, and view proof-of-play
reports.

It is a thin client over the existing **`markai-signage-api`** (FastAPI). All
data lives in the backend; this app only renders and mutates it.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 (CSS-based theme via `@theme` in `src/app/globals.css`, no `tailwind.config.js`)
- `lucide-react` for icons
- Typed `fetch` API client (`src/lib/api.ts`) — no other runtime deps

## Prerequisites

The backend must be running and reachable:

```
markai-signage-api  ->  http://localhost:8000
```

## Setup

```bash
npm install
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_BASE_URL if not :8000
npm run dev
```

Open http://localhost:3001.

### Seeded login

```
username: superadmin
password: Admin@123
```

(There is **no sign-up** — additional users are created from the Users page by a
superadmin/admin.)

## Roles

| Capability                         | superadmin | admin                    | user |
| ---------------------------------- | ---------- | ------------------------ | ---- |
| Dashboard, Screens, Bookings (view)| yes        | yes                      | yes  |
| Create bookings / content          | yes        | yes                      | no   |
| Users page                         | yes        | yes (cannot add superadmin / toggle API-key perm) | no |
| Delete users                       | yes        | no                       | no   |
| API Keys page                      | yes        | only if `can_manage_api_keys` | no |

View-only `user` accounts never see create/edit controls.

## Environment

| Variable                   | Default                 | Description          |
| -------------------------- | ----------------------- | -------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Backend base URL.    |

The client calls `${NEXT_PUBLIC_API_BASE_URL}/api/cms/...` and sends the JWT as
a `Bearer` token. A `401` clears the session and redirects to `/login`.

## Pages → endpoints

| Page                 | Endpoint(s)                                                        |
| -------------------- | ------------------------------------------------------------------ |
| `/login`             | `POST /api/cms/auth/login`, `GET /api/cms/auth/me`                 |
| `/` (dashboard)      | `GET /api/cms/dashboard/stats`, `/cms/screens`, `/cms/bookings`    |
| `/screens`           | `GET /api/cms/screens`                                             |
| `/screens/[id]`      | `GET /api/cms/screens` + `GET /api/cms/screens/{id}/proof-of-play` |
| `/bookings`          | `GET /api/cms/bookings`                                            |
| `/bookings/[id]`     | `GET /api/cms/bookings/{id}`, `PATCH /api/cms/bookings/{id}`       |
| `/bookings/new`      | `GET /cms/screens`, `GET /cms/content`, `POST /api/cms/bookings`   |
| `/content`           | `GET` / `POST /api/cms/content`                                    |
| `/users`             | `GET` / `POST` / `PATCH` / `DELETE /api/cms/users`                 |
| `/api-keys`          | `GET` / `POST` / `DELETE /api/cms/api-keys`                        |

## Booking schedule types

The `/bookings/new` form supports five modes and converts them to the backend
payload (date+`HH:MM` → ISO, `HH:MM` → minute-of-day, day chips → CSV `Mon=0`):

- **Continuous** — date range, optional daily time window.
- **Hourly** — date range + optional daily window.
- **Specific time** — date range + required daily window + optional days-of-week.
- **N times / day** — date range + required `target_plays_per_day`.
- **Custom** — full control of every field.

`min_display_seconds` applies to image/poster ads only (ignored for video;
images default to 5s when blank).

## Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm run start      # serve the build
npm run typecheck  # tsc --noEmit
```
