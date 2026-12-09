# DjangoBnB (Airnest) 🏡✨

**Live Website:** [https://djangobnb-airnest.vercel.app/](https://djangobnb-airnest.vercel.app/)

Airnest (DjangoBnB) is a full-stack Airbnb clone featuring property listings, availability & date-overlap search, server-validated reservations with cancellation, favorites, host & admin property management, Google Sign-In/Sign-Up, user profile customization, real-time 1-on-1 chat, and live booking/message notifications.

It uses a decoupled architecture deployed on cloud infrastructure: a **Next.js 16 (App Router)** frontend on **Vercel** and a **Django 6 + Django Channels (Daphne ASGI)** backend on **Render**, backed by **Neon Serverless PostgreSQL** and **Cloudinary** for persistent, optimized media storage.

> **Note:** The backend runs on Render's free tier, so the very first request after 15 minutes of inactivity may take ~30–50 seconds to cold-start.

---

## 🏗 Architecture

```text
Browser (User)
   ├──► Vercel (Next.js 16 — Streaming SSR, UI, HTTP-only JWT Auth Cookies, Google Sign-In)
   │       │  NEXT_PUBLIC_API_HOST
   │       ▼
   ├──► Render (Django 6 + Daphne ASGI — REST API, WebSockets, WhiteNoise, Admin)
   │       ├──► Neon PostgreSQL (Serverless DB — Users, Properties, Bookings, Chat)
   │       └──► Cloudinary (Persistent Media Storage — Property Photos & Avatars)
   │
   └──► Cloudinary CDN (Auto-optimized WebP/AVIF images via f_auto,q_auto)
```

---

## 🛠 Tech Stack

* **Frontend**: Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Zustand, React Date Range, `react-use-websocket`, Google Identity Services.
* **Backend**: Django 6, Django REST Framework, SimpleJWT, `dj-rest-auth`, `django-allauth`, `google-auth`, Django Channels, Daphne (ASGI), WhiteNoise.
* **Database**: Neon Serverless PostgreSQL (`dj-database-url`, `psycopg2-binary`) in production; SQLite for zero-config local development.
* **Media Storage**: Cloudinary (`django-cloudinary-storage`) with automatic `f_auto,q_auto` resizing on the frontend.
* **Hosting**: Vercel (Frontend) + Render Blueprint (`render.yaml`, Singapore region).

---

## 🚀 Key Features

* **Authentication & Google OAuth**: Email/password authentication with HTTP-only JWT cookies plus **Continue with Google** (OIDC ID-token verification via `google-auth`) that seamlessly links existing accounts by verified email or creates new accounts with profile photos.
* **Interactive Search & Filtering**: Dynamic navbar search pill displaying active destination, travel dates, and guest filters, paired with a sticky category strip, removable filter chips, and stepper controls.
* **Property Management (Create, Edit & Remove)**: Multi-step listing wizard with per-step validation and Cloudinary photo uploads, live editing, and safe property deletion with confirmation dialogs that warn about active bookings.
* **Host & Admin Dashboard (`/myproperties/`)**: Hosts can manage their listings, inspect incoming guest bookings, view total booking revenue, and message guests. Staff/superuser **Admins** can edit or remove any listing across the platform and manage all bookings.
* **Atomic Reservations & Cancellations**: Interactive date-range picker with disabled occupied nights, transactional server-side overlap validation (`select_for_update`), server-computed pricing & fees, and self-service cancellation on `/myreservations/`.
* **Real-Time Live Chat & Notifications**: Participant-authorized `wss://` WebSockets powered by Django Channels & JWT query auth, inbox previews with timestamps, and live toast notifications for new messages, bookings, and cancellations.
* **Favorites & User Profiles**: Instant favorite toggling synced across cards and detail pages, plus client-side canvas avatar compression with live preview.

---

## 📁 Repository Structure

```text
├── render.yaml                            # Render Blueprint (Python Web Service + Daphne)
├── backend/
│   ├── docker-compose.yml                 # Optional local Docker dev setup (Django + Postgres)
│   └── djangobnb_backend/
│       ├── build.sh                       # Render build script (install, collectstatic, migrate)
│       ├── requirements.txt               # Python dependencies
│       ├── .env.example                   # Backend environment variable template
│       ├── manage.py
│       ├── djangobnb_backend/             # Settings, ASGI/WSGI, root URLs + /health/
│       ├── useraccount/                   # Custom User model, JWT + Google OAuth, profile APIs & tests
│       ├── properties/                    # Listings CRUD, search, atomic bookings, favorites & tests
│       └── chat/                          # Conversations, messages, secured WebSocket consumers & tests
│
└── djangobnb/                             # Next.js Frontend (App Router)
    ├── app/
    │   ├── components/                    # Navbar, modals, property cards, host/trips dashboards, inbox, toasts
    │   ├── hooks/                         # Zustand modal, toast, search stores & country list
    │   ├── inbox/                         # Conversations list & real-time chat room
    │   ├── landlords/[id]/                # Public host profile & listings
    │   ├── lib/                           # Server Actions for HTTP-only JWT cookies & shared categories
    │   ├── myfavourites/                  # Saved properties
    │   ├── myproperties/                  # Host & Admin dashboard (listings + guest bookings)
    │   ├── myreservations/                # Guest trips & cancellation
    │   ├── properties/[id]/               # Property details, owner/admin actions & reservation sidebar
    │   └── services/apiService.ts         # Typed API client, token cache & Cloudinary URL helper
    ├── .env.example                       # Frontend environment variable template
    ├── next.config.ts                     # Trailing slash, rewrites & image remote patterns
    └── package.json
```

---

## 💻 Local Development Setup

Requires **Python 3.12+** and **Node.js 20+**.

### 1. Backend Setup (Django)

1. Navigate to the Django project directory:
   ```bash
   cd backend/djangobnb_backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv env
   # On Windows (PowerShell):
   .\env\Scripts\Activate.ps1
   # On macOS/Linux:
   source env/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment template (defaults to local SQLite and local `media/`):
   ```bash
   cp .env.example .env
   ```
5. Run migrations and start the server:
   ```bash
   python manage.py migrate
   python manage.py runserver
   ```
   The backend runs at `http://localhost:8000` (health check at `http://localhost:8000/health/`). For WebSocket testing locally, start with Daphne:
   ```bash
   daphne -b 127.0.0.1 -p 8000 djangobnb_backend.asgi:application
   ```

### 2. Frontend Setup (Next.js)

1. Navigate to the frontend directory:
   ```bash
   cd djangobnb
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the environment template:
   ```bash
   cp .env.example .env.local
   ```
   Ensure `.env.local` has:
   ```env
   NEXT_PUBLIC_API_HOST=http://localhost:8000
   # Optional: enable Google Sign-In locally
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-google-client-id>.apps.googleusercontent.com
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Testing & Verification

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

## ☁️ Production Deployment (Render + Neon + Cloudinary + Vercel)

### 1. Database (Neon)
Create a free PostgreSQL project on [Neon](https://neon.tech) (Singapore region recommended to match Render) and copy the pooled `DATABASE_URL` connection string.

### 2. Media Storage (Cloudinary)
Create a free account on [Cloudinary](https://cloudinary.com) and copy your `Cloud Name`, `API Key`, and `API Secret`.

### 3. Backend (Render Blueprint)
1. In the [Render Dashboard](https://dashboard.render.com), click **New → Blueprint** and connect this GitHub repository.
2. Render automatically reads `render.yaml` (`rootDir: backend/djangobnb_backend`, build command `bash build.sh`, start command `daphne -b 0.0.0.0 -p $PORT djangobnb_backend.asgi:application`, health check `/health/`).
3. Enter the required environment variables when prompted:
   * `DATABASE_URL` — Neon PostgreSQL connection string
   * `CLOUDINARY_CLOUD_NAME` — Cloudinary Cloud Name
   * `CLOUDINARY_API_KEY` — Cloudinary API Key
   * `CLOUDINARY_API_SECRET` — Cloudinary API Secret
   * `GOOGLE_CLIENT_ID` — Google OAuth 2.0 Web Client ID (for Google Sign-In / Sign-Up)
   *(Optional: set `REDIS_URL` if scaling beyond a single instance; otherwise Django Channels uses `InMemoryChannelLayer` automatically.)*

### 4. Frontend (Vercel)
1. Import the `djangobnb/` directory in [Vercel](https://vercel.com).
2. Add the environment variables (as **Config**, not Secret):
   ```env
   NEXT_PUBLIC_API_HOST=https://<your-render-service>.onrender.com
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-google-client-id>.apps.googleusercontent.com
   ```
3. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), add `http://localhost:3000` and `https://djangobnb-airnest.vercel.app` under **Authorized JavaScript origins** for your OAuth 2.0 Web Client ID and publish the OAuth consent screen under **Audience**.
4. Set **Settings → Functions → Function Region** to **Singapore (`sin1`)** to minimize latency between Vercel, Render, and Neon, then deploy.

### Trailing Slash Routing
`next.config.ts` enables `trailingSlash: true`. Keep client links and Django API endpoints terminated with a trailing slash (e.g. `/api/properties/`, `/inbox/`) to avoid extra redirect hops.
