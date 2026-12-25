# cvkit 大简历母库工作台、三端 Agent 全链路对齐与自接模型（BYOK）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the complete "1 Personal Master Resume Library → N JD-Tailored Derived Resumes" workflow across Manual UI, Cloud Web Agent, and Local MCP/Bridge Agent—including prominent navigation & "我的简历" hub entry, a Figma Studio UI3 3-view Master Workbench (blocks/branches, full pure-doc/160-skin preview + PDF/PNG/MD export, chronological life history), colloquial AI capture, AI variant branching, template-selectable JD derivation, save-back from editor, 39-tool MCP v3 + Bridge parity, and zero-storage BYOK custom models.

**Architecture:** Ten bite-sized, independently testable tasks organized into three shippable milestones: **M1 (Tasks 1–5)** upgrades the D1 schema (`0028`), local-first storage/sync, shared `_masterService.ts`, `style_plain.css` renderer, site navigation + "我的简历" hub, editor lineage/save-back, and the 3-view `/master` workbench; **M2 (Tasks 6–8)** adds the 12-tool streaming Master Cloud Agent (`/api/agent/master-chat`), upgrades editor Agent master tools, brings MCP v3 to 39 tools + Bridge master dispatch + dual `SKILL.md` sync, and mounts the right-side dual-engine Agent dock in `/master`; **M3 (Tasks 9–10)** implements browser-only BYOK custom model configuration with strict SSRF-hardened Worker proxy, quota exemption, zero key leakage, and full-repo verification gate (`npm run gate`).

**Tech Stack:** TypeScript (ES2022), React 19, Vite 8, Tailwind v4, `@base-ui/react`, `lucide-react`, `react-resizable-panels`, Hono on Cloudflare Pages Functions, Cloudflare D1 + Upstash KV + R2, Drizzle ORM, Zod v4, `@modelcontextprotocol/sdk`, Vitest, Biome.

**Spec:** [docs/superpowers/specs/2026-12-26-master-resume-workbench-and-byok-design.md](file:///d:/yotal/Documents/Projects/international-products/cvkit/docs/superpowers/specs/2026-12-26-master-resume-workbench-and-byok-design.md)

## Global Constraints
- Figma Studio UI3 zero-shadow chrome: ZERO `shadow-*`, ZERO `box-shadow`, ZERO `!important` in `tokens.css` / `index.css` / `public/css/style_plain.css`, ZERO hardcoded `mm` units in `public/css/*.css`; WCAG 2.2 AA Light & Dark contrast; component purple (`--comp-fg` / `--comp-soft`) identifies Master Library modules.
- Strict TypeScript & Biome gates: `noExplicitAny: "error"`, `useButtonType: "error"`, ES2022 target (no `Array.prototype.findLastIndex`).
- Copy hygiene (`designSystem.test.ts`): use `resolveBrandOrigin()`, keep developer jargon (`MCP v3`, `27 工具`, `Streamable HTTP`, `CodeMirror`, `语义胶囊`) out of `Landing.tsx`, `web/index.html`, `shared/brand.ts`, `web/src/core/i18n.tsx`.
- Security headers unchanged: `public/_headers` MUST keep `Permissions-Policy: camera=(), microphone=(), geolocation=()` locked down (no browser mic integration).
- Guest-first & local-first parity: guests and logged-in users with unsynced `local_m_*` masters can use blocks, preview, export, timeline, and dual-mode AI (including BYOK) without hitting login walls.
- Windows PowerShell 5.1 command syntax (`;` + `$LASTEXITCODE`, never `&&` or `||`); run Vitest with `--maxWorkers=2`.

## Review Focus
1. **Guest & unsynced `local_m_*` masters hitting `/master` AI actions**: Calling `ingest-notes`, `derive-variant`, `jd-tailor`, or `master-chat` while logged out OR while logged in with an unsynced `local_m_*` master must route through the stateless snapshot path, apply mutations to `localStore` (creating `local_r_*` resumes cleanly without `liveWatchUrl`), and never 401/404 against D1. (Pinned in Tasks 3 & 6 tests.)
2. **Historical & new standalone template resumes falsely tagged as master-derived**: Resumes created from `/templates` must have `masterId = null, originKind = 'standalone'`; existing D1 rows with an auto-stamped `master_id` but empty `target_jd` and zero `resume_selection` rows must stay `origin_kind = 'standalone'` and NOT appear in `derivedResumes` or "母库派生" filters. (Pinned in Tasks 1, 3 & 4 tests.)
3. **Layout-neutral `defaultPaperOptsJson` inheritance & `plain` template guard**: Deriving a resume from a master with `defaultTemplateId = 'plain'` and custom plain font/margins/color must NEVER pass `plain` to `resume_create`/`jdGenerate` and must ONLY copy `paperSize`, `atsBlind`, `justify` into the new resume's `paper_opts`. (Pinned in Tasks 1 & 3 tests.)
4. **Deleting the last variant of an item or cross-tenant master/activity access**: `deleteVariant` across REST, Web Agent, and MCP must reject deleting an item's sole remaining variant (`400 validation_error`), and any non-owner `masterId`/`itemId`/`variantId` must return `404 not_found` with zero leakage of items or `master_activity`. (Pinned in Tasks 3 & 7 tests.)
5. **BYOK SSRF, redirect bypass, and API key leakage**: `validateByokBaseUrl` must reject `http://`, `localhost`, `.local`/`.internal`, bare IPv4/IPv6 (including `127.0.0.1`, `169.254.169.254`, `[::1]`), non-443 ports, and `userinfo@`; BYOK fetches must set `redirect: 'manual'` and fail closed on 3xx; upstream failure logs and `ops_events` must NEVER contain the BYOK API key. (Pinned in Task 9 tests.)

---

## Milestone 1: Foundation, Prominent Entry & Master Resume Workbench

### Task 1: D1 Migration `0028`, Shared Schemas/Types, `style_plain.css` & `composeMasterResumeMd`

**Files:**
- Create: `migrations/0028_master_workbench.sql`, `public/css/style_plain.css`, `shared/masterCompose.test.ts`
- Modify: `migrations/README.md`, `functions/schema.ts`, `shared/types.ts`, `shared/schemas.ts`, `shared/compose.ts`, `functions/_paper.ts`, `functions/api/_ctx.ts`

**Interfaces:**
- Produces:
  - `SECTION_KEYS`: `['education', 'work', 'internship', 'research', 'project', 'award', 'skill', 'selfeval', 'other'] as const`
  - `MasterSummary` (`defaultTemplateId`, `headerMd`, `defaultPaperOptsJson?`, `itemCount?`, `variantCount?`, `derivedResumeCount?`), `MasterItem` (`period`, `unified`), `ItemVariant` (`kind: 'origin' | 'branch'`, `updatedAt`), `MasterActivityActor`, `MasterActivityAction`, `MasterActivityItem`, `MasterBundle` (`master?`, `items`, `variantsByItem`, `derivedResumes?`), `ResumeSummary.originKind?: 'standalone' | 'master_derived'`, `ByokConfig`
  - `MasterPatchSchema`, `MasterCloneSchema`, `MasterIngestNotesSchema`, `MasterDeriveVariantSchema`, `MasterJdTailorSchema`, `MasterAgentChatSchema`, `ByokTestSchema` in `shared/schemas.ts`
  - `composeMasterResumeMd(opts)` & `pickNeutralPaperOpts(opts)` in `shared/compose.ts`
  - `isValidMasterTemplateId(id: string): boolean` (`id === 'plain' || isValidTemplateId(id)`) in `functions/api/_ctx.ts`
  - `templateSeed()` in `functions/_paper.ts` returning built-in pure-doc seed when `id === 'plain'` (without adding a JSON to `public/seeds/tpl/` so the 160-template catalog stays untouched)

- [ ] **Step 1: Write failing tests in `shared/masterCompose.test.ts`**
  - Verify `SECTION_KEYS` includes `'work'` and `'research'` in canonical order and preserves all 7 existing keys.
  - Verify `composeMasterResumeMd`:
    - Wraps non-empty `headerMd` in `::: header ... :::` (no double wrap if already wrapped); falls back to `# ${masterName}` when empty.
    - Emits `{72L 28R} **title** || period` when `period` is present and body has no existing `||` / `:::`.
    - In `mode: 'primary'`, selects explicit `selectedVariantByItem[id]` > `kind === 'origin'` > first variant.
    - In `mode: 'all_branches'`, outputs every variant labeled with its branch/origin badge.
  - Verify `pickNeutralPaperOpts({ color: '#111', fontSize: 16, marginY: 40, paperSize: 'letter', atsBlind: true, justify: true })` returns `{ paperSize: 'letter', atsBlind: true, justify: true }` only (Review Focus #3).
  - Verify `public/css/style_plain.css` exists with zero `!important` and zero `mm` units.

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run --maxWorkers=2 shared/masterCompose.test.ts`
  - Expected: FAIL (`composeMasterResumeMd` / `style_plain.css` not found).

- [ ] **Step 3: Implement migration, schema, shared contracts, `style_plain.css`, and `composeMasterResumeMd`**
  - Create `migrations/0028_master_workbench.sql` matching Spec §3.1.A (including `resume.origin_kind` backfill for Review Focus #2) and register in `migrations/README.md`.
  - Update `functions/schema.ts` with new columns on `masterResume`, `resumeItem`, `itemVariant`, `resume` (`originKind`), and new `masterActivity` table.
  - Update `shared/types.ts` and `shared/schemas.ts` with all new types and Zod schemas.
  - Update `shared/compose.ts` with `SECTION_TITLE` (`work: '工作经历'`, `research: '科研与学术'`, `education: '教育背景'`, etc.), `composeMasterResumeMd`, and `pickNeutralPaperOpts`.
  - Create `public/css/style_plain.css` (clean monochrome pure-document typography, generous readability, zero `!important`, zero `mm` units) and re-stage renderer assets via `node services/renderer/scripts/stage-assets.mjs`.
  - Add `isValidMasterTemplateId` to `functions/api/_ctx.ts` and `'plain'` seed handling in `functions/_paper.ts`.

- [ ] **Step 4: Run tests to verify pass**
  - Run: `npx vitest run --maxWorkers=2 shared/masterCompose.test.ts web/src/features/resume/templateAssets.test.ts shared/compose.test.ts`
  - Expected: PASS (0 failures).

- [ ] **Step 5: Commit**
  - `git add migrations/0028_master_workbench.sql migrations/README.md functions/schema.ts functions/_paper.ts functions/api/_ctx.ts shared/types.ts shared/schemas.ts shared/compose.ts shared/masterCompose.test.ts public/css/style_plain.css services/renderer/.assets/css/style_plain.css`
  - `git commit -m "feat(master): add 0028 schema, pure-doc plain skin, and master compose contracts"`

---

### Task 2: Local-First Storage (`localStore`), Dual-Source Repo (`repo`), Cloud Sync (`sync`) & Router Params

**Files:**
- Modify: `web/src/core/localStore.ts`, `web/src/core/repo.ts`, `web/src/core/sync.ts`, `web/src/core/router.ts`, `web/src/core/api/client.ts`
- Modify tests: `web/src/core/localStore.test.ts`, `web/src/core/sync.test.ts`, `web/src/core/router.test.ts`

**Interfaces:**
- Consumes: Task 1 shared types (`MasterSummary`, `MasterItem`, `ItemVariant`, `MasterActivityItem`, `MasterBundle`, `ResumeSummary.originKind`)
- Produces:
  - `localStore`: extended master settings (`updateMaster(id, patch)`), `cloneMaster(id, name)`, `masterActivities(masterId, opts)`, `recordMasterActivity(...)`, `deleteVariant` guard rejecting deletion of sole remaining variant, `originKind` on `LocalResume`, and backward-compatible backup import/export for `masterActivities`
  - `repo`: `updateMaster`, `cloneMaster`, `masterActivities`, `masterBundle` returning enriched `{ master, items, variantsByItem, derivedResumes }`, `createItem`/`updateItem` supporting `period` & `unified`, `createVariant`/`updateVariant` supporting `kind`, `createResume` supporting `originKind`
  - `router`: `AppRoute` extended with `masterTab?: 'blocks' | 'preview' | 'history'`, `masterId?: string`, `openCapture?: boolean`, `openJd?: boolean`, `openAi?: boolean` parsed/built for `/master?tab=...&m=...&capture=1&jd=1&ai=1`
  - `api` client methods for new REST endpoints (`updateMaster`, `cloneMaster`, `masterPreview`, `masterActivities`, `ingestMasterNotes`, `deriveMasterVariant`, `jdTailorMaster`, `streamMasterAgent`, `testByok`)

- [ ] **Step 1: Write failing tests in `localStore.test.ts`, `sync.test.ts`, and `router.test.ts`**
  - `localStore.test.ts`: test `updateMaster({ defaultTemplateId: 'fg_06_london_minimal', headerMd: '# 张三' })`, `cloneMaster`, `period`/`unified` on items, `kind: 'origin' | 'branch'` on variants, rejecting deletion of last variant, automatic `masterActivities` chronological recording (capped at 200), backward-compatible backup import without `masterActivities`, and `originKind` preservation on `createResume`.
  - `sync.test.ts`: verify syncing a local master transfers `defaultTemplateId`, `headerMd`, item `period`/`unified`, variant `kind`, and derived resume `originKind`.
  - `router.test.ts`: verify parsing & round-trip URL building of `/master?tab=preview&m=m1&capture=1&jd=1&ai=1`.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npx vitest run --maxWorkers=2 web/src/core/localStore.test.ts web/src/core/sync.test.ts web/src/core/router.test.ts`
  - Expected: FAIL on missing methods/fields.

- [ ] **Step 3: Implement updates in `localStore.ts`, `repo.ts`, `sync.ts`, `router.ts`, and `client.ts`**
  - Ensure `localStore` defaults `defaultTemplateId: 'plain'`, `headerMd: ''`, `defaultPaperOptsJson: '{}'`, `period: ''`, `unified: false`, first variant `kind: 'origin'` and subsequent `'branch'`, and `originKind: 'standalone'` unless `masterId` is explicitly derived.
  - Wire `api` client methods with strong types and zero `any`.

- [ ] **Step 4: Run tests to verify pass**
  - Run: `npx vitest run --maxWorkers=2 web/src/core/localStore.test.ts web/src/core/sync.test.ts web/src/core/router.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git add web/src/core/localStore.ts web/src/core/repo.ts web/src/core/sync.ts web/src/core/router.ts web/src/core/api/client.ts web/src/core/localStore.test.ts web/src/core/sync.test.ts web/src/core/router.test.ts`
  - `git commit -m "feat(core): upgrade localStore, repo, cloud sync, router, and API client for Master Workbench"`

---

### Task 3: Unified Backend `_masterService.ts`, Master REST Routes & Dual-Mode Guest/Local AI Synthesis Routes

**Files:**
- Create: `functions/api/_masterService.ts`, `functions/api/masterService.test.ts`
- Modify: `functions/api/_routes/master.ts`, `functions/api/_routes/ai.ts`, `functions/api/_routes/resumes.ts`, `functions/api/_routes/public.ts`

**Interfaces:**
- Consumes: Task 1 schema/types/compose (`composeMasterResumeMd`, `pickNeutralPaperOpts`, `isValidMasterTemplateId`)
- Produces in `functions/api/_masterService.ts`:
  - `listMastersWithStats(db, d1, userId)`
  - `getMasterFullBundle(db, d1, userId, masterId)` (strictly filters `derivedResumes` by `origin_kind = 'master_derived'`)
  - `createMaster`, `updateMasterSettings`, `cloneMaster`, `deleteMaster`
  - `upsertMasterItem`, `updateMasterItem`, `deleteMasterItem`
  - `createMasterVariant`, `updateMasterVariant`, `deleteMasterVariant` (throws 400 if sole remaining variant)
  - `listMasterActivities(d1, userId, masterId, opts)`
  - `recordMasterActivity(d1, entry)` (truncates detail fields ≤ 4KB)
  - Pure LLM synthesis functions (zero D1 dependency, reusable for both cloud and guest/local snapshots):
    - `synthesizeNotesIntoMasterDraft(env, params, opts)`
    - `synthesizeDerivedVariant(env, params, opts)`
    - `synthesizeJdSelectionFromPool(env, params, opts)`
    - `synthesizeJdTailoredResumeFromPool(env, params, opts)`
    - `synthesizeJdGapFromPool(env, params, opts)`
  - Cloud D1 wrappers:
    - `ingestNotesToCloudMaster(...)`
    - `deriveVariantOnCloudItem(...)`
    - `generateResumeFromCloudMaster(...)` (inherits `headerMd`, `unified=1` priority, layout-neutral `paper_opts`, sets `origin_kind = 'master_derived'`, records `master_activity`, returns `{ id, title, count, editorUrl, liveWatchUrl }`)
  - Dual-mode public AI routes registered before auth middleware in `ai.ts` (`registerPublicAiRoutes`):
    - `POST /api/ai/master/ingest-notes`
    - `POST /api/ai/master/derive-variant`
    - `POST /api/ai/master/jd-tailor` (supports `mode: 'select' | 'generate' | 'gap'`, accepts either cloud `masterId` for authed users OR client `snapshot` for guests / `local_m_*` masters)
  - `POST /api/export` & `POST /api/measure` allow `templateId === 'plain'` via `isValidMasterTemplateId`.

- [ ] **Step 1: Write failing tests in `functions/api/masterService.test.ts`**
  - CRUD + `cloneMaster` + `updateMasterSettings` (rejects invalid templateId, accepts `'plain'` & valid 160 IDs) + `master_activity` actor recording (`user`, `web_agent`, `mcp_agent`).
  - `deleteMasterVariant` rejects deleting last remaining variant with 400 (Review Focus #4).
  - Cross-tenant `masterId`/`itemId`/`variantId`/`activities` strictly return 404 (Review Focus #4).
  - `getMasterFullBundle` & `listMastersWithStats` exclude `origin_kind = 'standalone'` resumes even if legacy `master_id` is set (Review Focus #2).
  - `generateResumeFromCloudMaster` rejects `templateId: 'plain'`, inherits `headerMd` + only layout-neutral `paperSize`/`atsBlind`/`justify` from `defaultPaperOptsJson`, sets `origin_kind = 'master_derived'`, and records `generate_resume` activity (Review Focus #3).
  - Dual-mode guest & `local_m_*` tests against `POST /api/ai/master/ingest-notes`, `/api/ai/master/derive-variant`, `/api/ai/master/jd-tailor` with mocked `fetchFn` confirming zero auth wall and structured payload return (Review Focus #1).

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run --maxWorkers=2 functions/api/masterService.test.ts`
  - Expected: FAIL (`_masterService.ts` does not exist).

- [ ] **Step 3: Implement `_masterService.ts` and wire `master.ts`, `ai.ts`, `resumes.ts`, `public.ts`**
  - Refactor existing `master.ts` and `ai.ts` (`genResume`, `/jd/*`, `/master/import`) to delegate to `_masterService.ts` so zero logic is duplicated.
  - Ensure `PATCH /api/resumes/:id/selections` sets `origin_kind = 'master_derived'` and binds `master_id` when non-empty selections are saved from `MasterLibrary`.
  - Allow `templateId === 'plain'` in `/api/measure` and `/api/export`.

- [ ] **Step 4: Run backend test suite**
  - Run: `npx vitest run --maxWorkers=2 functions/api/masterService.test.ts functions/api/api.test.ts functions/api/_export.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git add functions/api/_masterService.ts functions/api/masterService.test.ts functions/api/_routes/master.ts functions/api/_routes/ai.ts functions/api/_routes/resumes.ts functions/api/_routes/public.ts`
  - `git commit -m "feat(api): add unified _masterService, master workbench routes, and guest-capable master AI endpoints"`

---

### Task 4: Top-Level Nav Promotion, "我的简历" Master Hub & Lineage Filters, and Editor Master Switcher + Save-Back Flow

**Files:**
- Create: `web/src/features/master/SaveToMasterDialog.tsx`
- Modify: `web/src/App.tsx`, `web/src/core/i18n.tsx`, `web/src/features/resume/ResumeList.tsx`, `web/src/features/resume/EditorPage.tsx`, `web/src/features/master/MasterLibrary.tsx`, `web/src/features/resume/SelectionActionBubble.tsx`

**Interfaces:**
- Consumes: Tasks 1–2 `repo`, `router`, `MasterSummary`, `ResumeSummary.originKind`
- Produces:
  - Top-level desktop 4-tab nav (`模板中心 | 我的简历 | 经历复用母库 | 投递记录`) & mobile 5-tab bottom bar (`模板 | 简历 | 母库 | 投递 | 更多`)
  - Prominent Figma UI3 component-purple (`--comp-fg` / `--comp-soft`, zero-shadow) Master Hub Card at top of `ResumeList.tsx` with quick switcher + 4 direct CTAs (`进入大简历母库`, `预览与下载`, `口语记一笔`, `按 JD 派生新简历`), plus `全部 / 母库派生 / 独立简历` filter & lineage badge on every derived resume
  - `SaveToMasterDialog({ open, onClose, masters, defaultMasterId, initialSection, initialTitle, initialContentMd, sourceResumeId, onSaved })` enabling 1-click save-back from Editor (new item OR new branch on an existing item)
  - `EditorPage.tsx` no longer auto-stamps `masterId` onto standalone `/templates` resumes (Review Focus #2); `MasterLibrary.tsx` gains master selector dropdown + "前往大简历工作台" link

- [ ] **Step 1: Write unit/DOM tests covering navigation, lineage classification, and save-back**
  - Add tests in `web/src/core/i18n.test.ts` verifying new zh/en keys exist and contain zero banned developer jargon (`designSystem.test.ts` gate).
  - Add pure helper test verifying `ResumeList` lineage filter classifies `originKind === 'master_derived' && masterId` vs standalone resumes accurately (Review Focus #2).

- [ ] **Step 2: Implement navigation & `ResumeList.tsx` Master Hub**
  - Promote `master` into `CORE_TABS` in `web/src/App.tsx` (desktop 4 tabs, mobile 5-col bottom bar with `min-h-[48px]`), sync `masterId` when `route.page === 'master' && route.masterId` is present, and pass `route` query params (`masterTab`, `masterId`, `openCapture`, `openJd`, `openAi`) into `MasterManagerPage`.
  - Pass `masters`, active `masterId`, and `onSelectMaster` to `ResumeList.tsx`; render the compact zero-shadow component-purple Master Hub Banner above the resume list with live counts and direct deep links (`/master`, `/master?tab=preview`, `/master?capture=1`, `/master?jd=1`), plus lineage badges and filter tabs.

- [ ] **Step 3: Implement Editor standalone fix, MasterLibrary switcher, and `SaveToMasterDialog`**
  - Update `EditorPage.tsx` lines ~588–596 so newly created template resumes pass `masterId: undefined, originKind: 'standalone'` until derived or bound via `MasterLibrary`.
  - Pass `masters` & `onSelectMaster` to `MasterLibrary.tsx` and render a compact master selector + workbench link at the top of the sidebar.
  - Create `SaveToMasterDialog.tsx` and wire a「回存母库」trigger inside `SelectionActionBubble.tsx` and `EditorPage.tsx` so polished resume blocks can be saved back to any Master Library as a new item or a new branch of an existing item.

- [ ] **Step 4: Run tests & typecheck**
  - Run: `npx tsc --noEmit; npx vitest run --maxWorkers=2 web/src/design-system/designSystem.test.ts web/src/core/i18n.test.ts`
  - Expected: PASS (0 TS errors, 0 design-system or copy-gate violations).

- [ ] **Step 5: Commit**
  - `git add web/src/App.tsx web/src/core/i18n.tsx web/src/features/resume/ResumeList.tsx web/src/features/resume/EditorPage.tsx web/src/features/master/MasterLibrary.tsx web/src/features/master/SaveToMasterDialog.tsx web/src/features/resume/SelectionActionBubble.tsx web/src/core/i18n.test.ts`
  - `git commit -m "feat(ui): promote master library entry, add Resumes hub banner, fix lineage, and add editor save-back"`

---

### Task 5: Figma Studio UI3 "大简历工作台" Overhaul (`/master`)

**Files:**
- Create: `web/src/features/master/MasterSpokenCapture.tsx`, `web/src/features/master/MasterPreviewPane.tsx`, `web/src/features/master/MasterTimelinePane.tsx`, `web/src/features/master/TemplatePickerDialog.tsx`
- Modify: `web/src/features/master/MasterManagerPage.tsx`, `web/src/features/master/MasterItemCard.tsx`, `web/src/features/master/JdTailorPanel.tsx`

**Interfaces:**
- Consumes: Tasks 1–3 `repo`, `api`, `composeMasterResumeMd`, `PreviewPane`, `useResumeExport`, `catalog.json`
- Produces:
  - `TemplatePickerDialog({ open, onClose, selectedTemplateId, includePlain?, onSelect })`: searchable, tag-filterable 160-template picker modal (plus optional `'plain'` pure-document option for Master preview/default)
  - `MasterSpokenCapture`: always-ready colloquial input bar (text/paste/OS voice dictation, NO browser mic button) -> preview card with "同时保留原始口语作为母本" toggle or "追加为已有条目新分支" -> commit into cloud or `localStore`
  - `MasterPreviewPane`: full-document dot-grid `PreviewPane` (read-only/zoomable), live switch between `'plain'` / saved default template / temporary trial of any 160 template, "设为默认模板" CTA, compact 「版面设置」 Popover (`paperSize`, `fontSize`, `lineHeight`, `atsBlind`, `justify`), `主本阅读版` / `全分支盘点版` toggle, and PDF / PNG / Markdown export
  - `MasterTimelinePane`: chronological activity feed (`desc` / `asc` toggle), filter by actor (`全部 / 手动 / 网页 Agent / 本地 Agent`), monthly grouping, expandable before/after detail & jump links to item or derived resume
  - `MasterItemCard`: supports all 9 sections (`work`, `research` included), shows `period`, `通用必带` (`unified`) badge, distinct `原始母本` vs `派生分支` pills, and inline 「AI 派生岗位分支」 trigger
  - `JdTailorPanel`: removes hardcoded `fg_26_cn_tech_senior`, adds interactive template selector (defaulting to master's `defaultTemplateId` or `fg_26_cn_tech_senior` when `'plain'`), supports both cloud masters and guest/`local_*` masters via `POST /api/ai/master/jd-tailor`
  - `MasterManagerPage`: zero-shadow studio top bar with master switcher + clone/new/rename/delete menu, 3-view tabs (`分块与分支 | 大简历预览 | 修改时间线`), wide-screen split-view toggle (`>= 1280px`), collapsible unified `headerMd` card, manual quick-add modal/collapsible, JD drawer, and slot for Task 8's right Agent dock

- [ ] **Step 1: Build reusable subcomponents (`TemplatePickerDialog`, `MasterSpokenCapture`, `MasterPreviewPane`, `MasterTimelinePane`)**
  - Ensure every component uses design-system primitives (`Button`, `Dialog`, `Drawer`, `Popover`, `Tabs`, `Badge`, `Input`, `Textarea`, `EmptyState`, `Skeleton`), zero `shadow-*`, WCAG 2.2 AA contrast in both Light and Dark themes, and explicit `type="button"`.

- [ ] **Step 2: Upgrade `MasterItemCard.tsx` and `JdTailorPanel.tsx`**
  - Expand `SECTIONS` & `SEC_LABEL` to all 9 sections (`education`, `work`, `internship`, `research`, `project`, `award`, `skill`, `selfeval`, `other`).
  - Add `period`, `unified`, `kind: 'origin' | 'branch'` editing and 1-click 「AI 派生新分支」 (preset pills: 前端大厂 / 后端高并发 / 算法科研 / 架构管理 / 一页精简 / 英文专业版 + custom role prompt) calling `POST /api/ai/master/derive-variant` (works for both cloud and `local_*`).
  - Refactor `JdTailorPanel.tsx` to embed `TemplatePickerDialog` trigger and work seamlessly for both cloud and local masters.

- [ ] **Step 3: Overhaul `MasterManagerPage.tsx`**
  - Replace the bulky static add-item card with the 3-view Studio Workbench + `MasterSpokenCapture` bar + collapsible `headerMd` editor + `MasterPreviewPane` (including wide-screen split view) + `MasterTimelinePane` + derived resumes strip.
  - Honor incoming URL deep-link props (`masterTab`, `masterId`, `openCapture`, `openJd`, `openAi`).

- [ ] **Step 4: Run typecheck, lint, and tests**
  - Run: `npx tsc --noEmit; npx biome lint web/src/features/master; npx vitest run --maxWorkers=2 web/src/design-system/designSystem.test.ts`
  - Expected: PASS (0 errors).

- [ ] **Step 5: Commit**
  - `git add web/src/features/master/`
  - `git commit -m "feat(master): rebuild Master Library as Figma UI3 3-view workbench with preview, export, timeline, and spoken capture"`

---

## Milestone 2: Three-Way Agent Parity (Web Master Agent + MCP v3 + Bridge + Skill)

### Task 6: Streaming Master Cloud Agent (`/api/agent/master-chat`, 12 Tools) & Editor Agent Master Upgrades

**Files:**
- Create: `functions/api/_masterAgent.ts`, `functions/api/masterAgent.test.ts`
- Modify: `functions/api/_routes/ai.ts`, `functions/api/_agent.ts`, `shared/types.ts`

**Interfaces:**
- Consumes: Task 3 `_masterService.ts`, `functions/_llm.ts` (`callLlmStream`)
- Produces:
  - `MasterAgentMutation` & `MasterAgentSseEvent` types in `shared/types.ts` (including `kind: 'settings' | 'add_item' | 'update_item' | 'delete_item' | 'add_variant' | 'update_variant' | 'delete_variant' | 'create_local_resume' | 'refresh_cloud'`)
  - `runMasterAgentStream(c, guard, input, opts)` in `functions/api/_masterAgent.ts` with 12 tools: `master_get_snapshot`, `master_update_settings`, `master_add_item`, `master_update_item`, `master_delete_item`, `master_add_variant`, `master_update_variant`, `master_delete_variant`, `master_derive_variant`, `master_get_history`, `search_templates`, `master_generate_resume`
  - `POST /api/agent/master-chat` registered in `registerPublicAiRoutes` (before auth gate) using `guardAiOptional`
  - Editor Agent (`functions/api/_agent.ts`) upgraded with `master_list`, `master_derive_variant`, `master_get_history` alongside upgraded `get_master_library` & `save_to_master` (all calling `_masterService.ts` with `actor: 'web_agent'`)

- [ ] **Step 1: Write failing tests in `functions/api/masterAgent.test.ts`**
  - Cloud master flow: mock multi-round tool calls (`master_add_item` -> `master_derive_variant` -> `master_generate_resume` with explicit `templateId`), assert D1 persistence, `master_activity` rows with `actor = 'web_agent'`, SSE `mutation` events, and `editorUrl`/`liveWatchUrl` returned.
  - Guest / `local_m_*` snapshot flow: mock tool calls (`master_add_item`, `master_update_settings`, `master_generate_resume`), assert zero D1 writes, SSE emits `master_mutation` payloads (`add_item`, `settings`, `create_local_resume`) cleanly without auth error (Review Focus #1).
  - Editor Agent test: verify `master_derive_variant` saves a new branch onto an existing item and records `master_activity`.

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run --maxWorkers=2 functions/api/masterAgent.test.ts`
  - Expected: FAIL (`_masterAgent.ts` not found).

- [ ] **Step 3: Implement `_masterAgent.ts`, wire `/api/agent/master-chat`, and upgrade `_agent.ts`**
  - Reuse static/dynamic Prompt Cache split, `<untrusted_data>` indirect prompt-injection guards, 6-round cap (4 for guest), and auto credit refund on zero-mutation upstream failure.

- [ ] **Step 4: Run tests to verify pass**
  - Run: `npx vitest run --maxWorkers=2 functions/api/masterAgent.test.ts functions/api/agent.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git add functions/api/_masterAgent.ts functions/api/masterAgent.test.ts functions/api/_routes/ai.ts functions/api/_agent.ts shared/types.ts`
  - `git commit -m "feat(agent): add 12-tool streaming Master Cloud Agent and upgrade editor master tools"`

---

### Task 7: MCP v3 39-Tool Parity, Local Bridge Master Dispatch & Dual `SKILL.md` Sync

**Files:**
- Modify: `functions/api/_mcp.ts`, `functions/api/_routes/bridge.ts`, `packages/cvkit-bridge/bin/cvkit-bridge.mjs`, `.agents/skills/cvkit/SKILL.md`, `public/skills/cvkit/SKILL.md`
- Modify tests: `functions/api/mcp_v3.test.ts`, `functions/api/bridge.test.ts`

**Interfaces:**
- Consumes: Task 3 `_masterService.ts`
- Produces:
  - 7 new MCP v3 master tools (`master_create`, `master_update_settings`, `master_clone`, `master_preview`, `master_history`, `item_delete`, `variant_delete`) + extended optional fields (`period`, `unified`, `variantKind`) on `item_upsert` & `master_import_structured` + `origin_kind = 'master_derived'` & layout-neutral `paper_opts` inheritance in `resume_select` — all calling `_masterService.ts` with `actor: 'mcp_agent'`
  - `CreateTaskSchema.context` in `bridge.ts` accepting `targetKind?: 'resume' | 'master'`, `masterId?: string`, `masterName?: string`
  - `buildAgentPrompt(task)` in `packages/cvkit-bridge/bin/cvkit-bridge.mjs` branching on `ctx.targetKind === 'master'` to emit master-focused MCP instructions
  - Identical updated `.agents/skills/cvkit/SKILL.md` and `public/skills/cvkit/SKILL.md` documenting all 39 tools and Master Workbench workflow

- [ ] **Step 1: Write failing tests in `functions/api/mcp_v3.test.ts` and `functions/api/bridge.test.ts`**
  - `mcp_v3.test.ts`: test `master_create` -> `master_update_settings` -> `item_upsert` (with `period`/`unified`/`variantKind`) -> `master_clone` -> `master_preview` (`primary` & `all_branches`) -> `master_history` (verifies `actor === 'mcp_agent'`) -> `variant_delete` (rejects deleting last variant, succeeds when >= 2) -> `item_delete` -> cross-tenant 404 isolation (Review Focus #4).
  - `mcp_v3.test.ts`: verify `.agents/skills/cvkit/SKILL.md` and `public/skills/cvkit/SKILL.md` are byte-for-byte identical.
  - `bridge.test.ts`: test creating and claiming a Bridge task with `context: { targetKind: 'master', masterId, masterName }` and verify `context` round-trips cleanly.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npx vitest run --maxWorkers=2 functions/api/mcp_v3.test.ts functions/api/bridge.test.ts`
  - Expected: FAIL on missing tools/fields.

- [ ] **Step 3: Implement MCP tools, Bridge master context, `cvkit-bridge.mjs` prompt branch, and dual `SKILL.md` sync**
  - Delegate all MCP master operations to `_masterService.ts` with `actor: 'mcp_agent'`.

- [ ] **Step 4: Run tests to verify pass**
  - Run: `npx vitest run --maxWorkers=2 functions/api/mcp_v3.test.ts functions/api/bridge.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git add functions/api/_mcp.ts functions/api/_routes/bridge.ts packages/cvkit-bridge/bin/cvkit-bridge.mjs .agents/skills/cvkit/SKILL.md public/skills/cvkit/SKILL.md functions/api/mcp_v3.test.ts functions/api/bridge.test.ts`
  - `git commit -m "feat(mcp): achieve 39-tool Master parity, Bridge master dispatch, and dual SKILL.md sync"`

---

### Task 8: Master Workbench Right Dual-Engine Agent Dock (`MasterAgentDock.tsx`)

**Files:**
- Create: `web/src/features/master/MasterAgentDock.tsx`
- Modify: `web/src/features/master/MasterManagerPage.tsx`

**Interfaces:**
- Consumes: Task 6 `api.streamMasterAgent`, Task 7 `api.bridgeDevices` / `api.createBridgeTask` / `api.bridgeTask`, Task 2 `localStore` / `repo`, Task 5 `MasterManagerPage`
- Produces:
  - `MasterAgentDock({ masterId, master, items, variants, derivedResumes, isLocalMaster, onApplyLocalMutation, onRefreshCloud, onOpenResume, onClose })`
  - Dual-engine switch `[云端 Agent | 本地 Agent]`:
    - **云端 Agent**: streaming thinking + tool step cards + starter prompt chips (「口语整理一段经历」「把某项目派生出架构师分支」「按 JD + 自选模板生成一页简历」「按时间线总结我近半年成长」) + instant live refresh of cloud bundle/preview/timeline or local `localStore` mutation commit + clickable link card when a resume is generated!
    - **本地 Agent**: live Bridge device selector & task dispatch (`context: { targetKind: 'master', masterId, masterName }`) with automatic bundle/timeline polling when the task finishes, plus 1-click copyable MCP prompt & install command fallback when offline or local-only.

- [ ] **Step 1: Implement `MasterAgentDock.tsx` and mount it into `MasterManagerPage.tsx`**
  - Keep strict zero-shadow Figma UI3 styling, persisted chat turns per `masterId` (`cvkit_master_agent_v1:<masterId>`), AbortController cleanup on unmount/master switch, and responsive drawer presentation on screens `< 1024px`.

- [ ] **Step 2: Run typecheck, lint, and tests**
  - Run: `npx tsc --noEmit; npx biome lint web/src/features/master; npx vitest run --maxWorkers=2 web/src/design-system/designSystem.test.ts`
  - Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add web/src/features/master/MasterAgentDock.tsx web/src/features/master/MasterManagerPage.tsx`
  - `git commit -m "feat(master): mount streaming Cloud Agent and Local Bridge dock in Master Workbench"`

---

## Milestone 3: BYOK Custom Models & Final Verification Gate

### Task 9: Backend BYOK Transport, Strict Public-HTTPS SSRF Defense, Test Endpoint & Quota Exemption

**Files:**
- Modify: `functions/_llm.ts`, `functions/api/_ctx.ts`, `functions/api/_routes/ai.ts`, `functions/api/_routes/master.ts`, `functions/api/_agent.ts`, `functions/api/_masterAgent.ts`, `functions/api/_masterService.ts`, `functions/_llm.test.ts`

**Interfaces:**
- Produces in `functions/_llm.ts`:
  - `ByokOverride = { baseUrl: string; apiKey: string; model: string }`
  - `validateByokBaseUrl(raw: string): { ok: true; baseUrl: string } | { ok: false; error: string }` (HTTPS-only, port empty/443 only, no userinfo, rejects bare IPv4/IPv6, `localhost`, `.local`, `.internal`, `.arpa`, single-label hosts, strips trailing `/chat/completions`, len <= 256)
  - `extractByokOverride(req: Request): { ok: true; override: ByokOverride | null } | { ok: false; error: string }` reading `X-CVKit-LLM-Base-URL`, `X-CVKit-LLM-API-Key`, `X-CVKit-LLM-Model`
  - `callLlm` & `callLlmStream` accepting optional `override?: ByokOverride | null`: sets `redirect: 'manual'`, rejects 3xx responses with clear error, and NEVER logs `apiKey` in `logAiFail` or error strings
  - `guardAi` & `guardAiOptional` in `functions/api/_ctx.ts`: check BYOK first; when valid BYOK present, bypass platform `LLM_API_KEY` requirement, bypass AI credit deduction and guest 5/day limit, enforce 30 req/min/IP anti-abuse limit, and return `{ ..., usingByok: true, byok }`
  - `POST /api/ai/test-byok` in `registerPublicAiRoutes`: validates BYOK override and runs minimal `max_tokens: 8` ping returning `{ ok: true, model, latencyMs }`

- [ ] **Step 1: Write failing security & behavior tests in `functions/_llm.test.ts`**
  - `validateByokBaseUrl` accepts `https://api.openai.com/v1`, `https://api.deepseek.com/v1/chat/completions` (normalized), `https://generativelanguage.googleapis.com/v1beta/openai`.
  - Rejects `http://api.openai.com/v1`, `https://localhost/v1`, `https://127.0.0.1/v1`, `https://169.254.169.254/latest`, `https://10.0.0.1/v1`, `https://[::1]/v1`, `https://internal.local/v1`, `https://user:pass@api.openai.com/v1`, `https://api.openai.com:8443/v1`, `https://metadata/v1` (Review Focus #5).
  - `callLlm` & `callLlmStream` with `override`: verify `redirect: 'manual'` is passed, HTTP 302 returns explicit redirect-rejected error, and upstream failure error/ops_events NEVER include the BYOK `apiKey` (Review Focus #5).
  - `guardAiOptional` & `guardAi` with valid BYOK succeed even when `env.LLM_API_KEY` is unset and deduct 0 credits / 0 guest daily quota.

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run --maxWorkers=2 functions/_llm.test.ts`
  - Expected: FAIL (`validateByokBaseUrl` / `extractByokOverride` not found).

- [ ] **Step 3: Implement BYOK validation, `callLlm`/`callLlmStream` override, guard integration, and `/api/ai/test-byok`**
  - Thread `guard.byok` through all AI routes (`ai.ts`, `master.ts`, `_agent.ts`, `_masterAgent.ts`, `_masterService.ts`).

- [ ] **Step 4: Run backend test suite**
  - Run: `npx vitest run --maxWorkers=2 functions/_llm.test.ts functions/api/agent.test.ts functions/api/masterAgent.test.ts functions/api/masterService.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git add functions/_llm.ts functions/_llm.test.ts functions/api/_ctx.ts functions/api/_routes/ai.ts functions/api/_routes/master.ts functions/api/_agent.ts functions/api/_masterAgent.ts functions/api/_masterService.ts`
  - `git commit -m "feat(byok): add SSRF-hardened BYOK model proxy, test endpoint, and quota exemption"`

---

### Task 10: Frontend BYOK Store & Config UI + Full-Repo Gate Verification

**Files:**
- Create: `web/src/core/byok.ts`, `web/src/core/byok.test.ts`, `web/src/components/ByokSettingsCard.tsx`
- Modify: `web/src/core/api/client.ts`, `web/src/features/account/AccountPage.tsx`, `web/src/features/resume/AiAgentPanel.tsx`, `web/src/features/master/MasterAgentDock.tsx`

**Interfaces:**
- Consumes: Task 9 `POST /api/ai/test-byok` and `X-CVKit-LLM-*` headers
- Produces:
  - `web/src/core/byok.ts`: `BYOK_PRESETS` (`openai`, `deepseek`, `openrouter`, `gemini`, `siliconflow`, `custom`), `loadByokConfig()`, `saveByokConfig()`, `clearByokConfig()`, `isByokActive()`, `buildByokHeaders()`, plus reactive `useByokConfig()` hook synced across tabs/components via custom event `cvkit:byok-changed`
  - `client.ts`: automatically attaches `buildByokHeaders()` on ALL AI/Agent REST and SSE streaming requests (`/ai`, `/ai/*`, `/agent/*`, `/jd/*`, `/master/chat`, `/master/import`), including `streamAgent` and `streamMasterAgent`
  - `ByokSettingsCard`: zero-shadow configuration card with preset selector, Base URL, masked API Key input, Model ID, 「测试连通性」 button, enable switch, 「清除本地密钥」 button, and clear privacy note
  - Mounted in `AccountPage.tsx` (accessible even before login!) AND opened from a quick modal/button in the model selector of both `AiAgentPanel.tsx` and `MasterAgentDock.tsx` (showing active `⚡ 自接：<model>` badge)

- [ ] **Step 1: Write failing tests in `web/src/core/byok.test.ts`**
  - Verify `saveByokConfig` / `loadByokConfig` / `clearByokConfig` round-trip, `buildByokHeaders()` returns empty object when disabled or incomplete, returns exact 3 headers when enabled and valid, and never mutates `cvkit:guest:v1` cloud-syncable store.

- [ ] **Step 2: Run test to verify failure**
  - Run: `npx vitest run --maxWorkers=2 web/src/core/byok.test.ts`
  - Expected: FAIL (`byok.ts` not found).

- [ ] **Step 3: Implement `byok.ts`, `ByokSettingsCard.tsx`, `client.ts` header wiring, `AccountPage.tsx`, `AiAgentPanel.tsx`, and `MasterAgentDock.tsx`**

- [ ] **Step 4: Run full project verification gate**
  - Run: `npm run gate`
  - Verify ALL checks pass cleanly: `tsc --noEmit`, `biome lint`, full Vitest suite (including `designSystem.test.ts`, `templateAssets.test.ts`, all new tests), and `vite build`.

- [ ] **Step 5: Commit**
  - `git add web/src/core/byok.ts web/src/core/byok.test.ts web/src/components/ByokSettingsCard.tsx web/src/core/api/client.ts web/src/features/account/AccountPage.tsx web/src/features/resume/AiAgentPanel.tsx web/src/features/master/MasterAgentDock.tsx`
  - `git commit -m "feat(byok): add browser-local BYOK model settings UI and wire across Web Agents"`
