# cvkit Z Account + Local-First Guest Mode + Legacy Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate `cvkit` completely onto Z Account (`https://account.zalize.com`), make the entire resume builder usable without logging in via a `local_*` hybrid local-first store with seamless cloud sync, delete all legacy v1/auth/billing/duplicate baggage, fix every identified bug, and deliver configurable multi-provider LLM + iterative page-count fitting.

**Architecture:** Vendor the zero-dependency `@zalize/auth` Web Crypto SDK into `shared/zalize-auth/`, rewrite backend auth around Ed25519 JWKS (via `ZACCOUNT` Service Binding with HTTPS fallback) plus SHA-256 hashed personal MCP tokens (`cvk_*`), and unify all active D1 tables on Z Account `sub` (`TEXT`). On the frontend, remove the login gate completely and introduce a hybrid repository (`localStore` for `local_*` IDs + Cloud API for signed-in cloud IDs) with idempotent Guest → Cloud sync. Harden `POST /api/export` so headless Chromium only renders server-generated Markdown HTML with JS disabled and same-origin asset restriction.

**Tech Stack:** React 19, Vite 8, Tailwind CSS v4, TypeScript, CodeMirror 6, Milkdown, dnd-kit, Cloudflare Pages Functions, Hono, Drizzle ORM, Zod, D1, KV, Cloudflare Browser Rendering (`@cloudflare/puppeteer`), Vitest + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-20-zaccount-guest-overhaul-design.md`

## Global Constraints

- Brand name is `cvkit`; sole production domain is `https://codecv.zalize.com` (never `cvkit.zalize.com` or `v2` / `replica`).
- Package manager is `npm` at repo root (`package-lock.json`); zero runtime dependencies added for Z Account auth (pure Web Crypto `Ed25519` / `SHA-256`).
- All 114 templates must pass the three CI gates (`npm run gate`: Vitest surgical roundtrip + render contract + `verify-render.mjs` 0 regressions).
- C-end membership (`tier: free | pro | max`, quotas: Free=3 resumes / 10 initial AI + 3 daily checkin / watermark; Pro=20 resumes / unlimited AI / no watermark; Max=unlimited / unlimited AI / no watermark) is strictly decoupled from Staff RBAC (`canReadAdmin`: `super_admin | admin | operator | viewer | zaccount:console`; `canWriteAdmin`: `super_admin | admin | zaccount:users:write`).
- Copy across Web UI and SSR SEO pages advertises `PDF / PNG / Markdown` export only (no false `Word / docx` claims).
- Unauthenticated users are never auto-redirected to `account.zalize.com`.

## Review Focus

1. **Expired or mismatched-issuer/audience JWT & JWKS key rotation**: a token with an unknown `kid` triggers exactly one JWKS refresh; expired tokens (past 30s skew), wrong `iss`/`aud`, or `email_verified !== true` return 401/403 (pinned in Task 1 `shared/zalize-auth/server.test.ts`).
2. **Untrusted input to unauthenticated `/api/export`**: malicious `<script>` / `<img>` tags in `md` or non-`data:image/*` / oversized `photo` URLs must never reach Chromium unescaped or trigger external network fetches (pinned in Task 3 `functions/api/_export.test.ts`).
3. **Z Account `viewer` / `operator` attempting admin mutation**: `GET /api/admin/*` succeeds for `viewer`, while `PATCH /api/admin/users/:id` returns `403` (pinned in Task 4 `functions/api/api.test.ts`).
4. **Post-login return to `/?r=local_r_*` and Free-quota-capped partial sync**: after signing in, opening a `local_*` resume still loads from `localStore` without 404, and when batch sync hits the 3-resume Free cap, remaining unsynced local resumes stay intact and visible in `localStore` with their `selections`/`progress` links preserved (pinned in Task 5 `web/src/core/sync.test.ts`).
5. **Existing manually-edited resume + `MasterLibrary` selection changes**: toggling items on an existing resume persists `resume_selection` without silently overwriting manual/AI `contentMd`, offering an explicit recompose action instead (pinned in Task 7 `web/src/features/resume/editorSelection.test.ts`).

---

## File Structure

### Delete
- `functions/_mth/` (entire 18-file duplicate directory)
- `functions/_lib.js` (unused legacy helper)
- `functions/_compose.ts` (moved to `shared/compose.ts`)
- `web/public/` (duplicate 114 seeds + unused `_redirects`)
- `scripts/normalize-tpl.mjs` (obsolete v1→v2 script)
- `web/src/features/vip/VipPage.tsx` (replaced by `web/src/features/account/AccountPage.tsx`)
- Git-tracked `legacy/` files (`legacy/v1-app/`, `legacy/nuxt-app/`, `legacy/server/`, `legacy/functions/`, `legacy/mcp-do/`, `legacy/.testdb/`, `legacy/docs/`, `legacy/v2-site-test/`, `legacy/README.md`, `legacy/v2-gitignore.txt`)

### Create
- `shared/compose.ts` & `shared/compose.test.ts` — isomorphic `SECTION_TITLE`, `composeResumeMd`, `skinHref`
- `shared/zalize-auth/{types,pkce,client,server,index}.ts` & `shared/zalize-auth/server.test.ts` — vendored zero-dependency `@zalize/auth`
- `migrations/0023_zaccount_overhaul.sql` — new Z Account `TEXT` tables + drop dead v1 tables
- `functions/_quota.ts` — tier quota matrix (`free`/`pro`/`max`), resume count check, AI credit consumption
- `functions/_llm.ts` & `functions/_llm.test.ts` — configurable multi-provider LLM client + JSON extractor
- `functions/_auth.test.ts` — unit tests for JWT + `cvk_*` MCP token auth, RBAC split, cached tier fallback
- `functions/api/_export.test.ts` — unit tests for server-side render export, photo validation, guest IP limit & watermark
- `functions/api/api.test.ts` — unit tests for overhauled Hono API & MCP server
- `web/src/core/auth.ts` — Z Account React auth provider/hook (`useAuth`)
- `web/src/core/localStore.ts` & `web/src/core/localStore.test.ts` — `cvkit:guest:v1` local-first store with `local_*` IDs
- `web/src/core/repo.ts` — hybrid local + cloud repository
- `web/src/core/sync.ts` & `web/src/core/sync.test.ts` — idempotent Guest → Cloud full & single-resume sync
- `web/src/components/LoginPromptModal.tsx` — lightweight login prompt modal for cloud/AI-only actions
- `web/src/features/account/AccountPage.tsx` — Z Account profile, entitlements, `ZAL-*` redeem, `cvk_*` MCP token management
- `web/src/features/resume/editorSelection.ts` & `web/src/features/resume/editorSelection.test.ts` — pure selection hydration & manual-edit protection helpers

### Modify
- `wrangler.toml`, `vitest.config.ts`, `.gitignore`
- `functions/schema.ts`, `functions/_auth.ts`, `functions/_paper.ts`, `functions/api/_export.ts`, `functions/api/_mcp.ts`, `functions/api/[[route]].ts`
- `services/renderer/src/index.ts`
- `functions/t/[id].ts`, `functions/jianli/index.ts`, `functions/jianli/[slug]/{index,fanwen,zenmexie}.ts`, `functions/_seo/{data,render}.ts`
- `web/index.html`, `web/src/core/storage.ts`, `web/src/core/api/client.ts`, `web/src/App.tsx`
- `web/src/features/landing/Landing.tsx`, `web/src/features/admin/AdminPage.tsx`, `web/src/features/templates/TemplateGallery.tsx`, `web/src/features/resume/{composer,EditorPage,PreviewPane,AiPanel,ResumeList}.tsx`, `web/src/features/master/MasterLibrary.tsx`, `web/src/features/progress/ProgressPage.tsx`, `web/src/features/community/CommunityPage.tsx`, `web/src/features/builder/BuilderChat.tsx`
- `README.md`, `docs/{ARCHITECTURE,HANDOFF,STANDARDS}.md`, `migrations/README.md`, `.agents/skills/cvkit/SKILL.md`

---

### Task 1: Legacy Cleanup, Shared Composer & Vendored Z Account Auth SDK

**Files:**
- Delete: `functions/_mth/`, `functions/_lib.js`, `functions/_compose.ts`, `web/public/`, `scripts/normalize-tpl.mjs`, git-tracked `legacy/` files
- Create: `shared/compose.ts`, `shared/compose.test.ts`, `shared/zalize-auth/{types,pkce,client,server,index}.ts`, `shared/zalize-auth/server.test.ts`
- Modify: `web/src/features/resume/composer.ts`, `functions/api/[[route]].ts`, `functions/api/_mcp.ts`, `vitest.config.ts`, `.gitignore`

**Interfaces:**
- Produces `shared/compose.ts`:
  - `SECTION_TITLE: Record<string, string>`
  - `composeResumeMd(opts: { title: string; headLine?: string; items: { section: string; title: string; contentMd: string; ord?: number }[] }): string`
  - `skinHref(templateId: string): string`
- Produces `shared/zalize-auth/index.ts`:
  - `createZalizeAuthClient(options?: ZalizeAuthClientOptions)`
  - `createZalizeVerifier(options?: ZalizeVerifierOptions)`
  - `extractBearerToken`, `hasPermission`, `hasAnyPermission`, `requirePermission`, `ZalizeAuthError`, all types from `types.ts`

- [ ] **Step 1: Update `vitest.config.ts` to include `shared/**/*.test.ts` and `functions/**/*.test.ts`**

Edit `vitest.config.ts` so `test.include` is `['web/src/**/*.test.ts', 'shared/**/*.test.ts', 'functions/**/*.test.ts']`.

- [ ] **Step 2: Write failing tests for `shared/compose.ts` and `shared/zalize-auth/server.ts`**

Create `shared/compose.test.ts` verifying:
- `composeResumeMd` sorts items by `ord`, groups by `section` with `SECTION_TITLE`, wraps plain `contentMd` in `::: start` / `**title**` / `:::` / body / `::: end`, and preserves items whose `contentMd` already contains `:::`.
- `skinHref('cv-22') === '/css/style_22.css'` and `skinHref('10front_end') === '/css/style_10front_end.css'`.

Create `shared/zalize-auth/server.test.ts` using Web Crypto `crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])` to mint real EdDSA JWTs and assert:
- Valid JWT verifies and extracts `id`, `email`, `name`, `role`, `permissions`, `tier`, `plan`.
- Expired JWT (past `clockSkewSeconds: 30`) rejects with `ZalizeAuthError` code `token_expired` (401).
- Wrong `iss` or wrong `aud` rejects with `invalid_issuer` / `invalid_audience` (401).
- Unverified email (`email_verified: false`) rejects with `email_unverified` (403).
- Unknown `kid` triggers exactly one forced JWKS refresh and succeeds after key rotation.

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run shared/compose.test.ts shared/zalize-auth/server.test.ts`
Expected: FAIL (missing modules).

- [ ] **Step 4: Implement `shared/compose.ts` and vendor `shared/zalize-auth/`**

1. Create `shared/compose.ts` combining `functions/_compose.ts` and `web/src/features/resume/composer.ts` (`ord` sorting + `SECTION_TITLE` + `composeResumeMd` + `skinHref`).
2. Update `web/src/features/resume/composer.ts` to re-export `skinHref`, `composeMd` (wrapping `composeResumeMd`), `SECTION_TITLE`, and keep `templateMeta(id)`.
3. Update `functions/api/[[route]].ts` and `functions/api/_mcp.ts` imports from `../_compose` → `../../shared/compose`.
4. Copy `zalize-infra/packages/auth/src/{types,pkce,client,server,index}.ts` into `shared/zalize-auth/`, using extensionless relative imports (`'./pkce'`, `'./types'`, `'./client'`, `'./server'`) so Vite, Vitest, and Wrangler esbuild all bundle cleanly.

- [ ] **Step 5: Delete dead & legacy tracked files**

Remove:
- `functions/_mth/`
- `functions/_lib.js`
- `functions/_compose.ts`
- `web/public/`
- `scripts/normalize-tpl.mjs`
- All git-tracked files under `legacy/` via `git rm -r` (leaving untracked/gitignored `legacy/archived-repos/` untouched on local disk if present; keep `legacy/archived-repos/` in `.gitignore`).

- [ ] **Step 6: Run tests and full gate to verify**

Run: `npm run gate`
Expected: All Vitest tests pass (including `shared/compose.test.ts` and `shared/zalize-auth/server.test.ts`) and `verify-render.mjs` reports `regression=0`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "refactor: remove legacy baggage, unify shared composer, and vendor zalize-auth"
```

---

### Task 2: D1 Schema Overhaul, Z Account Auth, Quotas & Configurable LLM Module

**Files:**
- Create: `migrations/0023_zaccount_overhaul.sql`, `functions/_quota.ts`, `functions/_llm.ts`, `functions/_auth.test.ts`, `functions/_llm.test.ts`
- Modify: `wrangler.toml`, `functions/schema.ts`, `functions/_auth.ts`

**Interfaces:**
- Consumes: `shared/zalize-auth` (`createZalizeVerifier`, `extractBearerToken`, `ZalizeAuthError`, types)
- Produces `functions/schema.ts`: Drizzle table exports `masterResume`, `resumeItem`, `itemVariant`, `resume`, `resumeSelection`, `resumeExtra`, `resumeVersion`, `userState`, `mcpTokens`, `userCheckins`, `userFavorites`, `jobProgress`, `jobProgressEvents`, `posts`, `postComments`, `postReactions`, `mianjingEntries`, `opsEvents`.
- Produces `functions/_auth.ts`:
  - `export interface AuthPrincipal { userId: string; email: string; name: string; role: ZalizeRole; permissions: string[]; tier: MembershipTier; plan: string | null; authKind: 'jwt' | 'mcp_token'; rawToken: string }`
  - `export interface AuthEnv { DB: D1Database; UPSTASH_KV: KVNamespace; ZACCOUNT?: Fetcher; ZACCOUNT_ISSUER?: string; ZACCOUNT_SERVICE_TOKEN?: string }`
  - `export function sha256Hex(input: string): Promise<string>`
  - `export function generateMcpToken(): Promise<{ raw: string; prefix: string; hash: string }>` (`raw` starts with `cvk_`, 32 random bytes hex)
  - `export function ensureUserState(db: D1Database, p: { userId: string; email?: string; name?: string }): Promise<{ user_id: string; email: string; name: string; ai_credits: number; cached_tier: string; cached_tier_expires_at: number | null }>`
  - `export function resolvePrincipal(request: Request, env: AuthEnv, opts?: { allowMcpToken?: boolean }): Promise<AuthPrincipal | null>`
  - `export function resolveEffectiveEntitlements(env: AuthEnv, principal: AuthPrincipal, opts?: { bypassCache?: boolean }): Promise<{ tier: MembershipTier; isPro: boolean; primaryPlan: string | null; expiresAt: string | null; isLifetime: boolean }>`
  - `export function canReadAdmin(p: AuthPrincipal | null): boolean`
  - `export function canWriteAdmin(p: AuthPrincipal | null): boolean`
- Produces `functions/_quota.ts`:
  - `export const QUOTA_BY_TIER: Record<MembershipTier, { cv: number; watermark: boolean; unlimitedAi: boolean }>` (`free: { cv: 3, watermark: true, unlimitedAi: false }`, `pro: { cv: 20, watermark: false, unlimitedAi: true }`, `max: { cv: -1, watermark: false, unlimitedAi: true }`)
  - `export function isPaidTier(tier: MembershipTier): boolean`
  - `export function enforceResumeQuota(db: D1Database, userId: string, tier: MembershipTier): Promise<{ ok: true } | { ok: false; quota: number }>`
  - `export function consumeAiCredit(db: D1Database, userId: string, tier: MembershipTier): Promise<{ ok: true; remaining: number | null } | { ok: false }>`
- Produces `functions/_llm.ts`:
  - `export interface LlmEnv { LLM_BASE_URL?: string; LLM_MODEL?: string; LLM_API_KEY?: string; GP_LLM_API_KEY?: string; DB?: D1Database }`
  - `export function resolveLlmConfig(env: LlmEnv): { baseUrl: string; model: string; apiKey: string } | null`
  - `export function callLlm(env: LlmEnv, opts: { messages: { role: 'system' | 'user' | 'assistant'; content: string }[]; temperature?: number; timeoutMs?: number; tag?: string; userId?: string; waitUntil?: (p: Promise<unknown>) => void }): Promise<{ ok: true; text: string } | { ok: false; status: number; code: string; error: string }>`
  - `export function extractJsonObject<T = any>(raw: string): T | null`

- [ ] **Step 1: Write failing tests `functions/_auth.test.ts` and `functions/_llm.test.ts`**

In `functions/_auth.test.ts`:
- Test `generateMcpToken()` produces `cvk_` prefix, 12-char `prefix`, and matching `sha256Hex(raw) === hash`.
- Test `canReadAdmin` returns `true` for `super_admin`, `admin`, `operator`, `viewer`, and `zaccount:console`, and `false` for `user` and `authKind: 'mcp_token'`.
- Test `canWriteAdmin` returns `true` ONLY for `super_admin`, `admin`, or `zaccount:users:write` (and `false` for `viewer`, `operator`, `user`, `mcp_token`).
- Test `resolvePrincipal` with mocked D1 + `ZACCOUNT` fetcher: verifies EdDSA JWT, verifies `cvk_*` token when `allowMcpToken: true` and rejects `cvk_*` when `allowMcpToken: false`.
- Test `resolveEffectiveEntitlements`: uses `ZACCOUNT` `/api/entitlements?app=cvkit` when available, falls back to `user_state.cached_tier` for `cvk_*` when `ZACCOUNT_SERVICE_TOKEN` is absent, and ignores expired `cached_tier_expires_at`.
- Test `QUOTA_BY_TIER`: `free.cv === 3`, `pro.cv === 20`, `max.cv === -1`.

In `functions/_llm.test.ts`:
- Test `resolveLlmConfig` prefers `LLM_API_KEY`, falls back to `GP_LLM_API_KEY`, trims trailing slashes on `LLM_BASE_URL`, returns `null` when key is missing.
- Test `callLlm` returns `{ ok: false, status: 503, code: 'llm_not_configured' }` when API key missing, and `{ ok: false, status: 502 }` on upstream non-OK status.
- Test `extractJsonObject` extracts JSON wrapped in prose or ```json fences and returns `null` on malformed input.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run functions/_auth.test.ts functions/_llm.test.ts`
Expected: FAIL (missing modules / exports).

- [ ] **Step 3: Write `migrations/0023_zaccount_overhaul.sql`, update `wrangler.toml`, and rewrite `functions/schema.ts`**

1. Add `[[services]]` entry `binding = "ZACCOUNT"`, `service = "zalize-account"` to `wrangler.toml`.
2. Write `migrations/0023_zaccount_overhaul.sql` creating `user_state` (with `cached_tier`, `cached_tier_expires_at`), `mcp_tokens`, `user_checkins`, `user_favorites`, `job_progress`, `job_progress_events`, `post_comments`, `post_reactions`, `mianjing_entries` plus indexes, and `DROP TABLE IF EXISTS` for obsolete v1 tables (`users`, `resumes`, `resume_versions`, `orders`, `redeem_codes`, `invites`, `shares`, `notifications`, `feedbacks`, `tpl_favorites`, `checkins`, `progress`, `progress_events`, `comments`, `reactions`, `mianjing_submissions`, `mj_dict`, `template_hidden`, `ad_spaces`, `ads`, `export_events`, `proofread_events`, `admin_seasons`, `topics`).
3. Rewrite `functions/schema.ts` to declare all active tables accurately.

- [ ] **Step 4: Implement `functions/_auth.ts`, `functions/_quota.ts`, and `functions/_llm.ts`**

Implement the exact signatures listed in Interfaces above:
- `functions/_auth.ts`: keep a per-isolate 15s L1 cache map for `resolveEffectiveEntitlements` (keyed by `userId`), invalidate on `bypassCache: true`, and persist fresh resolved tier + expiry back into `user_state.cached_tier` / `cached_tier_expires_at`.
- `functions/_quota.ts`: atomic conditional decrement `UPDATE user_state SET ai_credits = ai_credits - 1, updated_at = ? WHERE user_id = ? AND ai_credits > 0` for free tier to prevent negative race conditions.
- `functions/_llm.ts`: default `LLM_BASE_URL = 'https://api.openai.com/v1'`, default `LLM_MODEL = 'gpt-4o-mini'`, `AbortSignal.timeout(timeoutMs ?? 60000)`, log failures to `ops_events` (`kind = 'ai_fail'`) via `waitUntil`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run functions/_auth.test.ts functions/_llm.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add wrangler.toml migrations/0023_zaccount_overhaul.sql functions/schema.ts functions/_auth.ts functions/_quota.ts functions/_llm.ts functions/_auth.test.ts functions/_llm.test.ts
git commit -m "feat(auth): replace local auth with Z Account JWKS, MCP tokens, quotas, and configurable LLM"
```

---

### Task 3: Hardened Server-Side Export & `cvkit-render` Sandbox

**Files:**
- Modify: `functions/_paper.ts`, `functions/api/_export.ts`, `services/renderer/src/index.ts`
- Create: `functions/api/_export.test.ts`

**Interfaces:**
- Consumes: `functions/_auth.ts` (`resolvePrincipal`, `resolveEffectiveEntitlements`), `functions/_quota.ts` (`isPaidTier`), `shared/compose.ts` (`skinHref`)
- Produces `functions/_paper.ts`:
  - `export function sanitizePhotoDataUrl(photo?: string): string` (returns `''` unless valid `data:image/(jpeg|png|webp);base64,...` and `<= 512_000` chars)
  - `export function sanitizePaperOptions(raw?: unknown): PaperOptions` (whitelists safe `color` hex, `fontSize` 8–24, `lineHeight` 1.0–2.5, `fontFamily` safe charset)
  - `export function renderPaper(markdown: string, seed: TemplateSeed, opts?: PaperOptions, photo?: string): string`
- Produces `functions/api/_export.ts`:
  - `export function renderResume(c: any, input: { md: string; templateId: string; opts?: PaperOptions; photo?: string; type: 'pdf' | 'png'; brand: boolean; targetPages?: number | null }): Promise<RenderOutput | null>`
  - `export function measureResume(c: any, input: { md: string; templateId: string; opts?: PaperOptions; photo?: string; targetPages?: number | null }): Promise<RenderMetrics | null>`
  - `export default function exportRoute()` (handles `POST /api/export` with optional auth: guest 3/min by IP + `brand=true`; signed-in 10/min + `brand=!isPaidTier(tier)`)

- [ ] **Step 1: Write failing tests `functions/api/_export.test.ts`**

Test:
- `sanitizePhotoDataUrl` accepts valid `data:image/jpeg;base64,AAAA`, rejects `https://evil.com/x.png`, `javascript:alert(1)`, `data:image/svg+xml;base64,...`, and payloads > 512KB.
- `sanitizePaperOptions` strips CSS injection strings like `red; } body { display:none` from `color` and `fontFamily`.
- `renderPaper('<script>alert(1)</script>\n## 教育', {})` escapes `<script>` (`&lt;script&gt;`) and produces `.markdown-transform-html.jufe` with `.resume-module`.
- `exportRoute` rejects missing `templateId` or `type === 'docx'` with 400; allows unauthenticated guest up to 3 requests/min (4th returns 429) and always passes `brand: true` (watermark present in rendered HTML sent to `RENDERER` mock); signed-in `pro` user gets `brand: false` and higher 10/min limit.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run functions/api/_export.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `functions/_paper.ts`, `functions/api/_export.ts`, and harden `services/renderer/src/index.ts`**

1. Update `functions/_paper.ts` with `sanitizePhotoDataUrl`, `sanitizePaperOptions`, and full `PaperOptions` pass-through to `createResumePaper`.
2. Refactor `functions/api/_export.ts`:
   - `POST /api/export` validates body with Zod: `{ md: z.string().max(120_000), templateId: z.string().min(1).max(64), opts: z.any().optional(), photo: z.string().optional(), name: z.string().max(120).optional(), type: z.enum(['pdf', 'png']).default('pdf'), targetPages: z.number().int().min(1).max(10).nullable().optional() }`.
   - Calls `resolvePrincipal(c.req.raw, c.env)` optionally; guests rate-limited at 3/min by IP (`rl:exp:guest:${ip}`) with `brand = true`; signed-in users rate-limited at 10/min by `userId` with `brand = !isPaidTier(ent.tier)`.
   - Renders HTML server-side via `renderPaper` + `skinHref(templateId)`, passes to `env.RENDERER.fetch('https://cvkit-render/render', ...)`.
   - Watermark copy strictly `由 cvkit 制作 · codecv.zalize.com`.
3. Harden `services/renderer/src/index.ts`:
   - Accept optional `allowedOrigin?: string` (parsed from `<base href="...">` in HTML if omitted).
   - Call `await page.setJavaScriptEnabled(false)` before `setContent`.
   - Call `await page.setRequestInterception(true)` and abort any request whose URL is not `data:` or `about:` or matching `allowedOrigin` with pathname starting with `/fonts/`, `/css/`, or `/common.css`.

- [ ] **Step 4: Run tests and renderer typecheck**

Run: `npx vitest run functions/api/_export.test.ts` and `cd services/renderer; npm run typecheck`
Expected: Both PASS.

- [ ] **Step 5: Commit**

```bash
git add functions/_paper.ts functions/api/_export.ts functions/api/_export.test.ts services/renderer/src/index.ts
git commit -m "fix(security): render export HTML server-side and sandbox cvkit-render Chromium"
```

---

### Task 4: Overhauled Hono API & MCP Server

**Files:**
- Modify: `functions/api/[[route]].ts`, `functions/api/_mcp.ts`
- Create: `functions/api/api.test.ts`

**Interfaces:**
- Consumes: `functions/_auth.ts`, `functions/_quota.ts`, `functions/_llm.ts`, `functions/api/_export.ts`, `functions/schema.ts`, `shared/compose.ts`
- Produces HTTP API under `/api/*`:
  - Public: `GET /health`, `GET /thumb/:tpl`, `GET /share/:id`, `GET /gallery`, `GET /posts`, `GET /posts/:id`, `GET /mianjing`, `GET /schools`
  - Optional-auth: `POST /export`, `POST /measure`
  - Dual-auth (JWT or `cvk_*`): `ALL /mcp`
  - JWT-protected:
    - `GET /me` → `{ userId, email, name, tier, isPro, plan, expiresAt, isLifetime, resumeCount, cvQuota, aiCredits, checkedToday, streak, canReadAdmin, canWriteAdmin }`
    - `POST /checkin` → `{ ok, first, aiCredits, streak }`
    - `GET /mcp-tokens`, `POST /mcp-tokens` (`{ name }` → `{ id, name, token, prefix, createdAt }`), `DELETE /mcp-tokens/:id`
    - `GET/POST/PATCH /master`, `POST /master/import`, `POST /master/chat`, `GET/POST /master/:id/items`, `PATCH/DELETE /items/:id`, `GET/POST /items/:id/variants`, `PATCH/DELETE /variants/:id`
    - `GET/POST /resumes`, `GET/PATCH/DELETE /resumes/:id`, `GET /resumes/:id/versions`, `POST /resumes/:id/versions/:vid/restore`, `PUT /resumes/:id/selections`, `PUT /resumes/:id/extras`
    - `POST /jd/select`, `POST /jd/generate`, `POST /jd/batch` (now accepts `targetPages`), `POST /jd/gap`, `POST /ai`
    - `GET/PUT /favorites`, `GET/POST /progress`, `PATCH/DELETE /progress/:id`
    - `POST /posts/:id/comments`, `POST /posts/:id/like`, `POST /mianjing`
    - `GET /admin/stats`, `GET /admin/users`, `GET /admin/events` (`canReadAdmin`); `PATCH /admin/users/:id` (`canWriteAdmin`, body `{ aiCredits }`)

- [ ] **Step 1: Write failing tests `functions/api/api.test.ts`**

Using Hono `app.fetch(...)` with a lightweight in-memory D1 + KV + `ZACCOUNT` mock:
- Legacy routes `/api/auth/login`, `/api/auth/register`, `/api/orders`, `/api/migrate/v1` return `404`.
- `GET /api/me` with valid Z Account JWT returns `userId`, `email`, `tier`, `cvQuota`, `aiCredits`, `canReadAdmin`, `canWriteAdmin`.
- `GET /api/admin/stats` returns `200` for `viewer`, `403` for `user`; `PATCH /api/admin/users/:id` returns `403` for `viewer` and `operator`, `200` for `admin`.
- `POST /api/mcp-tokens` creates a `cvk_*` token; subsequent `POST /api/mcp` (`tools/call` `master_list`) succeeds with that `cvk_*` token; after `DELETE /api/mcp-tokens/:id`, returns `401`.
- `POST /api/jd/generate` with `targetPages: 1` passes `1 页` constraint in the LLM request body and decrements `ai_credits` for `free` users (and rejects with 403 `quota` when `ai_credits === 0`).
- MCP `resume_select` enforces Free 3-resume cap (returns error JSON when already at 3 resumes); `resume_export` passes `brand: true` for `free` and `brand: false` for `pro`; `resume_inspect` always passes `brand: false`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run functions/api/api.test.ts`
Expected: FAIL.

- [ ] **Step 3: Overhaul `functions/api/[[route]].ts` and `functions/api/_mcp.ts`**

1. Rewrite `functions/api/[[route]].ts`:
   - Remove all deleted legacy routes (`/auth/*`, `/orders*`, `/redeem`, `/invites`, `/migrate/v1`).
   - Mount `/export`, `/measure`, and `/mcp` before the JWT-only auth middleware (each handles its own auth policy).
   - Switch all user queries to `principal.userId` (`TEXT`) and the new `0023` tables (`user_state`, `mcp_tokens`, `user_checkins`, `user_favorites`, `job_progress`, `job_progress_events`, `post_comments`, `post_reactions`, `mianjing_entries`).
   - Replace all 6 hardcoded `aicdks` fetches with `callLlm` + uniform `rateLimit` + `consumeAiCredit`.
   - Inject `targetPages` page-budget instructions into `genResume` prompt and accept `targetPages` in `POST /jd/batch`.
   - Refactor `POST /measure` to validate `{ md, templateId, opts, photo, targetPages }` and call `measureResume`.
   - Enforce `canReadAdmin` / `canWriteAdmin` on `/admin/*`.
2. Rewrite `functions/api/_mcp.ts`:
   - Authenticate with `resolvePrincipal(c.req.raw, c.env, { allowMcpToken: true })` and resolve entitlements via `resolveEffectiveEntitlements`.
   - Enforce `enforceResumeQuota` in `resume_select`.
   - Use `renderResume` with `brand: false` for `resume_inspect` and `brand: !isPaidTier(ent.tier)` for `resume_export`.
   - Use `composeResumeMd` from `../../shared/compose`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run functions/api/api.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add functions/api/[[route]].ts functions/api/_mcp.ts functions/api/api.test.ts
git commit -m "feat(api): overhaul Hono API and MCP server for Z Account, RBAC, and configurable LLM"
```

---

### Task 5: Frontend Auth, Local-First Store, Hybrid Repo & Guest → Cloud Sync

**Files:**
- Modify: `web/src/core/storage.ts`, `web/src/core/api/client.ts`
- Create: `web/src/core/auth.ts`, `web/src/core/localStore.ts`, `web/src/core/repo.ts`, `web/src/core/sync.ts`, `web/src/components/LoginPromptModal.tsx`, `web/src/core/localStore.test.ts`, `web/src/core/sync.test.ts`

**Interfaces:**
- Consumes: `shared/zalize-auth` (`createZalizeAuthClient`), `shared/compose.ts`
- Produces `web/src/core/auth.ts`:
  - `export interface MeInfo { userId: string; email: string; name: string; tier: 'free' | 'pro' | 'max'; isPro: boolean; plan: string | null; expiresAt: string | null; isLifetime: boolean; resumeCount: number; cvQuota: number; aiCredits: number; checkedToday: boolean; streak: number; canReadAdmin: boolean; canWriteAdmin: boolean }`
  - `export const zalizeAuth`
  - `export function AuthProvider({ children })` & `export function useAuth(): { status: 'loading' | 'guest' | 'authenticated'; isAuthed: boolean; me: MeInfo | null; login: (returnUrl?: string) => void; logout: () => Promise<void>; refreshMe: (opts?: { forceToken?: boolean }) => Promise<void>; redeemCode: (code: string) => Promise<RedeemCodeResponse> }`
- Produces `web/src/core/localStore.ts`:
  - `export const isLocalId = (id?: string | null): boolean => Boolean(id && id.startsWith('local_'))`
  - `export const localStore` (CRUD for masters, items, variants, resumes, selections, extras, versions [max 20], favorites, progress, `hasSyncableData()`, `summary()`, `clearAll()`, `removeSynced(ids)`)
- Produces `web/src/core/repo.ts`:
  - `export function createRepo(isAuthed: boolean)` returning unified async CRUD methods with `storage: 'cloud' | 'local'` tags on resumes/masters/progress; `isLocalId(id)` always routes to `localStore`.
- Produces `web/src/core/sync.ts`:
  - `export function syncAllLocalToCloud(cloudApi): Promise<{ syncedResumes: number; skippedResumes: number; syncedMasters: number; syncedProgress: number; idMap: Record<string, string>; quotaReached: boolean }>`
  - `export function syncSingleResumeToCloud(localResumeId: string, cloudApi): Promise<{ cloudResumeId: string }>`

- [ ] **Step 1: Write failing tests `web/src/core/localStore.test.ts` and `web/src/core/sync.test.ts`**

In `web/src/core/localStore.test.ts`:
- Default store creates 1 master with `local_m_*` ID and `hasSyncableData() === false`.
- Creating a resume produces `local_r_*` ID and sets `hasSyncableData() === true`.
- Updating `contentMd` 25 times caps `versions` at 20 and `restoreVersion` restores exact previous markdown.
- `QuotaExceededError` on `storage.setItem` throws a clean Chinese error message without corrupting in-memory state.

In `web/src/core/sync.test.ts`:
- Full sync remaps `local_m_*`, `local_i_*`, `local_v_*`, `local_r_*` → cloud IDs, preserves `selections` (with remapped `itemId`/`variantId`), `extras` (including `photo`), `targetPages`, `favorites`, and `progress.resumeId`, then clears synced entries so `hasSyncableData() === false`.
- Quota-capped partial sync: when cloud `createResume` throws `{ status: 403, code: 'quota' }` on the 4th resume, returns `syncedResumes: 3, skippedResumes: 2, quotaReached: true` and keeps the 2 unsynced `local_r_*` resumes intact in `localStore`.
- `syncSingleResumeToCloud` uploads only the targeted local resume (and its referenced local master/items if needed), removes only that resume from `localStore`, and returns `{ cloudResumeId }`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run web/src/core/localStore.test.ts web/src/core/sync.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `storage.ts`, `auth.ts`, `client.ts`, `localStore.ts`, `repo.ts`, `sync.ts`, and `LoginPromptModal.tsx`**

1. Clean `web/src/core/storage.ts` to keep `theme: 'cvkit:theme'` and `guest: 'cvkit:guest:v1'` (remove legacy `token` / `inviter`).
2. Create `web/src/core/auth.ts` wrapping `createZalizeAuthClient` with optional `VITE_ZACCOUNT_CLIENT_ID` / `VITE_ZACCOUNT_REDIRECT_URI` PKCE support for localhost dev, silent `getToken()` on mount, and auto-handling `?code=&state=` callback URL cleanup.
3. Update `web/src/core/api/client.ts`:
   - Fetch bearer JWT dynamically from `zalizeAuth.getToken()`; on 401 retry once with `{ forceRefresh: true }`; never auto-redirect to `/?login`.
   - Remove deleted endpoints (`login`, `register`, `orders`, `createOrder`, `payOrder`, `redeem`, `invites`, `migrateV1`, `adminOrders`, `adminMakeRedeem`).
   - Add `mcpTokens()`, `createMcpToken(name)`, `deleteMcpToken(id)`, `updateItem`, `deleteItem`, `updateVariant`, `deleteVariant`, `jdBatch(..., targetPages)`, `exportFile(payload)`.
4. Implement `localStore.ts`, `repo.ts`, `sync.ts`, and `LoginPromptModal.tsx`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run web/src/core/localStore.test.ts web/src/core/sync.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/core/ web/src/components/LoginPromptModal.tsx
git commit -m "feat(web): add Z Account auth context, local-first guest store, hybrid repo, and cloud sync"
```

---

### Task 6: App Shell, Landing, Account/MCP Page & Admin UI Overhaul

**Files:**
- Modify: `web/index.html`, `web/src/main.tsx`, `web/src/App.tsx`, `web/src/features/landing/Landing.tsx`, `web/src/features/admin/AdminPage.tsx`
- Create: `web/src/features/account/AccountPage.tsx`
- Delete: `web/src/features/vip/VipPage.tsx`

**Interfaces:**
- Consumes: `web/src/core/auth.ts` (`AuthProvider`, `useAuth`), `web/src/core/repo.ts`, `web/src/core/sync.ts`, `web/src/core/localStore.ts`, `web/src/components/LoginPromptModal.tsx`

- [ ] **Step 1: Wrap root in `<AuthProvider>` (`web/src/main.tsx`) and update `web/index.html` copy**

Update `web/index.html` title/description to `PDF/PNG/Markdown` (remove `docx`).

- [ ] **Step 2: Create `web/src/features/account/AccountPage.tsx` and delete `web/src/features/vip/VipPage.tsx`**

Implement:
- Guest view: Free vs Pro/Max comparison cards +「使用 Zalize 账号登录」button.
- Authenticated view:
  - Profile + Z Account link (`https://account.zalize.com/`) + Sign out button;
  - Live membership tier, expiry/lifetime, resume count vs quota, AI credits + daily checkin (`+3 AI`);
  - Z Account redemption code form (`ZAL-XXXX-XXXX-XXXX` → `redeemCode(code)` → `refreshMe({ forceToken: true })`);
  - Personal MCP Token section: create token (show one-time copy box for `cvk_...` + copyable MCP JSON snippet pointing to `https://codecv.zalize.com/api/mcp`), list existing tokens with prefix & last-used time, revoke button.

- [ ] **Step 3: Refactor `web/src/App.tsx`, `Landing.tsx`, and `AdminPage.tsx`**

1. `App.tsx`:
   - Delete the entire password `<form>` login screen.
   - Fresh guest at `/` with no local drafts sees `Landing` where clicking「免费开始」sets `entered = true` and opens `templates` workbench immediately (no login redirect); returning guests with local drafts or signed-in users open workbench directly; `/?tpl=` / `/?r=` opens `EditorPage` immediately regardless of login.
   - Topbar navigation: `模板中心` / `我的简历` / `投递` / `社区` / `账号与会员` (+ `后台` ONLY when `me?.canReadAdmin`).
   - Topbar right side: master selector + `+ 新建大简历` + `AI 建库` (prompts login if guest) + `导入简历建库` (prompts login if guest) + dark toggle + Guest「本地模式 · 登录同步」button OR User email/tier pill +「退出」。
   - Sync banner when `isAuthed && localStore.hasSyncableData()`: shows counts +「一键同步到云端」+「丢弃本地草稿」.
2. `Landing.tsx`:
   - Add「登录」button in nav alongside「免费开始 / 直接制作」; replace `docx` copy with `Markdown`.
3. `AdminPage.tsx`:
   - Display new stats (`users`, `resumes`, `masters`, `progress`, `mcpTokens`, `posts`, `mianjing`), users table with `ai_credits` (`+50 AI` hidden/disabled when `!me?.canWriteAdmin`), `ops_events` tab, and link to `https://account.zalize.com/admin`. Remove deleted `orders`/`redeem` tabs.

- [ ] **Step 4: Build check**

Run: `npm run build`
Expected: Builds cleanly (or only pending Task 7 edits if any signature changed — check and ensure zero TS/Vite errors).

- [ ] **Step 5: Commit**

```bash
git add web/index.html web/src/main.tsx web/src/App.tsx web/src/features/landing/Landing.tsx web/src/features/account/AccountPage.tsx web/src/features/admin/AdminPage.tsx
git rm web/src/features/vip/VipPage.tsx
git commit -m "feat(web): remove login wall, add Account/MCP page, sync banner, and RBAC Admin UI"
```

---

### Task 7: Editor, PreviewPane, AiPanel, MasterLibrary & Feature Pages Overhaul

**Files:**
- Create: `web/src/features/resume/editorSelection.ts`, `web/src/features/resume/editorSelection.test.ts`
- Modify: `web/src/features/resume/AiPanel.tsx`, `web/src/features/resume/PreviewPane.tsx`, `web/src/features/resume/EditorPage.tsx`, `web/src/features/master/MasterLibrary.tsx`, `web/src/features/templates/TemplateGallery.tsx`, `web/src/features/resume/ResumeList.tsx`, `web/src/features/progress/ProgressPage.tsx`, `web/src/features/community/CommunityPage.tsx`, `web/src/features/builder/BuilderChat.tsx`

**Interfaces:**
- Consumes: `web/src/core/auth.ts`, `web/src/core/repo.ts`, `web/src/core/sync.ts`, `web/src/core/localStore.ts`, `web/src/components/LoginPromptModal.tsx`
- Produces `web/src/features/resume/editorSelection.ts`:
  - `export function shouldAutoCompose(state: { isExistingResume: boolean; hasManualEdit: boolean }): boolean`
  - `export function computeNextFitStep(cur: { fontSize: number; lineHeight: number; contentHeightPx: number; targetHeightPx: number }): { fontSize: number; lineHeight: number; exhausted: boolean }` (floors: `fontSize >= 10.5`, `lineHeight >= 1.2`)
- Produces `web/src/features/resume/PreviewPane.tsx`:
  - Extends `PageMetrics` with `sectionHeights: { title: string; heightPx: number }[]`.

- [ ] **Step 1: Write failing tests `web/src/features/resume/editorSelection.test.ts`**

Test:
- `shouldAutoCompose({ isExistingResume: false, hasManualEdit: false }) === true`
- `shouldAutoCompose({ isExistingResume: true, hasManualEdit: false }) === false`
- `shouldAutoCompose({ isExistingResume: false, hasManualEdit: true }) === false`
- `computeNextFitStep` iteratively reduces `fontSize` (0.5 step, floor 10.5) and `lineHeight` (0.05 step, floor 1.2), returning `exhausted: true` once both hit their floors.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run web/src/features/resume/editorSelection.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `editorSelection.ts` and fix/upgrade `AiPanel`, `PreviewPane`, `EditorPage`, `MasterLibrary`**

1. Create `web/src/features/resume/editorSelection.ts`.
2. Fix `AiPanel.tsx`: render `out` unconditionally when truthy (including `lastAction === 'score'`); when `lastAction === 'score'`, show primary CTA「按评分一键修复」calling `run('fix')`; otherwise show「替换全文 / 追加到末尾」. If `!isAuthed`, show login prompt button inside the panel instead of sending 401 requests.
3. Upgrade `PreviewPane.tsx`: collect `sectionHeights` from `.resume-module` elements in `compute()` (matching `services/renderer/src/index.ts`).
4. Upgrade `EditorPage.tsx`:
   - Route all persistence through `repo` (works for both `local_r_*` and cloud IDs; works seamlessly when returning from Z Account to `/?r=local_r_*`).
   - Save `templateId` via `repo.updateResume(rid, { templateId: nextId })` immediately on skin dropdown change.
   - Hydrate `MasterLibrary` with `initialSelections` from loaded resume; on selection change always persist `repo.saveSelections(rid, ...)`; only live-overwrite `md` when `shouldAutoCompose(...)` is true, otherwise set `pendingRecompose = true` so user can click explicit「重新拼装正文」button.
   - Upgrade「一键适配 N 页」to an async loop (max 6 steps, waiting 2 `requestAnimationFrame`s per step and re-measuring via `preview.current.measure()`), showing top-3 tallest sections from `sectionHeights` when `exhausted && !fits`.
   - Fix `printPdf` watermark to `由 cvkit 制作 · codecv.zalize.com` (check `me?.isPro` without crashing for guests).
   - Switch cloud PDF/PNG export to `api.exportFile({ md, templateId: tplId, opts, photo, name: meta?.name ?? 'resume', type: kind, targetPages })` (works for guests too!).
   - Replace「导出 docx」with client-side「导出 Markdown」downloading `${name}.md`.
   - When `isAuthed && isLocalId(rid)`, display a toolbar pill「同步到云端」calling `syncSingleResumeToCloud` and updating `rid` + `history.replaceState` to `/?r=<cloudId>`.
5. Upgrade `MasterLibrary.tsx`:
   - Use `repo` instead of raw `api`.
   - Support `initialSelections`, `pendingRecompose`, and `onRecompose` button.
   - Add inline expandable edit/delete controls per item (edit title/section, delete item, add variant, edit variant label/contentMd, delete variant).
   - Pass `targetPages` into `api.jdBatch`.
   - Gate「按 JD 一键选取 / 一键成稿 / 批量海投 / 差距分析」with `LoginPromptModal` when `!isAuthed`.

- [ ] **Step 4: Fix & upgrade `TemplateGallery`, `ResumeList`, `ProgressPage`, `CommunityPage`, `BuilderChat`**

1. `TemplateGallery.tsx`: pass `opts={{ zoom }}` to modal `<PreviewPane>`; use `repo.favorites` / `repo.setFavorite`.
2. `ResumeList.tsx`: remove `migrateV1` button and `\x01` char; use `repo`; show「本地」badge + individual「同步到云端」button on `storage === 'local'` cards when authenticated; gate「分享」behind `LoginPromptModal` when guest or on local unsynced cards.
3. `ProgressPage.tsx`: switch to `repo` so guests can manage job progress locally.
4. `CommunityPage.tsx` & `BuilderChat.tsx`: gate comment/like/mianjing-submit and AI chat behind `LoginPromptModal` when `!isAuthed`.

- [ ] **Step 5: Run tests and production build**

Run: `npx vitest run` and `npm run build`
Expected: All tests PASS and Vite build succeeds cleanly.

- [ ] **Step 6: Commit**

```bash
git add web/src/
git commit -m "feat(editor): complete local-first editing, fix AI score & skin save bugs, add iterative page fitting"
```

---

### Task 8: SEO Copy Alignment, Docs & Agent Skill Refresh

**Files:**
- Modify: `functions/t/[id].ts`, `functions/jianli/index.ts`, `functions/jianli/[slug]/index.ts`, `functions/jianli/[slug]/fanwen.ts`, `functions/jianli/[slug]/zenmexie.ts`, `functions/_seo/data.ts`, `functions/_seo/render.ts`
- Modify: `README.md`, `docs/ARCHITECTURE.md`, `docs/HANDOFF.md`, `docs/STANDARDS.md`, `migrations/README.md`, `.agents/skills/cvkit/SKILL.md`

- [ ] **Step 1: Replace false Word/docx claims in SSR SEO pages**

Update all occurrences of `PDF/Word` / `Word(docx)` / `docx` in `functions/t/[id].ts`, `functions/jianli/**`, and `functions/_seo/**` to accurately describe `PDF / PNG / Markdown` export (and keep FAQ answers honest & helpful).

- [ ] **Step 2: Update project docs and `.agents/skills/cvkit/SKILL.md`**

Update:
- `README.md`: reflect Z Account SSO, Local-First guest mode, zero `legacy/` directory, `shared/zalize-auth` & `shared/compose.ts`.
- `docs/ARCHITECTURE.md`: reflect Z Account `sub` unified schema (`0023`), `mcp_tokens` (`cvk_*`), Entitlements & Staff RBAC split, hardened server-side `/api/export`, configurable LLM env vars.
- `docs/HANDOFF.md`: record completed overhaul items + the 4 exact ops steps before production rollout (Z Account `trusted_origins` for `https://codecv.zalize.com`, `0023` migration, Pages env/secrets & bindings, deploy `cvkit-render` then `cvkit`).
- `docs/STANDARDS.md`: remove outdated `legacy/` archive rule; document Z Account auth & local-first conventions.
- `migrations/README.md`: update latest migration pointer to `0023_zaccount_overhaul.sql`.
- `.agents/skills/cvkit/SKILL.md`: note Bearer token can be a personal `cvk_*` MCP Token (created in Account page) or Z Account JWT.

- [ ] **Step 3: Verify no leftover stale copy or dead references**

Run: `git grep -n "cvkit\.zalize\.com\|api\.aicdks\.com\|swe-2-medium\|migrate/v1\|functions/_mth"`
Expected: Zero matches in active source files (except historical note in spec/plan docs if any).

- [ ] **Step 4: Commit**

```bash
git add functions/ README.md docs/ migrations/README.md .agents/skills/cvkit/SKILL.md
git commit -m "docs: align SEO export copy, architecture docs, and Agent Skill with Z Account overhaul"
```

---

### Task 9: Full End-to-End Verification & Quality Gates

**Files:** None (verification only)

- [ ] **Step 1: Run all three CI acceptance gates**

Run: `npm run gate`
Expected: All Vitest suites pass (including 114/114 render contract, surgical serializer, Z Account JWT/JWKS, MCP auth, export security, API routes, localStore, sync, editor selection) and `verify-render.mjs` reports `regression=0`.

- [ ] **Step 2: Run production build, Pages Functions bundle check, and renderer typecheck**

Run: `npm run build` and `npx wrangler pages functions build --outdir=.cache/functions-bundle` and `cd services/renderer; npm run typecheck`
Expected: All three exit 0 with zero errors.

- [ ] **Step 3: Verify git cleanliness**

Run: `git status` and `git log -n 10 --oneline`
Expected: Clean working tree, conventional commit history, no `.cache` or stray temp files tracked.
