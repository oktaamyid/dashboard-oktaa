# Dashboard Oktaa (`oktaa.my.id`)

Admin CMS, URL Shortener, Subdomain Manager, Dynamic API Builder, dan Portfolio PDF Generator untuk ekosistem personal **Firtiansyah Okta Resama** ([hi.oktaa.my.id](https://hi.oktaa.my.id)).

---

## Fitur Utama

- **Portfolio & Experience CMS**: Manajemen CRUD proyek (`projects`) dan pengalaman (`experience`) bilingual (EN/ID) dengan upload gambar otomatis ke Cloudflare R2.
- **URL Shortener & Click Analytics**: Pembuatan short URL (`oktaa.my.id/<slug>`), dukungan multi-URL, halaman konfirmasi kustom, pengelompokan kategori portal (`/categories`), dan statistik klik (device, browser, geo, referer).
- **Portfolio PDF Generator**: Ekspor dokumen PDF portfolio secara langsung dari dashboard (`/`, `/projects`) dengan pengurutan proyek terbaru (`@react-pdf/renderer`).
- **Subdomain Manager**: Pengelolaan DNS records (`A` / `CNAME`) untuk `*.oktaa.my.id` melalui Cloudflare DNS API.
- **Dynamic API Builder**: Pembuatan endpoint REST dinamis (`/api/[slug]`) dengan validasi field kustom dan dukungan CORS.
- **Profile & Portal Settings**: Manajemen profil personal, social media, dan konfigurasi urutan tampilan kategori portal.

---

## Tech Stack

- **Framework**: Next.js `16.4.6` (App Router, Turbopack), React `19.3.1`, TypeScript `5.9.3`
- **Design System & Styling**: Astryx Design (`@astryxdesign/core` `0.7.36`, `@stylexjs/stylex`, `oktaaTheme`), Tailwind CSS `4.3.5`
- **Package Manager**: Bun (`bun.lock`)
- **Database & Auth**: Firebase Firestore & Firebase Auth (`12.19.0`)
- **Storage & DNS**: Cloudflare R2 (`@aws-sdk/client-s3`, `sharp`) & Cloudflare DNS API
- **Forms, Charts & PDF**: React Hook Form, Zod, Recharts, `@react-pdf/renderer`
- **Deployment**: Vercel

---

## Struktur Proyek

```text
dashboard-oktaa/
├── docs/                # Dokumentasi arsitektur, ERD, design system, & changelog
├── public/              # Static assets (favicon.ico, sitemap.xml)
├── src/
│   ├── proxy.ts         # Auth guard & short URL pass-through (Next.js 16 proxy)
│   ├── app/
│   │   ├── (dashboard)/ # Halaman admin terproteksi
│   │   ├── (public-pages)/ # /login & resolver /[shortUrl]
│   │   └── api/         # Route handlers (R2, DNS, shortener, dynamic API)
│   ├── components/      # Feature components, layout shell, PDF, & UI primitives
│   └── lib/             # Firebase config, Zod schemas, service layer, & utils
├── firebase.json        # Konfigurasi Firestore rules & indexes
├── next.config.ts       # Konfigurasi Next.js & CDN remotePatterns
└── package.json         # Dependencies, scripts, & security overrides
```

---

## Dokumentasi

Detail teknis lengkap tersedia di folder [`docs/`](./docs):

- **[Architecture](./docs/architect.md)** — Arsitektur sistem, struktur folder, auth proxy, dan pipeline media.
- **[Tech Spec](./docs/tech-spec.md)** — Spesifikasi stack, kontrak API routes, Zod schemas, dan environment variables.
- **[ERD & Data Model](./docs/ERD.md)** — Diagram entitas Firestore, objek Cloudflare R2, dan Cloudflare DNS.
- **[Design System](./docs/DESIGN.md)** — Panduan tema Sharp Editorial Monochrome, tipografi, dan komponen UI.
- **[Changelog](./docs/CHANGELOG.md)** — Riwayat perubahan dan rilis proyek ([Pending Log](./docs/changelog/pending.md)).

---

## Getting Started

1. **Install dependencies** (menggunakan Bun):
   ```bash
   bun install
   ```

2. **Konfigurasi Environment Variables**:
   Salin `.env.example` menjadi `.env` lalu isi kredensial Firebase dan Cloudflare (lihat detail di [`docs/tech-spec.md`](./docs/tech-spec.md#4-environment-variables)).

3. **Jalankan development server**:
   ```bash
   bun run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Scripts

| Command | Deskripsi |
| :--- | :--- |
| `bun run dev` | Menjalankan Next.js development server (Turbopack) |
| `bun run build` | Production build & validasi TypeScript |
| `bun run start` | Menjalankan production server |
| `bun run lint` | Menjalankan ESLint check |
| `bun audit` | Audit keamanan dependencies |
