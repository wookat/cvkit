# cvkit Architecture Normalization, 10x–100x Performance & Feature Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate remaining SSR/header security gaps and 10.7 MB of dead assets, modularize the monolithic API and oversized React components with strict TypeScript checking, deliver 10x–100x speedups (bundle splitting, static 114/114 WebP covers, dual-track `PreviewPane`, `/master/:id/bundle`, `localStore` cache, D1 composite indexes), and close 6 high-value product loops (`paper_opts` sync across Web & MCP, AI condense-to-N-pages, standalone Master Manager + guest MD/TXT import + JSON backup, progress timeline/funnel, share toggle + true-skin SSR `/r/:id`, inline editor title + `Ctrl/Cmd+S`).

**Architecture:** Unify shared domain types and cover URL resolution in `shared/`, decompose `functions/api/[[route]].ts` into a thin entry + `_ctx.ts` (shared with `_mcp.ts`) + 7 domain route modules under `functions/api/routes/`, and introduce root `tsconfig.json` enforced in `scripts/gate.mjs`. On the frontend, centralize `useRepo()` and non-blocking `FeedbackProvider` (Toast + Confirm/Prompt), lazy-load Milkdown (`ContentEditor`) and `AiPanel`, split `EditorPage` and `MasterLibrary` into focused subcomponents, and serve all 114 template covers directly from static `public/covers/*.webp`.

**Tech Stack:** React 19, Vite 8, Tailwind CSS v4, TypeScript 5.6, CodeMirror 6, Milkdown, dnd-kit, Cloudflare Pages Functions, Hono, Drizzle ORM, Zod, D1, KV, Cloudflare Browser Rendering (`cvkit-render`), Vitest + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-20-architecture-perf-closure-design.md`

## Global Constraints

- Brand name is `cvkit`; sole production domain is `https://codecv.zalize.com`; package manager is `npm` only.
- No new heavy runtime dependencies (no React Router, Redux, or UI component libraries).
- All 114 templates must remain 100% zero-regression (`scripts/verify-render.mjs`: `identical=114 improved=0 regression=0`).
- Server-side `renderPaper` remains the single safe HTML source for Chromium (`cvkit-render` keeps `setJavaScriptEnabled(false)` and `workers_dev: false`).
- All external API inputs validated with `zod`; Z Account auth/RBAC/quota contracts remain unchanged.

## Review Focus

1. **SSR injection & error leakage:** Malicious `id` (e.g. `../foo" onload=alert(1)`) hit on `/t/:id`, `/p/:id`, `/r/:id` must return clean `404` or safely escaped HTML with zero stack trace disclosure.
2. **Saved `paper_opts` tampering & MCP inheritance:** Corrupt or hostile JSON in `resume_extra.paper_opts` (e.g. CSS injection in `color`/`fontFamily`) must be sanitized by `sanitizePaperOptions` on both Web load, SSR `/r/:id`, and MCP `resume_export` / `resume_inspect`.
3. **Guest local MD/TXT import & JSON backup restore safety:** Importing a malformed JSON backup or huge/corrupt file must fail cleanly without corrupting existing `localStore` state, and importing `.md` must split `##` sections into valid `local_i_*` items with default variants.
4. **Master deletion & progress events isolation:** `DELETE /api/master/:id` and `GET /api/progress/:id/events` must enforce strict `user_id` ownership (404 on foreign IDs) and cleanly unlink `resume.master_id` (`ON DELETE SET NULL` / explicit null) without deleting the user's resumes.
5. **Dual-track `PreviewPane` correctness under rapid editing & style tweaks:** Changing `fontSize`/`lineHeight`/`color` must update paper styles immediately without stale Markdown or missed `ResizeObserver` page metrics, and `handleAutoFit` must still read accurate heights after each step.

---

### Task 1: Security Hardening, Dead Asset/Code Purge & Strict Typecheck Gate

**Files:**
- Delete: `public/ads/`, `public/advertise_cover/`, `public/codecv-assets/`, `public/prod-assets/`, `public/resume_cover/`, `public/seeds-feedbacks.json`, `shared/mth/types/index.ts`
- Create: `tsconfig.json`, `functions/ssr.test.ts`
- Modify: `functions/p/[id].ts`, `functions/t/[id].ts`, `functions/gallery.ts`, `public/_headers`, `services/renderer/src/index.ts`, `shared/mth/lib/core/parseCode.ts`, `shared/mth/lib/core/parseText.ts`, `shared/compose.ts`, `package.json`, `scripts/gate.mjs`

**Interfaces:**
- Produces:
  - `coverHref(templateId: string, slug?: string): string` in `shared/compose.ts` returning `/covers/${(slug || 'cv-' + templateId.replace(/^cv-/, '')).replace(/_/g, '-')}.webp`
  - `npm run typecheck` script in `package.json` running `tsc --noEmit` across `shared/`, `web/src/`, `functions/`

- [ ] **Step 1: Write failing tests in `functions/ssr.test.ts`**

Test assertions:
- `GET /t/..%2Fevil` and `GET /t/nonexistent` return `404` without hitting `ASSETS` with an unvalidated path.
- `GET /p/nonexistent` on DB throw returns `500` with generic message and MUST NOT contain `ERR:` or stack frames (`at `).
- `coverHref('10front_end', 'cv-10front_end') === '/covers/cv-10front-end.webp'` and every ID in `TPL_IDS` resolves to an existing file in `public/covers/`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run functions/ssr.test.ts`
Expected: FAIL (`coverHref` not exported; `/t/` and `/p/` fail safety assertions).

- [ ] **Step 3: Implement fixes & cleanup**

1. Add `coverHref(templateId: string, slug?: string): string` to `shared/compose.ts`.
2. Harden `functions/t/[id].ts`: normalize `id`, check `TPL_IDS` allowlist (404 if missing), import `esc` from `../_seo/render`, escape `id` in `canonical`/`og:image`/`img src`, switch preview `<img>` and `og:image` to `coverHref(id, d.slug)`.
3. Harden `functions/p/[id].ts`: import `esc` and `CSP_HEADER` from `../_seo/render`, escape `canonical`, replace `ERR:` stack response with generic `服务暂时不可用` (`500`), include `CSP_HEADER` and `x-content-type-options: nosniff`.
4. Update `functions/gallery.ts`: import `esc` and `CSP_HEADER` from `./_seo/render`, use `coverHref(r.tpl)` for thumbnails.
5. Update `public/_headers`: add SPA `Content-Security-Policy` on `/*` (allowing `'self'`, `'unsafe-inline'` styles, `https://account.zalize.com`, `data:`/`blob:` images/fonts, `cloudflareinsights`), add `Cache-Control: public, max-age=31536000, immutable` on `/covers/*` and `/fonts/*`, and `Cache-Control: no-store` on `/api/*`.
6. Delete dead asset directories (`public/ads`, `public/advertise_cover`, `public/codecv-assets`, `public/prod-assets`, `public/resume_cover`, `public/seeds-feedbacks.json`), remove unused `/codecv-assets/` allowlist line from `services/renderer/src/index.ts`, delete empty `shared/mth/types/index.ts`, and remove dead commented blocks in `shared/mth/lib/core/parseCode.ts` and `parseText.ts`.
7. Add root `tsconfig.json` (covering `shared`, `web/src`, `functions` with `noEmit: true`, `skipLibCheck: true`, proper `types`/`lib`), add `"typecheck": "tsc --noEmit"` to `package.json`, and run `npm run typecheck` inside `scripts/gate.mjs`.

- [ ] **Step 4: Run tests & gates**

Run: `npx vitest run functions/ssr.test.ts` and `npm run gate`
Expected: PASS (100% tests green, `tsc --noEmit` 0 errors, `identical=114 regression=0`).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "fix(security): harden SSR routes & CSP, purge 10.7MB dead assets, add root typecheck gate"
```

---

### Task 2: Backend Domain Decomposition, Zero-Duplication `_ctx.ts`, Bundle/Delete/Events APIs & D1 Indexes

**Files:**
- Create:
  - `migrations/0024_perf_indexes.sql`
  - `functions/api/_ctx.ts`
  - `functions/api/routes/public.ts`
  - `functions/api/routes/account.ts`
  - `functions/api/routes/master.ts`
  - `functions/api/routes/resumes.ts`
  - `functions/api/routes/ai.ts`
  - `functions/api/routes/workspace.ts`
  - `functions/api/routes/admin.ts`
- Modify: `functions/api/[[route]].ts`, `functions/api/_mcp.ts`, `functions/api/_export.ts`, `functions/r/[id].ts`, `functions/_seo/render.ts`, `functions/api/api.test.ts`

**Interfaces:**
- Produces:
  - `functions/api/_ctx.ts`: `ApiEnv`, `getDb`, `uid`, `now`, `safeWaitUntil`, `rateLimit`, `rl429`, `forbid`, `execBatch`, `ownResume`, `ownMaster`, `ownItem`, `ownVariant`, `validateOwnedSelections`, `loadMasterBundle(d, masterId)`
  - `GET /api/resumes` returns each resume with `shared: boolean` (derived in 1 batched query from `resume_extra WHERE field_key='share_on' AND value_md='1'`)
  - `GET /api/master/:id/bundle` → `{ items: ResumeItem[], variantsByItem: Record<string, ItemVariant[]> }`
  - `DELETE /api/master/:id` → `{ ok: true }` (owner-checked; unlinks `resume.master_id = NULL` then deletes master)
  - `GET /api/progress/:id/events` → `Array<{ id: number; status: string; time: number }>` (owner-checked; 404 on foreign ID)
  - `POST /api/ai` adds `action: 'condense'` (takes `text` + `jd` containing target pages / overflow diagnostics and returns condensed Markdown preserving `:::` directives and metrics)
  - `GET /api/thumb/:tpl` checks `caches.default` Edge Cache and serves static `/covers/*.webp` via `ASSETS` before falling back to `renderResume`
  - `GET /r/:id` (`functions/r/[id].ts`) renders real-skin SSR HTML via `renderPaper` + `templateSeed` + sanitized `extras.paper_opts` + `extras.photo`
  - MCP `resume_export` & `resume_inspect` read saved `resume_extra.paper_opts` and `photo`, passing sanitized `opts`/`photo` to `renderResume`

- [ ] **Step 1: Write failing tests in `functions/api/api.test.ts`**

Add tests covering:
- `GET /api/master/m1/bundle` returns `{ items, variantsByItem }` in one call and returns `404` on foreign master.
- `DELETE /api/master/m1` unlinks `resume.master_id` to `null` without deleting resumes, deletes master, and returns `404` for another user's master.
- `GET /api/progress/:id/events` returns status timeline for owner and `404` for foreign user (Review Focus #4).
- `POST /api/ai` with `action: 'condense'` calls LLM with condense prompt and returns `{ text }`.
- MCP `resume_export` inherits valid `paper_opts` from `resume_extra` while stripping malicious CSS from hostile `paper_opts` (Review Focus #2).
- `GET /r/:id` (`functions/r/[id].ts` tested in `functions/ssr.test.ts`) renders `.markdown-transform-html` with template skin `<link>` and sanitized `paper_opts`.

- [ ] **Step 2: Run test to verify failures**

Run: `npx vitest run functions/api/api.test.ts functions/ssr.test.ts`
Expected: FAIL on new endpoints/behaviors.

- [ ] **Step 3: Implement backend split, shared `_ctx.ts`, new endpoints, true-skin SSR `/r/:id`, and `0024_perf_indexes.sql`**

1. Create `migrations/0024_perf_indexes.sql` adding composite indexes:
   - `idx_extra_share ON resume_extra(field_key, value_md, resume_id)`
   - `idx_version_resume_time ON resume_version(resume_id, created_at DESC)`
   - `idx_posts_pub_time ON posts(deleted, status, created_at DESC)`
   - `idx_progress_events_pid ON job_progress_events(progress_id, time DESC)`
2. Create `functions/api/_ctx.ts` containing all shared ownership checks, `validateOwnedSelections`, `loadMasterBundle`, `rateLimit`, `execBatch`, and `parsePaperOptsJson(raw?: string)` (wraps `JSON.parse` + `sanitizePaperOptions`).
3. Split `functions/api/[[route]].ts` into the 7 focused route modules under `functions/api/routes/` (removing unused `GET /api/schools`; adding `s-maxage=60, stale-while-revalidate=300` on `/gallery`, `/posts`, `/mianjing`; eliminating duplicate pre-check queries between `/jd/generate` and `genResume`; adding `GET /master/:id/bundle`, `DELETE /master/:id`, `GET /progress/:id/events`, `action: 'condense'`; upgrading `/thumb/:tpl` to serve `/covers/*.webp` + `caches.default` Edge Cache).
4. Update `functions/api/_mcp.ts` to import ownership/bundle helpers from `./_ctx` (eliminating N+1 in `master_get` and duplicated `validateOwnedSelections`), and read `resume_extra` (`paper_opts`, `photo`) in `resume_inspect` & `resume_export`.
5. Upgrade `functions/r/[id].ts` to render real-skin SSR HTML via `renderPaper` + `templateSeed` + `skinHref` + `FONT_STYLESHEETS` + `CSP_HEADER` + sanitized `paper_opts`/`photo`.
6. Update `functions/_seo/render.ts` (`tplCard` and `tplListLd`) to use `coverHref(id)` for instant CDN thumbnails.

- [ ] **Step 4: Run tests and Functions build**

Run: `npx vitest run` and `npx wrangler pages functions build --outdir=.cache/functions-bundle`
Expected: All tests PASS and Worker compiles cleanly.

- [ ] **Step 5: Commit**

```bash
git add migrations/0024_perf_indexes.sql functions/
git commit -m "refactor(api): modularize routes, eliminate N+1 & duplication, add bundle/events/condense & true-skin SSR"
```

---

### Task 3: Frontend Core Upgrades — Domain Types, `localStore` Cache + MD Import + JSON Backup, `useRepo`, Feedback UI & Vite Chunking

**Files:**
- Delete: `web/src/features/resume/PublicResume.tsx`, `web/src/features/gallery/GalleryPage.tsx`
- Create:
  - `shared/types.ts`
  - `web/src/core/useRepo.ts`
  - `web/src/core/mdImport.ts`
  - `web/src/core/mdImport.test.ts`
  - `web/src/components/Feedback.tsx`
- Modify: `web/src/core/localStore.ts`, `web/src/core/localStore.test.ts`, `web/src/core/repo.ts`, `web/src/core/api/client.ts`, `web/src/features/resume/composer.ts`, `web/src/features/resume/editorSelection.ts`, `web/src/main.tsx`, `vite.config.ts`

**Interfaces:**
- Produces:
  - `shared/types.ts`: unified `SelItem`, `SelectionRef`, `ResumeSummary`, `MasterSummary`, `MasterItem`, `ItemVariant`, `ProgressRecord`, `ProgressEvent`, `GuestBackupPayload`
  - `web/src/core/mdImport.ts`: `parseMarkdownToMasterItems(md: string): Array<{ section: string; title: string; contentMd: string }>` (deterministic `##` heading section classifier mapping Chinese/English headings to `education|internship|project|award|skill|selfeval|other`)
  - `localStore` additions: in-memory snapshot cache invalidated on `write()` and cross-tab `storage` event; `deleteMaster(id: string)` (unlinks resumes, ensures ≥1 master); `exportBackup(): string`; `importBackup(rawJson: string): { masters: number; items: number; resumes: number; progress: number }` (validates schema strictly before mutating); `masterBundle(masterId)`
  - `repo` additions: `masterBundle(masterId)`, `renameMaster(id, name)`, `deleteMaster(id)`, `progressEvents(id)`
  - `useRepo()` hook in `web/src/core/useRepo.ts`
  - `FeedbackProvider` & `useFeedback()` (`toast`, `confirm`, `prompt`) in `web/src/components/Feedback.tsx`

- [ ] **Step 1: Write failing tests in `web/src/core/mdImport.test.ts` and `web/src/core/localStore.test.ts`**

Test assertions:
- `parseMarkdownToMasterItems` splits a multi-section Chinese resume Markdown (`## 教育背景`, `## 工作经历`, `## 项目经历`, `## 专业技能`) into structured items with mapped `section`, `title`, and trimmed `contentMd`, ignoring `:::` layout directives.
- `localStore.exportBackup()` → `importBackup()` round-trips all masters, items, variants, resumes, favorites, and progress; malformed JSON or invalid schema throws a friendly Chinese error without mutating existing data (Review Focus #3).
- `localStore.deleteMaster(id)` unlinks `resume.masterId = null` without deleting resumes.
- In-memory snapshot cache avoids repeated `storage.getItem` calls on consecutive reads while staying fresh after writes.

- [ ] **Step 2: Run tests to verify failures**

Run: `npx vitest run web/src/core/mdImport.test.ts web/src/core/localStore.test.ts`
Expected: FAIL on missing exports/methods.

- [ ] **Step 3: Implement core modules, Feedback UI, and Vite chunking**

1. Create `shared/types.ts` and deduplicate `SelItem`/`SelectionRef` across `composer.ts` and `editorSelection.ts`.
2. Implement `web/src/core/mdImport.ts`.
3. Upgrade `web/src/core/localStore.ts` with in-memory cache (+ `storage` event listener when `window` exists), `deleteMaster`, `masterBundle`, `exportBackup`, `importBackup`.
4. Add `masterBundle`, `deleteMaster`, `progressEvents` to `web/src/core/api/client.ts` and `web/src/core/repo.ts`; create `web/src/core/useRepo.ts`.
5. Create `web/src/components/Feedback.tsx` (`FeedbackProvider`, `useFeedback` exposing `toast`, `confirm`, `prompt`) and wrap `<App />` inside `<FeedbackProvider>` in `web/src/main.tsx`.
6. Delete unused `web/src/features/resume/PublicResume.tsx` and `web/src/features/gallery/GalleryPage.tsx`.
7. Update `vite.config.ts` with `build.rolldownOptions.output.manualChunks` (or `codeSplitting` compatible with Vite 8 / Rolldown) separating `vendor-react`, `vendor-codemirror`, `vendor-milkdown`, `vendor-dnd`, and `catalog-data`.

- [ ] **Step 4: Run tests**

Run: `npx vitest run web/src/core/`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add shared/types.ts web/src/ vite.config.ts
git commit -m "feat(core): add shared types, localStore cache/backup, MD import, useRepo, Feedback UI & chunking"
```

---

### Task 4: 10x–100x Editor & Gallery Performance — Dual-Track `PreviewPane`, Lazy Milkdown/AI, Split `EditorPage` & Static Covers

**Files:**
- Create:
  - `web/src/features/resume/EditorToolbar.tsx`
  - `web/src/features/resume/VersionHistoryDrawer.tsx`
  - `web/src/features/resume/paperOpts.ts`
  - `web/src/features/resume/paperOpts.test.ts`
- Modify: `web/src/features/resume/PreviewPane.tsx`, `web/src/features/resume/EditorPage.tsx`, `web/src/features/resume/AiPanel.tsx`, `web/src/features/templates/TemplateGallery.tsx`

**Interfaces:**
- Produces:
  - `web/src/features/resume/paperOpts.ts`: `parseStoredPaperOpts(raw?: string): PaperOptions` and `serializePaperOpts(opts: PaperOptions): string` (persists `color`, `fontSize`, `lineHeight`, `fontFamily` cleanly via `extras.paper_opts`, excluding ephemeral `zoom`)
  - Dual-track `PreviewPane`: Markdown parse runs in a deferred effect updating existing `paper` DOM in-place; `opts` changes run a dedicated style-only effect (`applyPaperStyle`) with zero re-parsing; single persistent `ResizeObserver` mounted once per `skinCss`
  - `EditorPage`: lazy-loads `ContentEditor` and `AiPanel`, persists `paper_opts` to `extras`, inline title input, `Ctrl/Cmd+S` immediate save, revokes all Blob URLs, and adds 「✨ AI 精简至 N 页」 action on overflow exhaustion

- [ ] **Step 1: Write failing tests in `web/src/features/resume/paperOpts.test.ts`**

Test assertions:
- `serializePaperOpts` omits `zoom`/`showPages`, retains valid `color`/`fontSize`/`lineHeight`/`fontFamily`.
- `parseStoredPaperOpts` rejects corrupted JSON and CSS injection strings (`red; } body{display:none`), returning safe `{}` or only valid fields (Review Focus #2).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run web/src/features/resume/paperOpts.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement performance refactors and Editor upgrades**

1. Implement `web/src/features/resume/paperOpts.ts`.
2. Refactor `web/src/features/resume/PreviewPane.tsx`:
   - Stable `onMetricsRef` and `targetPagesRef`.
   - Mount Shadow DOM, `<link>` stylesheets, `paper` element, and ONE persistent `ResizeObserver` in the `skinCss` effect.
   - Separate `md`/`seed`/`photo` effect (using `useDeferredValue(md)` + updating `paper.innerHTML` and avatar img in-place without destroying `paper`) from `opts` effect (calling `applyPaperStyle(paper, seed, opts)` + `requestAnimationFrame(update)` — 0ms style tweaks, Review Focus #5).
3. Extract `EditorToolbar.tsx` (with inline editable `title` input, full line-height options, target pages, auto-fit, export buttons) and `VersionHistoryDrawer.tsx` from `EditorPage.tsx`.
4. Upgrade `EditorPage.tsx`:
   - `lazy(() => import('./ContentEditor'))` and `lazy(() => import('./AiPanel'))`.
   - Hydrate `opts` from `extrasRef.current.paper_opts` via `parseStoredPaperOpts`; debounce-save `paper_opts` back to `repo.saveExtras` when style opts change.
   - Add `Ctrl/Cmd+S` keyboard shortcut for instant save + Toast confirmation.
   - Revoke all 3 Blob URLs (`URL.revokeObjectURL`) cleanly.
   - On `handleAutoFit` exhaustion, render a 「✨ AI 精简至 N 页」 button in the overflow banner calling `api.ai('condense', md, diagnosticHint)` (or opening `LoginPromptModal` for guests) and applying the condensed result.
   - Replace all `alert()`/`confirm()` with `useFeedback()` and use `useRepo()`.
5. Upgrade `web/src/features/templates/TemplateGallery.tsx`:
   - Switch `<img src>` from `/api/thumb/${id}` to `coverHref(id, t.slug)` for instant static WebP CDN delivery.
   - Use `useMemo` for `entries`, `allTags`, `favSet`, and `shown`.
   - Reuse `loadTemplateSeed(id)` cache in `openPreview` (and prefetch on card hover/focus).
   - Use `useRepo()`.

- [ ] **Step 4: Run tests & measure production bundle size**

Run: `npx vitest run` and `npm run build`
Expected: All tests PASS; `EditorPage` chunk drops from `1,150 kB` to `<= 350 kB` and `ContentEditor` / `AiPanel` emit as separate lazy chunks.

- [ ] **Step 5: Commit**

```bash
git add web/src/features/resume/ web/src/features/templates/
git commit -m "perf(editor): lazy-load Milkdown/AI, dual-track PreviewPane, persist paper_opts, static WebP covers"
```

---

### Task 5: 1+1>2 Product Closure — Standalone Master Manager, Guest MD Import, JSON Backup, Progress Timeline/Funnel, Share Toggle & Zero Native Popups

**Files:**
- Create:
  - `web/src/features/master/JdTailorPanel.tsx`
  - `web/src/features/master/MasterItemCard.tsx`
  - `web/src/features/master/MasterManagerPage.tsx`
- Modify: `web/src/features/master/MasterLibrary.tsx`, `web/src/features/resume/ResumeList.tsx`, `web/src/features/progress/ProgressPage.tsx`, `web/src/features/account/AccountPage.tsx`, `web/src/features/admin/AdminPage.tsx`, `web/src/features/community/CommunityPage.tsx`, `web/src/features/builder/BuilderChat.tsx`, `web/src/App.tsx`

**Interfaces:**
- Consumes: `repo.masterBundle`, `repo.renameMaster`, `repo.deleteMaster`, `repo.progressEvents`, `parseMarkdownToMasterItems`, `localStore.exportBackup/importBackup`, `useRepo`, `useFeedback`
- Produces:
  - Standalone `MasterManagerPage` accessible from top nav（「母库」）：rename/delete masters, full-width item/variant editing, search/filter by section, guest-friendly `.md`/`.txt` import + cloud PDF/DOCX import
  - `MasterLibrary` uses `repo.masterBundle(masterId)` (single request, zero N+1) and delegates JD tailoring & item editing to `JdTailorPanel` and `MasterItemCard`
  - `ResumeList` displays share status badge + toggle「开启分享 / 关闭分享」+ copy link using Toast/Confirm
  - `ProgressPage` displays stage funnel counters, keyword filter, `link`/`mark` inputs, and expandable status timeline via `repo.progressEvents(p.id)`
  - `AccountPage` adds local JSON backup export/restore section
  - `AdminPage` lazy-fetches `users`/`events` only when their tab is activated
  - `App.tsx` fixes Hooks order (removing early `return` before hooks; linking 「简历广场」 to `/gallery` SSR), supports guest `.md`/`.txt` import directly into `localStore`, and uses `useFeedback()` + `useRepo()`

- [ ] **Step 1: Refactor `MasterLibrary.tsx` into `JdTailorPanel.tsx` + `MasterItemCard.tsx` + single-request `repo.masterBundle`**

Eliminate N+1 `variants` fetch loop and replace `confirm()` with `useFeedback().confirm`.

- [ ] **Step 2: Create `MasterManagerPage.tsx` and wire into `App.tsx`**

Full-width master resume workbench: switch/create/rename/delete masters, section filter + search, create/edit/delete items & variants, local `.md`/`.txt` instant structured import (works for guests without login!) and cloud PDF/DOCX AI import.

- [ ] **Step 3: Upgrade `ResumeList.tsx`, `ProgressPage.tsx`, `AccountPage.tsx`, `AdminPage.tsx`, `CommunityPage.tsx`, `BuilderChat.tsx`, `App.tsx`**

1. `ResumeList.tsx`: show「已公开」badge when `share_on === '1'` (or fetch/track share status cleanly via `/resumes` returning `shared: boolean` from `routes/resumes.ts`!), add「关闭分享」&「复制链接」actions, replace all `alert`/`confirm`/`prompt` with `useFeedback()`.
2. `ProgressPage.tsx`: add stage funnel summary bar, search filter, `link` & `mark` fields (create + inline edit), and expandable「状态时间线」powered by `repo.progressEvents(p.id)`.
3. `AccountPage.tsx`: add「本地数据备份与恢复」card (`exportBackup` download + `importBackup` file picker with Toast feedback) available in both guest and signed-in views; replace `confirm()` with `useFeedback().confirm`.
4. `AdminPage.tsx`: fetch `adminStats` on mount, lazy-load `adminUsers` / `adminEvents` only when `tab === 'users'` / `tab === 'events'`.
5. `CommunityPage.tsx` & `BuilderChat.tsx`: switch to `useRepo()` and `useFeedback().toast` (zero `alert()` calls remaining anywhere in `web/src/`).
6. `App.tsx`: remove early `return` before hooks, add「母库」nav tab and「简历广场 ↗」link to `/gallery`, allow guest `.md`/`.txt` import in header without forcing login, replace `confirm()` with `useFeedback().confirm`.

- [ ] **Step 4: Verify zero native popups & run all gates**

Run:
- Search `web/src/` for `\b(alert|confirm|prompt)\(` → 0 matches (outside `Feedback.tsx` method names).
- `npm run gate` (Vitest + `tsc --noEmit` + 114/114 render check)
- `npm run build`
- `npx wrangler pages functions build --outdir=.cache/functions-bundle`
- `cd services/renderer && npm run typecheck`

- [ ] **Step 5: Commit**

```bash
git add web/src/ functions/api/routes/resumes.ts
git commit -m "feat(web): add Master Manager, guest MD import, JSON backup, progress timeline & share toggle"
```

---

### Task 6: Docs Sync, Whole-Branch Fresh Review, Remote `0024` Migration & Production Deployment

**Files:**
- Modify: `README.md`, `docs/ARCHITECTURE.md`, `docs/HANDOFF.md`, `migrations/README.md`

- [ ] **Step 1: Refresh docs to reflect modular API routes, static WebP covers, `0024_perf_indexes.sql`, and new capabilities**
- [ ] **Step 2: Run full fresh verification suite**
  - `npm run gate`
  - `npm run build` (record exact before/after `EditorPage` bundle size!)
  - `npx wrangler pages functions build --outdir=.cache/functions-bundle`
  - `cd services/renderer && npm run typecheck`
- [ ] **Step 3: Dispatch ONE fresh-context whole-branch code review (`pro` model) and complete ONE TDD fix pass for any Critical/Important findings**
- [ ] **Step 4: Merge to `main`, push `origin/main`, apply remote `migrations/0024_perf_indexes.sql`, deploy `cvkit-render` + `cvkit` Pages, and smoke-test live `https://codecv.zalize.com`**
  - Verify `/api/health`, `/covers/cv-22.webp` (`200`, `immutable`), `/t/22` (`200`), `/t/..%2Fbad` (`404`), `/r/:id`, `/api/export` (`200` PDF), and restart local dev preview if needed.
