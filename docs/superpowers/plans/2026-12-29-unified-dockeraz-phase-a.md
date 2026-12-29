# Unified DockerAZ + dashboard-oktaa (Phase A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate DockerAZ service management, lifecycle actions, and deployment logs into `dashboard-oktaa` (`/deployments`) via an authenticated server-side Next.js proxy so the dashboard UI runs entirely on Vercel Edge while Homelab serves lightweight JSON APIs.

**Architecture:** `dashboard-oktaa` renders `/deployments` using Astryx components and calls `/api/dockeraz/*` Route Handlers. Those Route Handlers verify the admin `token` cookie, validate payloads with Zod, and forward requests to `DOCKERAZ_API_URL` (`https://dockeraz.oktaa.my.id`) with a server-only `DOCKERAZ_API_TOKEN` bearer header.

**Tech Stack:** Next.js 16 App Router, TypeScript (strict), Zod, Astryx Design (`@astryxdesign/core`), Bun.

**Spec:** [2026-12-29-unified-dockeraz-dashboard-design.md](../specs/2026-12-29-unified-dockeraz-dashboard-design.md)

## Scope Note

This plan covers **Phase A** (inside `dashboard-oktaa`). **Phase B** (`DockerAZ` Go engine changes: `-headless` mode, GHCR prebuilt image pull, `--cpus`/`--memory` build guards, and Traefik `app.oktaa.my.id/<slug>` label generation) lives in a separate repository (`d:\Code\04-playgrounds\dockeraz`) and should be planned/executed in its own session inside that workspace.

## Global Constraints

- Package manager: `bun` only (`bun run build`, `bun test`).
- UI library: Astryx Design (`@astryxdesign/core`) — no raw `<div>` layout wrappers where Astryx primitives apply, no inline `style={{...}}`, verify with `bunx @astryxdesign/cli@0.7.36 doctor` (`fail: 0`).
- TypeScript strict mode: no `any`; validate all API bodies with Zod in `src/lib/schemas.ts`.
- Security: `DOCKERAZ_API_URL` and `DOCKERAZ_API_TOKEN` are **server-only** env vars (never `NEXT_PUBLIC_*`, never sent to browser).
- Standard response type for client helpers/mutations: handle structured error messages cleanly with `ActionResponse<T>` or thrown typed errors.
- Compatibility: Do not modify existing `path_routes` (`web.oktaa.my.id/*`), `projects`, or `links` behavior.

## Review Focus

1. **Missing/unconfigured `DOCKERAZ_API_URL` or `DOCKERAZ_API_TOKEN`:** Proxy returns HTTP `503` with a clear configuration message rather than crashing or leaking env details; `/deployments` renders a clean `EmptyState` explaining how to configure env vars.
2. **Unauthenticated request to `/api/dockeraz/*`:** Missing `token` cookie returns HTTP `401` immediately before touching the Homelab Tunnel.
3. **Homelab offline / Cloudflare Tunnel timeout:** Proxy applies an `AbortSignal.timeout(10000)` and returns HTTP `502`/`504` JSON cleanly instead of hanging indefinitely.
4. **Path traversal or disallowed upstream endpoints in `[...path]`:** Proxy validates allowed path prefixes/segments (`services`, `deployments`, `logs`, `health`) and rejects `..` or unexpected paths with HTTP `400`/`403`.
5. **Sensitive env/secret redaction:** UI masks env var values by default and never logs `DOCKERAZ_API_TOKEN` or service secrets to the console.

---

## File Structure

- Modify: `src/app/types.ts` — Add `DockerAZService`, `DockerAZDeployment`, `DockerAZDeployMode`, and `DockerAZHealth`.
- Modify: `src/lib/schemas.ts` — Add `dockerazServiceSchema` and `dockerazActionSchema`.
- Create: `src/lib/dockeraz/client.ts` — Server-only fetch wrapper (`proxyDockerAZRequest`, path allowlist validation, 10s timeout, env check).
- Create: `src/app/api/dockeraz/[...path]/route.ts` — Authenticated Next.js Route Handler (`GET`, `POST`, `PUT`, `DELETE`) forwarding to DockerAZ.
- Create: `src/lib/service/dockeraz/dockeraz.ts` — Client-side typed API helper calling `/api/dockeraz/*` and export from `src/lib/service/index.ts`.
- Create: `src/components/features/deployments/deploymentTable.tsx` — Astryx `Table` with search, status filter, `app.oktaa.my.id/<slug>` link, and lifecycle actions (Deploy, Restart, Stop, Logs, Edit, Delete).
- Create: `src/components/features/deployments/deploymentForm.tsx` — Astryx form for creating/editing a DockerAZ service (name/slug, deploy mode `image` vs `git`, image/repo URL, port, `stripPrefix`, optional custom domain, CPU/memory limits, env vars).
- Create: `src/components/features/deployments/deploymentLogsDialog.tsx` — Astryx `Dialog` displaying service/deployment logs with refresh button.
- Create: `src/app/(dashboard)/deployments/page.tsx` — Main `/deployments` page composing header, engine status banner, form card, and table card.
- Modify: `src/components/layout/sidebar.tsx` — Add `Deployments` item under the `System` group.
- Modify: `src/proxy.ts` — Add `"/deployments"` to `PROTECTED_ROUTES` and `"/deployments/:path*"` to `config.matcher`.
- Modify: `.env.example` (create if absent) — Document `DOCKERAZ_API_URL` and `DOCKERAZ_API_TOKEN`.

---

### Task 1: Types, Zod Schemas & Server-Side DockerAZ Client

**Files:**
- Modify: `src/app/types.ts`
- Modify: `src/lib/schemas.ts`
- Create: `src/lib/dockeraz/client.ts`
- Test: `src/lib/dockeraz/client.test.ts`

**Interfaces:**
- Produces:
  - Types in `src/app/types.ts`: `DockerAZDeployMode = "image" | "git"`, `DockerAZService`, `DockerAZDeployment`, `DockerAZHealth`.
  - Schemas in `src/lib/schemas.ts`: `dockerazServiceSchema`, `type DockerAZServiceFormData`.
  - Functions in `src/lib/dockeraz/client.ts`:
    - `validateDockerAZPath(segments: string[]): string | null` (returns normalized path like `"services/my-app/deploy"` or `null` if invalid/disallowed)
    - `getDockerAZConfig(): { url: string; token: string } | null`
    - `forwardToDockerAZ(options: { path: string; method: string; search?: string; body?: string }): Promise<Response>`

- [ ] **Step 1: Write unit tests for `validateDockerAZPath` in `src/lib/dockeraz/client.test.ts`**

```ts
import { describe, expect, test } from "bun:test";
import { validateDockerAZPath } from "./client";

describe("validateDockerAZPath", () => {
  test("allows valid DockerAZ API paths", () => {
    expect(validateDockerAZPath(["services"])).toBe("services");
    expect(validateDockerAZPath(["services", "parking", "deploy"])).toBe("services/parking/deploy");
    expect(validateDockerAZPath(["services", "parking", "deployments", "uuid-1", "logs"])).toBe(
      "services/parking/deployments/uuid-1/logs"
    );
    expect(validateDockerAZPath(["logs"])).toBe("logs");
    expect(validateDockerAZPath(["health"])).toBe("health");
  });

  test("rejects empty, traversal, or disallowed root paths", () => {
    expect(validateDockerAZPath([])).toBeNull();
    expect(validateDockerAZPath(["..", "etc", "passwd"])).toBeNull();
    expect(validateDockerAZPath(["services", ".."])).toBeNull();
    expect(validateDockerAZPath(["auth", "users"])).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/lib/dockeraz/client.test.ts`
Expected: FAIL (module `./client` not found).

- [ ] **Step 3: Add types to `src/app/types.ts` and Zod schema to `src/lib/schemas.ts`**

Add `DockerAZDeployMode`, `DockerAZService` (`name`, `slug`, `deployMode`, `image?`, `repoUrl?`, `branch?`, `port`, `stripPrefix`, `customDomain?`, `cpuLimit?`, `memoryLimit?`, `status`, `envVars?`, `updatedAt?`), `DockerAZDeployment` (`id`, `serviceName`, `status`, `createdAt`, `commit?`), and `DockerAZHealth` (`status`, `version?`, `headless?`) to `src/app/types.ts`.
Add `dockerazServiceSchema` validating lowercase kebab-case `slug`, positive integer `port`, optional URL/image depending on `deployMode`, boolean `stripPrefix`, optional resource limits, and `envVars` array `{ key: string; value: string }` to `src/lib/schemas.ts`.

- [ ] **Step 4: Implement `src/lib/dockeraz/client.ts`**

Implement `validateDockerAZPath` (allowlist first segment: `services`, `deployments`, `logs`, `health`; reject `..`, empty segments, or unsafe characters), `getDockerAZConfig` (reads `process.env.DOCKERAZ_API_URL` and `process.env.DOCKERAZ_API_TOKEN`, strips trailing slash), and `forwardToDockerAZ` (adds `Authorization: Bearer <token>`, `Content-Type: application/json`, and `signal: AbortSignal.timeout(10000)`).

- [ ] **Step 5: Run test to verify it passes**

Run: `bun test src/lib/dockeraz/client.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit Task 1**

```bash
git add src/app/types.ts src/lib/schemas.ts src/lib/dockeraz/client.ts src/lib/dockeraz/client.test.ts
git commit -m "feat(dockeraz): add types, schemas, and server-side client"
```

---

### Task 2: Authenticated Next.js Server-Side Proxy Route

**Files:**
- Create: `src/app/api/dockeraz/[...path]/route.ts`

**Interfaces:**
- Consumes: `getDockerAZConfig`, `validateDockerAZPath`, `forwardToDockerAZ` from `@/lib/dockeraz/client`.
- Produces: Route Handlers `GET`, `POST`, `PUT`, `DELETE` at `/api/dockeraz/*`.

- [ ] **Step 1: Implement `src/app/api/dockeraz/[...path]/route.ts`**

For every HTTP method:
1. Check `req.cookies.get("token")?.value`; if missing, return `401 { error: "Unauthorized" }`.
2. Call `validateDockerAZPath(params.path)`; if `null`, return `400 { error: "Invalid or disallowed DockerAZ path" }`.
3. Call `getDockerAZConfig()`; if `null`, return `503 { error: "DockerAZ API is not configured" }`.
4. Forward request via `forwardToDockerAZ` with optional raw body (`POST`/`PUT`) and `req.nextUrl.search`.
5. Catch timeout (`AbortError`/`TimeoutError`) → return `504 { error: "DockerAZ engine timed out" }`; other network errors → return `502 { error: "Unable to reach DockerAZ engine" }`.
6. Return upstream status and body with `Cache-Control: no-store`.

- [ ] **Step 2: Run TypeScript & build check**

Run: `bunx tsc --noEmit`
Expected: Exit code `0`.

- [ ] **Step 3: Commit Task 2**

```bash
git add "src/app/api/dockeraz/[...path]/route.ts"
git commit -m "feat(dockeraz): add authenticated server-side API proxy route"
```

---

### Task 3: Client-Side Service Layer

**Files:**
- Create: `src/lib/service/dockeraz/dockeraz.ts`
- Modify: `src/lib/service/index.ts`

**Interfaces:**
- Consumes: `/api/dockeraz/*` HTTP endpoints and types `DockerAZService`, `DockerAZDeployment`, `DockerAZHealth`, `DockerAZServiceFormData`.
- Produces:
  - `getDockerAZHealth(): Promise<DockerAZHealth>`
  - `getDockerAZServices(): Promise<DockerAZService[]>`
  - `createDockerAZService(data: DockerAZServiceFormData): Promise<DockerAZService>`
  - `updateDockerAZService(name: string, data: Partial<DockerAZServiceFormData>): Promise<DockerAZService>`
  - `deleteDockerAZService(name: string): Promise<void>`
  - `triggerDockerAZAction(name: string, action: "deploy" | "stop" | "restart"): Promise<void>`
  - `getDockerAZServiceLogs(name: string): Promise<string>`

- [ ] **Step 1: Implement `src/lib/service/dockeraz/dockeraz.ts`**

Use native `fetch` with a small helper `requestDockerAZ<T>(path, init)` that throws an `Error` carrying the server JSON `error` message and HTTP status (so `/deployments` can distinguish `503` unconfigured from `502` Homelab offline).

- [ ] **Step 2: Re-export from `src/lib/service/index.ts`? Note global rule "NO Barrel Files" — check existing pattern in `src/lib/service/`**

Import directly from `@/lib/service/dockeraz/dockeraz` in `/deployments` components if no barrel exists; otherwise match the existing pattern in `src/lib/service/index.ts`.

- [ ] **Step 3: Commit Task 3**

```bash
git add src/lib/service/dockeraz/dockeraz.ts
git commit -m "feat(dockeraz): add client service helpers for /api/dockeraz"
```

---

### Task 4: Astryx `/deployments` UI Components & Page

**Files:**
- Create: `src/components/features/deployments/deploymentTable.tsx`
- Create: `src/components/features/deployments/deploymentForm.tsx`
- Create: `src/components/features/deployments/deploymentLogsDialog.tsx`
- Create: `src/app/(dashboard)/deployments/page.tsx`

**Interfaces:**
- Consumes: Client helpers from `@/lib/service/dockeraz/dockeraz`, `dockerazServiceSchema` from `@/lib/schemas`, Astryx components (`Table`, `Card`, `VStack`, `HStack`, `Grid`, `Heading`, `Text`, `TextInput`, `Selector`, `Switch`, `Button`, `IconButton`, `Badge`, `Banner`, `Dialog`, `DialogHeader`, `AlertDialog`, `EmptyState`, `Skeleton`, `Divider`, `Link`).
- Produces: Complete `/deployments` page.

- [ ] **Step 1: Create `deploymentLogsDialog.tsx`**

Astryx `Dialog` with `DialogHeader` (`Logs: <serviceName>`), refresh `Button`, and scrollable monospace log viewer (`<pre>`). Shows loading `Skeleton` while fetching and error `Banner` on failure.

- [ ] **Step 2: Create `deploymentForm.tsx`**

React Hook Form + `zodResolver(dockerazServiceSchema)`. Fields:
- `name` & `slug` (shows live preview `https://app.oktaa.my.id/<slug>`)
- `deployMode` `Selector` (`image` "Prebuilt Image (GHCR / Recommended)" vs `git` "Git Build (Homelab)")
- Conditional input: `image` (when `image`) or `repoUrl` + `branch` (when `git`)
- `port`, `cpuLimit`, `memoryLimit`, `customDomain` (optional override)
- `stripPrefix` `Switch` (`Strip /<slug> prefix before container`)
- Dynamic `envVars` list (value input uses `type="password"` by default)

- [ ] **Step 3: Create `deploymentTable.tsx`**

Search `TextInput` (`type="search"`, `hasClear`), Status `Selector` (`all`, `running`, `stopped`, `error`), `Table` columns:
- **Service** (`name` + `deployMode` subtitle)
- **Public URL** (`https://app.oktaa.my.id/<slug>` or `customDomain`)
- **Status** (`Badge`: `success` running, `warning` deploying, `neutral` stopped, `error` failed)
- **Actions** (`Deploy`, `Restart`/`Stop`, `Logs`, `Edit`, `Delete` with `AlertDialog` confirmation)

- [ ] **Step 4: Create `src/app/(dashboard)/deployments/page.tsx`**

Header (`Deployments` + subtitle `Manage DockerAZ services on app.oktaa.my.id` + `Refresh` & `New Service` buttons).
States: loading `Skeleton`, `503` unconfigured `EmptyState` (listing `DOCKERAZ_API_URL` and `DOCKERAZ_API_TOKEN`), `502`/`504` Homelab unreachable `EmptyState` with `Retry` button, and normal table + collapsible form `Card`.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/components/features/deployments/ "src/app/(dashboard)/deployments/page.tsx"
git commit -m "feat(deployments): add Astryx UI for managing DockerAZ services"
```

---

### Task 5: Navigation, Route Protection, Env Docs & Verification

**Files:**
- Modify: `src/components/layout/sidebar.tsx`
- Modify: `src/proxy.ts`
- Modify: `.env.example` (create if absent)

- [ ] **Step 1: Add `Deployments` link in `src/components/layout/sidebar.tsx` under `System` group**

Use `ServerStackIcon` (outline/solid from `@heroicons/react/24`) pointing to `href: "/deployments"`.

- [ ] **Step 2: Add `"/deployments"` to `PROTECTED_ROUTES` and `"/deployments/:path*"` to `config.matcher` in `src/proxy.ts`**

- [ ] **Step 3: Document server-only env vars in `.env.example`**

```env
# DockerAZ Homelab Engine (Server-side only — never expose as NEXT_PUBLIC_)
DOCKERAZ_API_URL=https://dockeraz.oktaa.my.id
DOCKERAZ_API_TOKEN=
```

- [ ] **Step 4: Run tests, Astryx doctor, and production build**

Run: `bun test && bunx @astryxdesign/cli@0.7.36 doctor && bun run build`
Expected: All tests pass, `doctor` reports `fail: 0`, and `next build` succeeds including `/deployments` and `/api/dockeraz/[...path]`.

- [ ] **Step 5: Commit and push**

```bash
git add src/components/layout/sidebar.tsx src/proxy.ts .env.example
git commit -m "feat(deployments): wire sidebar nav, auth proxy, and env docs"
git push origin main
```
