# Design System — `dashboard-oktaa`

Panduan visual, tipografi, tema Astryx, dan pola komponen untuk ekosistem **Dashboard Oktaa** (`oktaa.my.id`).

---

## 1. Visual Direction: Astryx Neutral + Pill Navigation

Dashboard dibangun menggunakan **Astryx Design** (`@astryxdesign/core` + `@stylexjs/stylex`) dengan extended theme [`oktaaTheme`](../src/themes/oktaaTheme.ts) yang meng-extend `@astryxdesign/theme-neutral`:
- **Navigation Chrome (Pill)**: `side-nav-item` dan `button` (tombol aksi & `IconButton`) menggunakan `borderRadius: "9999px"` agar kontrol navigasi dan aksi terasa taktil dan kontras dengan area data.
- **Data Workspace (Subtle Structured)**: `Card`, `Section`, `Table`, `TextInput`, `TextArea`, dan `Selector` mempertahankan radius subtle bawaan `neutralTheme` untuk menjaga hirarki visual yang jelas.
- **OS Color Scheme**: Mengikuti pengaturan light/dark OS melalui `@astryxdesign/core/reset.css` dan `oktaaTheme`.

---

## 2. CSS Cascade & Theme Pipeline

Urutan layer di [`src/app/globals.css`](../src/app/globals.css) wajib dideklarasikan di baris paling atas agar StyleX / Astryx tidak tertimpa Tailwind Preflight:

```css
@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;

@import "tailwindcss";
@import "@astryxdesign/core/reset.css";
@import "@astryxdesign/core/astryx.css";
@import "../themes/oktaa.css";
```

- **Theme Source**: [`src/themes/oktaaTheme.ts`](../src/themes/oktaaTheme.ts) -> di-build dengan `bunx @astryxdesign/cli@0.7.36 theme build src/themes/oktaaTheme.ts` menghasilkan [`src/themes/oktaa.css`](../src/themes/oktaa.css).
- **Root Provider**: [`src/components/providers/AstryxProvider.tsx`](../src/components/providers/AstryxProvider.tsx) membungkus aplikasi dengan `<Theme theme={oktaaTheme}>`.

---

## 3. Typography & Brand Assets

- **Typography**: `Figtree` (dari `@astryxdesign/theme-neutral/fonts.css`) & `Raleway` (`--font-raleway` via `next/font/google`).
- **Brand Assets (`src/lib/assets.ts`)**: Disajikan dari Cloudflare R2 CDN (`https://cdn.oktaa.my.id`): `LOGO`, `LOGO_TEXT_LIGHT`, `LOGO_DARK`, `LOGO_LIGHT`, `ICON`, `APPLE`, `OG_BANNER`.

---

## 4. Layout Shell & UI Components

- **Admin Shell (`src/app/(dashboard)/layout.tsx`)**:
  - `AppShell` (`height="fill"`) + `SideNav` (`collapsible`, `resizable`) di [`src/components/layout/sidebar.tsx`](../src/components/layout/sidebar.tsx).
  - `Layout` + `LayoutHeader` (`Breadcrumbs` + `DropdownMenu` akun) di [`src/components/layout/header.tsx`](../src/components/layout/header.tsx).
  - `LayoutContent` untuk area konten utama.
- **Public Shell**: `Layout` (`contentWidth={420}`–`480`) + `Card` untuk `/login`, `/404`, dan `/[shortUrl]`.
- **Custom UI Wrappers (`src/components/ui/`)**:
  - `breadcrumbs.tsx` — Wrapper Astryx `Breadcrumbs` & `BreadcrumbItem` terhubung ke `next/link`
  - `categorySelect.tsx` — Input/pemilih kategori link
  - `imageUpload.tsx` — Drag/drop preview + tombol Astryx upload ke Cloudflare R2
  - `toast.tsx` — Global `ToastProvider` (`pointer-events-none` container)
