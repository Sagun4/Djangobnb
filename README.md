<div align="center">

# Airnest (DjangoBnB)

**A full-stack vacation rental marketplace built with Next.js 16, Django 6, Django Channels, Neon PostgreSQL, and Cloudinary.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-djangobnb--airnest.vercel.app-FF385C?style=for-the-badge&logo=vercel&logoColor=white)](https://djangobnb-airnest.vercel.app/)
[![CI](https://img.shields.io/github/actions/workflow/status/Sagun4/Djangobnb/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI)](https://github.com/Sagun4/Djangobnb/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-F7DF1E?style=for-the-badge)](./LICENSE)

[![Next.js](https://img.shields.io/badge/Next.js-16.2-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[![Django](https://img.shields.io/badge/Django-6.0-092E20?style=for-the-badge&logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/Django_REST-3.17-A30000?style=for-the-badge&logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-Serverless-00E599?style=for-the-badge&logo=postgresql&logoColor=0B1221)](https://neon.tech/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media_CDN-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)
[![Render](https://img.shields.io/badge/Render-ASGI_Backend-46E3B7?style=for-the-badge&logo=render&logoColor=0B1221)](https://render.com/)

[Live App](https://djangobnb-airnest.vercel.app/) · [Architecture](#architecture) · [Key Features](#key-features) · [API Reference](#api-and-websocket-reference) · [Local Setup](#local-development) · [Deployment](#production-deployment)

</div>

---

**Airnest (DjangoBnB)** is a full-stack Airbnb-inspired platform featuring property discovery, availability and date-overlap search, atomic server-validated reservations with cancellations, favorites, host and admin management dashboards, Google Sign-In/Sign-Up, profile customization, real-time 1-on-1 messaging, and live booking/message notifications.

It follows a decoupled full-stack architecture: a **Next.js 16 (App Router)** frontend hosted on **Vercel** paired with a **Django 6 + Django Channels (Daphne ASGI)** backend hosted on **Render**, backed by **Neon Serverless PostgreSQL** and **Cloudinary** for persistent, auto-optimized media delivery.

> [!NOTE]
> The backend runs on Render's free tier, so the first request after 15 minutes of inactivity may take ~30–50 seconds to cold-start.

---

## Table of Contents

- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Key Features](#key-features)
- [Frontend Routes](#frontend-routes)
- [API and WebSocket Reference](#api-and-websocket-reference)
- [Repository Structure](#repository-structure)
- [Local Development](#local-development)
- [Environment Variables](#environment-variables)
- [Testing and Verification](#testing-and-verification)
- [Production Deployment](#production-deployment)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

---

## Architecture

```mermaid
flowchart LR
    User["Browser Client"]

    subgraph Vercel["Vercel (sin1)"]
        Next["Next.js 16 App Router<br/>Streaming SSR, Server Actions,<br/>HTTP-only JWT Cookies, Google GSI"]
    end

    subgraph Render["Render (Singapore)"]
        Daphne["Django 6 + Daphne ASGI<br/>DRF REST API, SimpleJWT,<br/>Django Channels WebSockets, WhiteNoise"]
    end

    Neon[("Neon Serverless PostgreSQL<br/>Users, Properties, Reservations, Chat")]
    Cloudinary[("Cloudinary Storage & CDN<br/>Property Photos & User Avatars<br/>f_auto, q_auto, w_N")]
    Google["Google Identity Services<br/>OIDC ID Token Verification"]

    User -->|"HTTPS Pages & Actions"| Next
    User -->|"REST API (Bearer JWT)"| Daphne
    User <-->|"WSS (/ws/notifications/, /ws/{room}/)"| Daphne
    User -->|"Optimized Images"| Cloudinary
    User -.->|"OAuth Popup"| Google
    Next -->|"SSR Fetches & Token Refresh"| Daphne
    Daphne -->|"ORM + select_for_update()"| Neon
    Daphne -->|"Media Upload & Cleanup"| Cloudinary
    Daphne -.->|"google-auth Verification"| Google
```

### Design Highlights

- **HTTP-only JWT Sessions**: Next.js Server Actions (`djangobnb/app/lib/actions.ts`) store `session_access_token` (60 min), `session_refresh_token` (7 days), and `session_userid` in `httpOnly`, `SameSite=Lax` cookies, proactively refreshing tokens before expiry.
- **Transactional Bookings**: `POST /api/properties/<id>/book/` wraps date-overlap checks inside `transaction.atomic()` with `Property.objects.select_for_update()` to prevent race-condition double bookings (returning `409 Conflict` on overlap) and computes subtotal + 5% service fee strictly server-side.
- **Secured WebSockets**: `TokenAuthMiddleware` authenticates WebSocket handshakes via JWT query token; `ChatConsumer` enforces conversation membership (closing with `4001` if unauthenticated and `4003` if not a participant) and fans out live toasts via `NotificationConsumer`.
- **Automatic Image Optimization**: Uploaded listing images and avatars are persisted on Cloudinary in production and automatically rewritten on the frontend with `f_auto,q_auto,w_<width>,c_limit`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16.2 (App Router, Turbopack), React 19.2, TypeScript 5, Tailwind CSS v4 |
| **Client State & UI** | Zustand 5, `react-date-range`, `react-select`, `world-countries`, `react-use-websocket`, Google Identity Services |
| **Backend & Auth** | Django 6.0, Django REST Framework 3.17, SimpleJWT (`HS512`), `dj-rest-auth`, `django-allauth`, `google-auth` |
| **Real-Time** | Django Channels 4.3, Daphne ASGI 4.2, `InMemoryChannelLayer` (optional Redis via `channels-redis`) |
| **Database** | Neon Serverless PostgreSQL (`dj-database-url`, `psycopg2-binary`) in production; SQLite locally or Docker PostgreSQL 18 |
| **Media & Static** | Cloudinary (`django-cloudinary-storage`), Pillow 12, WhiteNoise |
| **Deployment** | Vercel (Frontend, `sin1`) + Render Blueprint (`render.yaml`, Singapore region) |

---

## Key Features

- **Email/Password & Google Sign-In**: Full registration/login flow plus **Continue with Google** (OIDC ID-token verification via `google-auth`). Automatically links existing accounts by verified email or creates a new account with the user's Google profile photo, and auto-discovers the Google Client ID from `GET /api/auth/google/`.
- **Interactive Search & Category Filtering**: Sticky 11-category strip (*Beach, Cabins, Tiny homes, Lake, Camping, City, Countryside, Skiing, Tropical, Desert, Castles*) paired with a dynamic navbar search pill for keyword search, country, date-range availability exclusion, and guest/bedroom/bathroom minimums.
- **Multi-Step Property Management**: Guided listing wizard with per-step validation and photo upload, live listing editing, and confirmation-guarded deletion that warns hosts about active upcoming bookings.
- **Host & Admin Dashboard (`/myproperties/`)**: Hosts can manage their properties, inspect incoming guest reservations, track total booking revenue, and message guests directly. Staff/superuser **Admins** can edit or remove any listing and inspect all platform bookings (`?scope=all`).
- **Atomic Reservations & Cancellations**: Calendar picker with occupied dates disabled, transactional overlap validation (`select_for_update`), server-computed nightly totals with a 5% service fee, and self-service cancellation on `/myreservations/` for upcoming stays.
- **Real-Time 1-on-1 Chat & Live Toasts**: Participant-authorized `wss://` chat rooms, conversation inbox previews with timestamps, and instant toast notifications when receiving messages, new bookings, or cancellations.
- **Favorites & User Profiles**: Instant favorite toggling synced across cards and detail views, public landlord profile pages, client-side canvas avatar compression with live preview, and initials-based avatar fallbacks.

---

## Frontend Routes

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Explore stays, category strip, search pill, and filter chips |
| `/properties/[id]/` | Public | Listing gallery, details, host card, booking sidebar, and owner/admin actions |
| `/landlords/[id]/` | Public | Public host profile and active listings |
| `/myproperties/` | Authenticated | Host & Admin dashboard (listings, incoming bookings, revenue) |
| `/myreservations/` | Authenticated | Guest trips overview and reservation cancellation |
| `/myfavourites/` | Authenticated | Saved favorite stays |
| `/inbox/` | Authenticated | Conversation list with latest message previews |
| `/inbox/[id]/` | Participant | Real-time 1-on-1 WebSocket chat room |

---

## API and WebSocket Reference

> [!TIP]
> All REST endpoints accept both trailing-slash and non-trailing-slash paths, though trailing slashes (e.g., `/api/properties/`) are preferred to match `trailingSlash: true` in `next.config.ts`. Protected endpoints expect `Authorization: Bearer <access_token>`.

### System

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health/` | Public | Service health probe (`{"status": "ok"}`) |
| `GET` | `/admin/` | Staff | Django Admin interface |

### Authentication & Users (`/api/auth/`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register/` | Public | Register an account and return JWT access/refresh tokens |
| `POST` | `/api/auth/login/` | Public | Authenticate with email/password and return JWT tokens |
| `POST` | `/api/auth/logout/` | Bearer | Log out current user |
| `POST` | `/api/auth/token/refresh/` | Refresh Token | Exchange refresh token for a new access token |
| `GET` | `/api/auth/google/` | Public | Check whether Google Sign-In is configured and return `client_id` |
| `POST` | `/api/auth/google/` | Public | Verify Google ID token (`credential`), link/create user, and issue JWTs |
| `GET`, `POST` | `/api/auth/me/` | Bearer | Get current user profile or update display `name` / `avatar` |
| `GET` | `/api/auth/myreservations/` | Bearer | List reservations booked by the authenticated user |
| `GET` | `/api/auth/<uuid:pk>/` | Public | Fetch public landlord/host profile |

### Properties & Reservations (`/api/properties/`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/properties/` | Public / Optional | List & filter stays (`search`, `country`, `category`, `checkIn`, `checkOut`, `numGuests`, `numBedrooms`, `numBathrooms`, `landlord_id`, `favorites`) |
| `POST` | `/api/properties/create/` | Bearer | Create a property listing (`multipart/form-data` with image) |
| `GET` | `/api/properties/<uuid:property_id>/` | Public / Optional | Retrieve property detail and upcoming booking count |
| `PATCH`, `PUT`, `DELETE` | `/api/properties/<uuid:property_id>/` | Owner / Admin | Update or delete a property listing |
| `POST`, `PATCH`, `PUT` | `/api/properties/<uuid:property_id>/update/` | Owner / Admin | Update listing fields and/or replace property photo |
| `DELETE`, `POST` | `/api/properties/<uuid:property_id>/delete/` | Owner / Admin | Delete a property and remove its stored photo |
| `GET` | `/api/properties/<uuid:property_id>/reservations/` | Public | List active/upcoming reservations for calendar blocking |
| `POST` | `/api/properties/<uuid:pk>/book/` | Bearer (Non-owner) | Atomically book a stay (`start_date`, `end_date`, `guests`) |
| `POST` | `/api/properties/<uuid:pk>/toggle_favourite/` | Bearer | Add or remove a property from the user's favorites |
| `GET` | `/api/properties/host-reservations/` | Bearer | List bookings on the host's listings (`?scope=all` for admins) |
| `DELETE`, `POST` | `/api/properties/reservations/<uuid:pk>/cancel/` | Guest / Host / Admin | Cancel an upcoming reservation and notify the other party |

### Chat (`/api/chat/`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/chat/` | Bearer | List user's conversations ordered by recent activity |
| `GET`, `POST` | `/api/chat/start/<uuid:user_id>/` | Bearer | Find or create a 1-on-1 conversation with another user |
| `GET` | `/api/chat/<uuid:pk>/` | Participant | Fetch conversation details and ordered message history |

### WebSockets (`ws://` / `wss://`)

Authenticate WebSocket connections by passing the JWT access token in the query string: `?token=<access_token>`.

| Endpoint | Close Codes | Events |
| --- | --- | --- |
| `/ws/notifications/?token=<jwt>` | `4001` unauthenticated | Receives `chat_notification` and `booking_notification` (created & cancelled) |
| `/ws/<conversation_id>/?token=<jwt>` | `4001` unauthenticated, `4003` non-participant | Bidirectional room chat (`chat_message`), persists messages and triggers recipient `chat_notification` |

---

## Repository Structure

```text
├── .github/
│   ├── workflows/ci.yml                   # GitHub Actions CI (Django tests + Next.js typecheck/lint/build)
│   ├── ISSUE_TEMPLATE/                    # Bug report & feature request forms
│   ├── PULL_REQUEST_TEMPLATE.md           # PR verification checklist
│   └── dependabot.yml                     # Automated pip, npm & GitHub Actions dependency updates
├── LICENSE                                # MIT License
├── CONTRIBUTING.md                        # Contribution & verification guidelines
├── SECURITY.md                            # Security policy & self-hosting checklist
├── render.yaml                            # Render Blueprint (Python 3.12 Web Service + Daphne)
├── backend/
│   ├── docker-compose.yml                 # Optional local Docker setup (Django + PostgreSQL 18)
│   └── djangobnb_backend/
│       ├── Dockerfile                     # Python 3.12-slim container image
│       ├── build.sh                       # Render build script (pip install, collectstatic, migrate)
│       ├── entrypoint.sh                  # Docker entrypoint (waits for Postgres, runs migrations)
│       ├── requirements.txt               # Python dependencies
│       ├── .env.example                   # Backend environment template
│       ├── manage.py
│       ├── djangobnb_backend/             # settings.py, asgi.py, wsgi.py, root urls.py + /health/
│       ├── useraccount/                   # Custom UUID User model, JWT + Google OAuth, profile APIs & tests
│       ├── properties/                    # Listings CRUD, availability search, atomic bookings, favorites & tests
│       └── chat/                          # Conversations, messages, JWT WS middleware, consumers & tests
│
└── djangobnb/                             # Next.js 16 Frontend (App Router)
    ├── app/
    │   ├── components/                    # Navbar, GoogleAuthButton, modals (Confirm/Login/Signup/Search/Add/Profile),
    │   │                                  # property cards/sidebar/dashboards, inbox chat, UserAvatar, toasts, Footer
    │   ├── hooks/                         # Zustand modal, toast, search stores & country lookup
    │   ├── inbox/                         # Conversations list & real-time chat room (/inbox/[id]/)
    │   ├── landlords/[id]/                # Public host profile & listings
    │   ├── lib/                           # Server Actions for HTTP-only JWT cookies & shared categories
    │   ├── myfavourites/                  # Saved stays
    │   ├── myproperties/                  # Host & Admin dashboard
    │   ├── myreservations/                # Guest trips & cancellations
    │   ├── properties/[id]/               # Property detail page, owner/admin controls & booking sidebar
    │   └── services/apiService.ts         # Typed fetch client, token cache, WS host & Cloudinary URL optimizer
    ├── .env.example                       # Frontend environment template
    ├── next.config.ts                     # trailingSlash, API/media rewrites & image remotePatterns
    └── package.json
```

---

## Local Development

**Prerequisites:** Python **3.12+** and Node.js **20+** (or Docker Desktop for the containerized backend option).

### 1. Backend Setup (Django)

1. Navigate to the Django project directory:
   ```bash
   cd backend/djangobnb_backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv env
   # Windows (PowerShell):
   .\env\Scripts\Activate.ps1
   # macOS / Linux:
   source env/bin/activate
   ```
3. Install dependencies and copy the environment template (defaults to local SQLite and `media/`):
   ```bash
   pip install -r requirements.txt
   cp .env.example .env
   ```
4. Apply migrations and start the server:
   ```bash
   python manage.py migrate
   python manage.py runserver
   ```
   The API runs at `http://localhost:8000` (health check at `http://localhost:8000/health/`). To run with WebSocket support locally, start via Daphne:
   ```bash
   daphne -b 127.0.0.1 -p 8000 djangobnb_backend.asgi:application
   ```

<details>
<summary><strong>Optional: Run the Backend with Docker Compose (PostgreSQL 18)</strong></summary>

```bash
cd backend
docker compose up --build
```

This builds the `backend/djangobnb_backend/Dockerfile` image, starts PostgreSQL 18, waits for the database in `entrypoint.sh`, runs migrations, and exposes Django on `http://localhost:8000`.

</details>

### 2. Frontend Setup (Next.js)

1. Navigate to the frontend directory and install dependencies:
   ```bash
   cd djangobnb
   npm install
   ```
2. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
   Configure `.env.local`:
   ```env
   NEXT_PUBLIC_API_HOST=http://localhost:8000
   # Optional: falls back to GET /api/auth/google/ if omitted
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-google-client-id>.apps.googleusercontent.com
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

### Backend (`backend/djangobnb_backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `DEBUG` | No | `True` locally; defaults to `False` when `RENDER` is set |
| `SECRET_KEY` | Prod | Django cryptographic secret (auto-generated in `render.yaml`) |
| `JWT_SIGNING_KEY` | Prod | SimpleJWT `HS512` signing secret (auto-generated in `render.yaml`) |
| `DATABASE_URL` | Prod | PostgreSQL connection URL (Neon/Render). Omit locally to use SQLite |
| `DJANGO_ALLOWED_HOSTS` | No | Space- or comma-separated allowed hostnames |
| `WEBSITE_URL` | No | Public backend base URL (auto-uses `RENDER_EXTERNAL_URL` on Render) |
| `FRONTEND_URL` | No | Additional allowed CORS origin for custom frontend domains |
| `CORS_ALLOW_ALL_ORIGINS` | No | Defaults to `True` when `DEBUG=True`, `False` in production |
| `CLOUDINARY_CLOUD_NAME` | Prod | Cloudinary cloud name (with API key & secret, or `CLOUDINARY_URL`) |
| `CLOUDINARY_API_KEY` | Prod | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Prod | Cloudinary API secret |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID for Google Sign-In/Sign-Up |
| `REDIS_URL` / `REDIS_HOST` | Optional | Enables `RedisChannelLayer` for multi-instance WebSockets (defaults to `InMemoryChannelLayer`) |

### Frontend (`djangobnb/.env.local`)

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_HOST` | Yes | Backend origin (e.g., `http://localhost:8000` or `https://<service>.onrender.com`); WebSocket host is derived automatically |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID (if omitted, automatically fetched from `GET /api/auth/google/`) |

---

## Testing and Verification

### Backend Tests (Django + Channels WebSockets)

```bash
cd backend/djangobnb_backend
python manage.py test properties chat useraccount -v 2
```

### Frontend Typecheck, Lint & Production Build

```bash
cd djangobnb
npx tsc --noEmit
npm run lint
npm run build
```

---

## Production Deployment

### 1. Database (Neon)

Create a free PostgreSQL project on [Neon](https://neon.tech) (Singapore region recommended to co-locate with Render and Vercel) and copy the pooled `DATABASE_URL` connection string.

### 2. Media Storage (Cloudinary)

Create a free account on [Cloudinary](https://cloudinary.com) and copy your `Cloud Name`, `API Key`, and `API Secret`.

### 3. Backend (Render Blueprint)

1. In the [Render Dashboard](https://dashboard.render.com), select **New → Blueprint** and connect this GitHub repository.
2. Render reads [`render.yaml`](./render.yaml) (`rootDir: backend/djangobnb_backend`, build command `bash build.sh`, start command `daphne -b 0.0.0.0 -p $PORT djangobnb_backend.asgi:application`, health check `/health/`).
3. Supply the prompted environment variables:
   - `DATABASE_URL`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `GOOGLE_CLIENT_ID` (for Google Sign-In/Sign-Up)
   - *(Optional)* `REDIS_URL` if scaling beyond a single Render instance.

### 4. Frontend (Vercel)

1. Import the `djangobnb/` directory as the root directory in [Vercel](https://vercel.com).
2. Add environment variables (as **Config**, not Secret):
   ```env
   NEXT_PUBLIC_API_HOST=https://<your-render-service>.onrender.com
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-google-client-id>.apps.googleusercontent.com
   ```
3. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), add `http://localhost:3000` and `https://djangobnb-airnest.vercel.app` under **Authorized JavaScript origins** for your OAuth 2.0 Web Client ID and publish the OAuth consent screen under **Audience**.
4. Set **Settings → Functions → Function Region** to **Singapore (`sin1`)** to minimize round-trip latency between Vercel, Render, and Neon, then deploy.

### Trailing Slash Routing

`djangobnb/next.config.ts` enables `trailingSlash: true`. Keep client links and Django API endpoints terminated with a trailing slash (e.g., `/api/properties/`, `/inbox/`) to avoid extra redirect hops.

---

## Contributing

Contributions, bug reports, and feature requests are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request, or submit an issue using the [GitHub issue templates](https://github.com/Sagun4/Djangobnb/issues/new/choose).

## Security

To report a security vulnerability privately, please follow the instructions in [SECURITY.md](./SECURITY.md).

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
