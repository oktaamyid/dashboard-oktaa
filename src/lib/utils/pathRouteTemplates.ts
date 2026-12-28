import type { PathRoute } from "@/app/types";

const BASE_HUB_URL = "https://web.oktaa.my.id";

/**
 * Builds a ready-to-paste AI agent prompt for configuring or migrating a project
 * to run behind `https://web.oktaa.my.id/<slug>`.
 */
export function buildCopyToPrompt(route: Pick<PathRoute, "slug" | "targetUrl" | "framework" | "stripPrefix" | "seoIndexable">): string {
  const publicUrl = `${BASE_HUB_URL}/${route.slug}`;
  const framework = route.framework || "nextjs";

  const frameworkConfig =
    framework === "nextjs"
      ? `1. **Next.js Base Path & Assets (\`next.config.ts\`)**:
   - Set \`basePath: "/${route.slug}"\` (so \`/_next/static\` and internal routes resolve under \`/${route.slug}/...\`).
   - Use relative/Next \`<Link>\` and \`<Image>\` paths; prefix any hardcoded \`fetch("/api/...")\` or public \`/images/...\` calls if needed so they respect \`/${route.slug}\`.`
      : framework === "vite"
      ? `1. **Vite Base Path & Router (\`vite.config.ts\`)**:
   - Set \`base: "/${route.slug}/"\` so built assets load from \`/${route.slug}/assets/...\`.
   - If using React Router / TanStack Router, set \`basename="/${route.slug}"\`.`
      : `1. **Static Asset Paths**:
   - Ensure all CSS, JS, and image references use relative paths (\`./...\`) or prefix \`/${route.slug}/...\`.`;

  const seoBlock = route.seoIndexable
    ? `2. **SEO, Canonical & Anti-Duplicate**:
   - Set \`metadataBase: new URL("${publicUrl}")\` and canonical URL to \`${publicUrl}\`.
   - Set OpenGraph \`og:url\` to \`${publicUrl}\` and use full URLs for \`og:image\` (\`${publicUrl}/og.png\` or CDN URL).
   - Add \`X-Robots-Tag: noindex\` when served directly on \`*.vercel.app\` (optional header check on \`host\`) so Google only indexes \`${publicUrl}\`.`
    : `2. **SEO (Non-Indexable)**:
   - Add \`robots: { index: false, follow: false }\` (or \`X-Robots-Tag: noindex\`) since this route is marked non-indexable.`;

  let targetHost = "";
  try {
    targetHost = new URL(route.targetUrl).host;
  } catch {
    targetHost = route.targetUrl;
  }

  const redirectBlock =
    framework === "nextjs"
      ? `3. **Direct-Origin Redirect (Anti-Loop)**:
   - Because \`basePath: "/${route.slug}"\` causes \`/\` on \`${targetHost}\` to 404 before \`middleware.ts\` runs, configure \`async redirects()\` in \`next.config.ts\` with \`basePath: false\`:
     - Rule 1 (when user visits \`/${route.slug}/:path*\` directly on \`${targetHost}\`): \`source: "/${route.slug}/:path*"\`, \`basePath: false\`, \`has: [{ type: "host", value: "${targetHost}" }]\`, \`missing: [{ type: "header", key: "x-oktaa-proxy", value: "1" }]\` -> \`destination: "${publicUrl}/:path*"\`, \`permanent: false\`.
     - Rule 2 (when user visits \`/\` or other paths outside \`basePath\` on \`${targetHost}\`): \`source: "/:path*"\`, \`basePath: false\`, \`has: [{ type: "host", value: "${targetHost}" }]\`, \`missing: [{ type: "header", key: "x-oktaa-proxy", value: "1" }]\` -> \`destination: "${publicUrl}"\`, \`permanent: false\`.
   - Note: Do NOT rely on \`x-forwarded-host\` on Vercel (Vercel overwrites it); use \`x-oktaa-proxy: 1\`.`
      : `3. **Direct-Origin Redirect (Anti-Loop)**:
   - In your app entrypoint / \`index.html\`, if \`window.location.hostname !== "web.oktaa.my.id"\` and not \`localhost\` / \`127.0.0.1\`, redirect via \`window.location.replace("${publicUrl}" + remainingPath + window.location.search)\`.`;

  return `Configure/migrate this ${framework.toUpperCase()} project to be served under \`${publicUrl}\` via the centralized reverse proxy (origin: \`${route.targetUrl}\`, \`stripPrefix: ${route.stripPrefix}\`).

${frameworkConfig}

${seoBlock}

${redirectBlock}

4. **Origin & Storage Isolation**:
   - Because all projects under \`${BASE_HUB_URL}/*\` share the same browser origin, namespace \`localStorage\` keys with \`${route.slug}:\` and scope any auth cookies to \`Path=/${route.slug}\`.
   - Verify production build passes and all assets/links work at \`${publicUrl}\`.`;
}

export const CLOUDFLARE_WORKER_SCRIPT = `// Cloudflare Worker for web.oktaa.my.id/*
// Bindings / Env:
// - ROUTES_API (optional var, defaults to "https://oktaa.my.id/api/path-routes")

const DEFAULT_ROUTES_API = "https://oktaa.my.id/api/path-routes";

async function loadRoutes(env) {
  const apiUrl = (env && env.ROUTES_API) || DEFAULT_ROUTES_API;
  const res = await fetch(apiUrl, { cf: { cacheTtl: 30, cacheEverything: true } });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.routes) ? data.routes : [];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const routes = await loadRoutes(env);

    // Dynamic sitemap.xml for web.oktaa.my.id
    if (url.pathname === "/sitemap.xml") {
      const urls = routes
        .filter((r) => r.seoIndexable)
        .map((r) => \`  <url><loc>https://web.oktaa.my.id/\${r.slug}</loc></url>\`)
        .join("\\n");
      const xml = \`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
\${urls}
</urlset>\`;
      return new Response(xml, {
        headers: { "Content-Type": "application/xml; charset=utf-8" },
      });
    }

    const segments = url.pathname.split("/").filter(Boolean);
    const firstSegment = segments[0] || "";
    const matched = routes.find((r) => r.slug === firstSegment);

    if (!matched) {
      return new Response("Route not found on web.oktaa.my.id", { status: 404 });
    }

    const origin = new URL(matched.targetUrl);
    const targetPath = matched.stripPrefix
      ? "/" + segments.slice(1).join("/")
      : url.pathname;

    const proxiedUrl = new URL(targetPath + url.search, origin.origin);
    const headers = new Headers(request.headers);
    headers.set("Host", origin.host);
    headers.set("X-Forwarded-Host", url.host);
    headers.set("X-Forwarded-Proto", "https");
    headers.set("X-Oktaa-Proxy", "1");

    return fetch(proxiedUrl.toString(), {
      method: request.method,
      headers,
      body: request.method !== "GET" && request.method !== "HEAD" ? request.body : undefined,
      redirect: "manual",
    });
  },
};`;
