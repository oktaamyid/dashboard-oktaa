# Pending Changelog

Format: `[HH:MM] - [FILE] - [CHANGE] - [WHY]`

- [09:05] - `package.json`, `bun.lock` - Patch `cross-spawn`, `minimatch`, `websocket-driver` overrides & remove 11 unused dependencies - Mencapai 0 vulnerabilities (`bun audit`) dan membersihkan dependency tree
- [09:08] - `functions/`, `dataconnect/`, `dataconnect-generated/`, `public/*.svg`, `src/lib/utils/parseDate.tsx`, `firebase.json` - Hapus scaffold Firebase/Next.js dan utilitas yang tidak terpakai - Pembersihan struktur repository dan eliminasi sumber 105 Dependabot alerts
- [09:10] - `docs/architect.md`, `docs/tech-spec.md`, `docs/ERD.md`, `docs/DESIGN.md`, `docs/CHANGELOG.md` - Tambah dokumentasi arsitektur, spesifikasi teknis, ERD, design system, dan changelog - Standarisasi dokumentasi proyek
- [09:11] - `README.md` - Tulis ulang README dari boilerplate create-next-app menjadi dokumentasi resmi Dashboard Oktaa - Memudahkan onboarding dan referensi proyek
- [09:55] - `src/themes/oktaaTheme.ts`, `src/app/**`, `src/components/**`, `package.json` - Migrasi penuh FE ke Astryx Design (`oktaaTheme` pill nav + neutral surfaces), hapus 9 legacy UI files & `react-loading-skeleton` - Menyatukan sistem desain, aksesibilitas, dan responsivitas mobile/desktop
