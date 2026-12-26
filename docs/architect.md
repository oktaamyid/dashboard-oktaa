# System Architecture — `dashboard-oktaa`

Dokumen arsitektur teknis untuk **Dashboard Oktaa** (`https://oktaa.my.id`), aplikasi Admin CMS, URL Shortener, Subdomain Manager, Dynamic API Builder, dan Portfolio PDF Generator untuk ekosistem portfolio Firtiansyah Okta Resama (`hi.oktaa.my.id`).

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    User["Admin / Public Visitor"] --> Edge["Vercel Edge / Next.js 16 Proxy (src/proxy.ts)"]
    Edge -->|"Short URL /:shortUrl"| Redirect["Public Redirect Page + Click Tracking"]
    Edge -->|"Protected Routes (token cookie)"| Dashboard["Dashboard App Router (src/app/(dashboard))"]
    Edge -->|"/api/*"| API["Next.js Route Handlers (src/app/api)"]

    Dashboard --> Services["Service Layer (src/lib/service)"]
    Redirect --> Services
    API --> Services

    Services --> Firestore["Firebase Firestore (Primary NoSQL DB)"]
    Services --> Auth["Firebase Auth (Admin Authentication)"]
    API --> R2["Cloudflare R2 (S3-Compatible Object Storage)"]
    API --> CFDNS["Cloudflare DNS API (Subdomains)"]
    Dashboard --> PDF["@react-pdf/renderer (Client-side Portfolio PDF)"]
```

---

## 2. Directory Structure

```text
dashboard-oktaa/
├── docs/                           # Dokumentasi arsitektur, ERD, design system, & changelog
├── public/                         # Static public assets (favicon.ico, sitemap.xml)
├── src/
│   ├── proxy.ts                    # Next.js 16 proxy middleware (auth guard & short URL pass-through)
│   ├── app/
│   │   ├── (dashboard)/            # Protected admin routes (shared Sidebar + Header layout)
│   │   │   ├── page.tsx            # Overview dashboard, analytics summary, & PDF export
│   │   │   ├── projects/           # CRUD proyek portfolio + Download Portfolio PDF
│   │   │   ├── experiences/        # CRUD pengalaman kerja & organisasi
│   │   │   ├── links/              # URL Shortener, multi-URL, & click analytics
│   │   │   ├── categories/         # Manajemen & merge kategori link portal
│   │   │   ├── subdomains/         # Manajemen DNS record Cloudflare (*.oktaa.my.id)
│   │   │   ├── api-builder/        # Dynamic mock/custom REST API endpoint builder
│   │   │   └── profile/            # Profil personal, social links, & portal sort settings
│   │   ├── (public-pages)/         # Rute publik tanpa layout admin
│   │   │   ├── login/              # Halaman login admin (Firebase Auth -> cookie token)
│   │   │   └── [shortUrl]/         # Resolver short URL publik + halaman konfirmasi opsional
│   │   ├── api/                    # Route Handlers (R2 upload/delete, DNS, shortlink, dynamic API)
│   │   ├── 404/                    # Halaman not found kustom
│   │   ├── globals.css             # Tailwind CSS v4 + DaisyUI black theme + Sharp Editorial vars
│   │   ├── layout.tsx              # Root layout (Raleway font, Metadata, ToastProvider)
│   │   └── types.ts                # Core TypeScript interfaces
│   ├── components/
│   │   ├── features/               # Komponen form, tabel, dan analitik per domain fitur
│   │   ├── layout/                 # Shell aplikasi (Header, Sidebar)
│   │   ├── pdf/                    # PortfolioPDF document & DownloadPortfolioButton
│   │   └── ui/                     # Reusable UI primitives (Button, Card, Table, Input, Toast, dll.)
│   └── lib/
│       ├── assets.ts               # Referensi URL aset CDN (cdn.oktaa.my.id)
│       ├── firebaseConfig.ts       # Inisialisasi Firebase App, Firestore, Auth, Analytics
│       ├── schemas.ts              # Zod validation schemas untuk seluruh form & entity
│       ├── service/                # Data access layer terisolasi per domain
│       └── utils/                  # Helper murni (compressImage, formatArray, formatUrl, normalizeReferer)
├── firebase.json                   # Konfigurasi rules & indexes Firestore
├── firestore.rules                 # Firestore security rules
├── firestore.indexes.json          # Composite indexes Firestore
├── next.config.ts                  # Konfigurasi Next.js (remotePatterns CDN, proxyPrefetch)
└── package.json                    # Dependencies, scripts, & security overrides (Bun)
```

---

## 3. Core Architectural Patterns

### A. Routing & Auth Guard (`src/proxy.ts`)
- Menggunakan konvensi `proxy.ts` Next.js 16 (pengganti `middleware.ts`).
- **Protected Routes**: `/`, `/experiences`, `/links`, `/projects`, `/subdomains`, `/profile` memeriksa keberadaan cookie `token`. Jika tidak ada, request di-redirect ke `/login`.
- **Short URL Pass-Through**: Path satu segmen selain `/` dan `/login` (mis. `/cv`, `/github`) diteruskan langsung ke `(public-pages)/[shortUrl]` tanpa autentikasi.

### B. Service Layer (`src/lib/service/`)
- Seluruh operasi baca/tulis ke **Firestore**, **Cloudflare R2**, dan **Cloudflare DNS** dienkapsulasi di dalam `src/lib/service/<domain>/`:
  - `projects/` → koleksi `projects`
  - `experiences/` → koleksi `experience`
  - `links/` → koleksi `links`
  - `profiles/` → koleksi `profile` (singleton document)
  - `apiEndpoints/` → koleksi `api_endpoints`
  - `subdomains/` → proxy ke `/api/subdomains` (Cloudflare DNS API)
  - `storage/` → proxy ke `/api/upload-image` & `/api/delete-image` (Cloudflare R2)

### C. Media Pipeline (Cloudflare R2 + Sharp)
- Upload gambar dari dashboard diproses terlebih dahulu di client (`compressImage.ts`) dan di server (`/api/upload-image` menggunakan `sharp`) lalu diunggah ke bucket **Cloudflare R2** melalui `@aws-sdk/client-s3`.
- Aset disajikan melalui custom CDN domain (`cdn.oktaa.my.id` / `cdn2.oktaa.my.id`).

### D. Portfolio PDF Generation
- Komponen `DownloadPortfolioButton.tsx` dan `PortfolioPDF.tsx` menggunakan `@react-pdf/renderer` di sisi client.
- Proyek diurutkan otomatis dari yang terbaru melalui `sortProjectsByLatest` (mendukung parsing tahun tunggal, rentang tahun, `Present`/`Sekarang`, dan fallback `createdAt`).
