# Technical Specification — `dashboard-oktaa`

---

## 1. Tech Stack

| Layer | Teknologi | Versi / Catatan |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, Turbopack) | `16.4.6` |
| **UI Library** | React | `19.3.1` |
| **Language** | TypeScript (`strict: true`) | `5.9.3` |
| **Design System** | Astryx Design (`@astryxdesign/core`, `@stylexjs/stylex`, `oktaaTheme`) | `0.7.36` |
| **Styling** | Tailwind CSS + DaisyUI (legacy toast) | `4.3.5` + `5.8.3` |
| **Package Manager** | Bun (`bun.lock`) | `1.3.14` |
| **Database & Auth** | Firebase (Firestore, Auth, Analytics) | `12.19.0` |
| **Object Storage** | Cloudflare R2 (`@aws-sdk/client-s3`) | `^3.1197.0` |
| **Image Processing** | Sharp | `^0.35.6` |
| **Forms & Validation** | React Hook Form + Zod + Resolvers | `7.94.0` + `4.6.7` + `5.9.2` |
| **Charts** | Recharts | `3.11.3` |
| **PDF Generator** | `@react-pdf/renderer` | `4.9.2` |
| **Icons** | Heroicons (`@heroicons/react`) | `2.2.0` |
| **Analytics & UA** | `@vercel/analytics`, `ua-parser-js` | `1.6.1`, `2.0.11` |
| **Deployment** | Vercel (Node.js runtime for SSR/API) | Production: `https://oktaa.my.id` |

---

## 2. API Routes Contract (`src/app/api/`)

| Endpoint | Methods | Fungsi |
| :--- | :--- | :--- |
| `/api/upload-image` | `POST` | Validasi, optimasi gambar (`sharp`), dan upload ke Cloudflare R2 |
| `/api/delete-image` | `DELETE` | Menghapus objek gambar dari bucket Cloudflare R2 |
| `/api/shorten` | `POST` | Membuat short URL baru di koleksi Firestore `links` |
| `/api/links/[shortUrl]` | `GET` | Mengambil detail short URL & mencatat statistik klik (device, browser, referer) |
| `/api/subdomains` | `GET`, `POST`, `DELETE` | Manajemen DNS records (`A` / `CNAME`) melalui Cloudflare API |
| `/api/path-routes` | `GET` | Feed JSON route aktif `web.oktaa.my.id/<slug>` untuk Cloudflare Worker |
| `/api/endpoints` | `GET`, `POST` | List & buat definisi dynamic API endpoint (`api_endpoints`) |
| `/api/[slug]` | `OPTIONS`, `GET`, `POST`, `PUT`, `DELETE` | Handler dinamis dengan CORS untuk endpoint yang dibuat di API Builder |

---

## 3. Validation Schemas (`src/lib/schemas.ts`)

Seluruh form input divalidasi dengan **Zod**:
- `projectSchema`: `title`, `type` (`Website | Mobile | Other`), `year`, `image?`, `description`, `description_id?`, `link?`, `technology[]`
- `experienceSchema`: `company`, `role`, `year`, `description`, `description_id?`, `logo?`, `link?`, `techStack[]`
- `linkSchema`: `originalUrl?`, `shortUrl` (regex `^[a-zA-Z0-9-_]+$`), `isPinned`, `showToPortal`, `category?`, `price?`, `useMultipleUrls`, `multipleUrls[]?`, `showConfirmationPage`, `confirmationPageSettings?` (dengan cross-field `.refine()`)
- `apiEndpointSchema`: `name`, `slug`, `method` (`GET | POST`), `fields[]` (`text | number | boolean | date`)
- `profileSchema`: `fullName`, `username`, `email`, `bio?`, `avatarUrl?`, `website?`, social handles (`instagram`, `linkedin`, `spotify`, `github`, `tiktok`)

---

## 4. Environment Variables

Referensi dari `.env.example`:

| Variable | Scope | Deskripsi |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Client/Server | Firebase Web API Key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Client/Server | Firebase Auth Domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Client/Server | Firebase Project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Client/Server | Firebase Storage Bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Client/Server | Firebase Messaging Sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Client/Server | Firebase App ID |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | Client/Server | Firebase Analytics Measurement ID |
| `CLOUDFLARE_API_TOKEN` | Server Only | Token Cloudflare untuk DNS API |
| `CLOUDFLARE_ZONE_ID` | Server Only | Zone ID domain `oktaa.my.id` |
| `CLOUDFLARE_ACCOUNT_ID` | Server Only | Cloudflare Account ID untuk R2 |
| `CLOUDFLARE_ACCESS_KEY_ID` | Server Only | S3 Access Key ID untuk R2 |
| `CLOUDFLARE_SECRET_ACCESS_KEY` | Server Only | S3 Secret Access Key untuk R2 |
| `CLOUDFLARE_BUCKET_NAME` | Server Only | Nama bucket Cloudflare R2 |
| `CLOUDFLARE_PUBLIC_DOMAIN` | Server Only | Public CDN URL (`https://cdn.oktaa.my.id`) |

---

## 5. Build, Audit & Quality Commands

```bash
bun install      # Install dependencies berdasarkan bun.lock
bun run dev      # Local dev server (Next.js Turbopack)
bun run build    # Production build + TypeScript check
bun run lint     # ESLint check
bun audit        # Security vulnerability audit (target: 0 vulnerabilities)
```
