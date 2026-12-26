# Changelog — `dashboard-oktaa`

Catatan perubahan utama pada repository `oktaamyid/dashboard-oktaa`.

---

## [Unreleased] — 2026-12-26

### Added & Migrated (Astryx Design System)
- **Migrasi UI Penuh ke Astryx Design (`@astryxdesign/core@0.7.36`, `@stylexjs/stylex`)**:
  - Membuat extended theme `oktaaTheme` (`src/themes/oktaaTheme.ts` -> `src/themes/oktaa.css`) berbasis `@astryxdesign/theme-neutral` dengan pill radius (`9999px`) pada `side-nav-item` dan `button`, serta urutan cascade `@layer` di `src/app/globals.css`.
  - Memigrasikan layout shell (`AppShell`, `SideNav`, `LayoutHeader`, `Breadcrumbs`, `AstryxProvider`), seluruh 8 halaman `(dashboard)/*`, halaman publik (`/login`, `/404`, `/[shortUrl]`), `DownloadPortfolioButton`, serta seluruh tabel dan form di `src/components/features/`.
  - Menghapus 9 komponen UI legacy yang tidak terpakai di `src/components/ui/` serta dependency `react-loading-skeleton`.

### Changed & Cleaned
- **Project Structure Cleanup**:
  - Menghapus folder & file boilerplate yang tidak digunakan: `functions/`, `dataconnect/`, `dataconnect-generated/`, `database.rules.json`, `remoteconfig.template.json`, `storage.rules`, `src/lib/utils/parseDate.tsx`, serta SVG bawaan `create-next-app` di `public/`.
  - Menyederhanakan `firebase.json` agar hanya menyimpan konfigurasi aktif (`firestore`).
  - Menghapus 11 dependencies tidak terpakai dari `package.json` (`@firebasegen/default-connector`, `date-fns-tz`, `detect-browser`, `firebase-functions`, `framer-motion`, `fs`, `geoip-lite`, `@types/geoip-lite`, `ip2location-nodejs`, `lucide-react`, `react-icons`).
  - Memperbaiki script `lint` pada `package.json` ke `eslint .` (kompatibel dengan Next.js 16).
- **Documentation**:
  - Menulis ulang `README.md` agar merepresentasikan fitur, arsitektur, dan panduan setup proyek secara akurat.
  - Menambahkan direktori `docs/` berisi `architect.md`, `tech-spec.md`, `ERD.md`, `DESIGN.md`, `CHANGELOG.md`, dan `changelog/pending.md`.

### Security (`da1659b`)
- Menambahkan security overrides untuk `cross-spawn` (`^7.1.2`), `minimatch` (`>=11.0.27`), dan `websocket-driver` (`>=0.8.3`).
- Memperbaiki seluruh 105 Dependabot alerts di GitHub (`0` open alerts) serta mencapai `0 vulnerabilities` pada `bun audit`.

---

## 2026-12 — Security Patch & Bun Migration (`48039db`)
- Upgrade `next`, `eslint-config-next`, dan `@next/eslint-plugin-next` ke `16.4.6`, `sharp` ke `^0.35.5`, `zod` ke `^4.6.6`.
- Migrasi package manager dari `pnpm` ke **Bun** (`bun.lock`).
- Penambahan security overrides untuk transitive dependencies (`@grpc/grpc-js`, `node-forge`, `proxy-addr`, `brace-expansion`, dll.).

## 2026 — Portfolio PDF & React Hooks Fix (`74821fa`, `0dc6489`, `9fde535`)
- Memindahkan `useMemo` di atas conditional return pada `DownloadPortfolioButton.tsx` untuk memperbaiki production crash `Minified React error #310`.
- Mengintegrasikan `DownloadPortfolioButton` pada halaman `/projects` dan dashboard utama (`/`) dengan sorting proyek terbaru (`sortProjectsByLatest`).

## Initial Releases (`f9181d3` – `63a60ad`)
- Membangun struktur inti Dashboard Oktaa: Projects, Experiences, Links Shortener + Analytics, Categories, Subdomains (Cloudflare DNS), API Builder, dan Profile management.
