# Centralized Path Routing (`web.oktaa.my.id/*`) & Copy To Prompt

Panduan setup Cloudflare Worker untuk melayani banyak project di bawah **1 subdomain** (`web.oktaa.my.id/<slug>`), serta template **Copy To Prompt** untuk setup project baru atau migrasi project lama.

---

## 1. Arsitektur

```text
Visitor -> https://web.oktaa.my.id/<slug>
        -> Cloudflare Worker (fetch https://oktaa.my.id/api/path-routes, cache 30s)
        -> Proxy ke targetUrl project (mis. https://project1.vercel.app)
```

- **Dashboard Management**: `/subdomains` -> tab **Path Routes (`web.oktaa.my.id/*`)** menyimpan data di koleksi Firestore `path_routes`.
- **Public Feed untuk Worker**: `GET https://oktaa.my.id/api/path-routes` mengembalikan daftar route aktif (`slug`, `targetUrl`, `stripPrefix`, `seoIndexable`).
- **Dynamic Sitemap**: Worker otomatis menyajikan `https://web.oktaa.my.id/sitemap.xml` dari route yang `seoIndexable: true`.

---

## 2. Setup Cloudflare Worker (Sekali Saja)

1. Buat DNS record di Cloudflare untuk `web.oktaa.my.id` (type `A` `192.0.2.1` atau `CNAME`, **Proxied / Orange Cloud**).
2. Buat Worker di Cloudflare Dashboard dan paste script dari tombol **Worker Script** di `/subdomains` (atau dari [`src/lib/utils/pathRouteTemplates.ts`](../src/lib/utils/pathRouteTemplates.ts)).
3. Tambahkan **Worker Route**: `web.oktaa.my.id/*` -> pilih Worker tersebut.

---

## 3. Copy To Prompt (Template Setup / Migrasi Project)

Di dashboard `/subdomains` -> tab **Path Routes**, setiap baris route memiliki tombol **Copy To Prompt** yang otomatis mengisi `<slug>`, `targetUrl`, dan aturan framework-nya.

Template umum yang bisa langsung disalin ke AI coding agent di repo project target:

```markdown
Configure/migrate this project to be served under `https://web.oktaa.my.id/<slug>` via the centralized Cloudflare Worker reverse proxy.

1. Base Path & Assets:
   - Next.js (`next.config.ts`): set `basePath: "/<slug>"`.
   - Vite (`vite.config.ts`): set `base: "/<slug>/"` and router `basename="/<slug>"`.
   - Ensure internal links, fetch calls, and public assets resolve under `/<slug>`.

2. SEO, Canonical & Anti-Duplicate:
   - Set `metadataBase: new URL("https://web.oktaa.my.id/<slug>")` and canonical URL to `https://web.oktaa.my.id/<slug>`.
   - Set OpenGraph `og:url` and `og:image` using the full `https://web.oktaa.my.id/<slug>` URL.
   - Add `X-Robots-Tag: noindex` when accessed directly on `*.vercel.app` so search engines only index `https://web.oktaa.my.id/<slug>`.

3. Direct-Origin Redirect (Anti-Loop):
   - Next.js (`next.config.ts` `redirects()` with `basePath: false`): because `basePath` makes `/` 404 before `middleware.ts` runs, add `basePath: false` redirects gated on `has: [{ type: "host", value: "<target-host>" }]` and `missing: [{ type: "header", key: "x-oktaa-proxy", value: "1" }]`.
   - Vite / Static: redirect in entrypoint when `window.location.hostname !== "web.oktaa.my.id"` (and not `localhost`).

4. Origin & Storage Isolation:
   - Namespace `localStorage` keys with `<slug>:` and scope any auth cookies to `Path=/<slug>` because all apps under `web.oktaa.my.id/*` share the same origin.
   - Verify production build passes and all routes/assets load under `/<slug>`.
```
