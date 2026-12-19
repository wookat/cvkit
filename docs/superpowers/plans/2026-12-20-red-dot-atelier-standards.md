# cvkit Full-Stack Standards & Warm Paper Atelier Red-Dot Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native mode chosen by user) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish living Frontend/Backend engineering standards, Biome + strict TypeScript (`noImplicitAny: true`) gates, the 3-layer **Warm Paper Atelier** Design System (14 primitives + zero-dep SVG icon kit), a calm 52px single-row App Shell & Editor with full `390×844` mobile ergonomics, unified RFC 9457 / 100% Zod / `camelCase` / `X-Request-Id` backend contracts + OpenAPI 3.1, and verify via multi-persona browser re-testing before production deployment.

**Architecture:** All visual styling flows strictly through `web/src/design-system/tokens.css` (Primitive → Semantic Light/Dark → Component + Tailwind v4 `@theme`) and 14 reusable primitives under `web/src/design-system/primitives/`, eliminating all 12 `!important` dark-mode hacks and raw emoji UI icons. Backend API routes share `shared/schemas.ts` (100% Zod) and `functions/api/_errors.ts` (RFC 9457 Problem Details + `logJson`), returning uniform `camelCase` JSON with end-to-end `X-Request-Id` propagation into `cvkit-render`.

**Tech Stack:** React 19, Vite 8 (Rolldown), Tailwind CSS v4, TypeScript 5.6 (`strict` + `noImplicitAny`), Biome, CodeMirror 6, Milkdown, dnd-kit, Cloudflare Pages Functions, Hono, Drizzle ORM, Zod v4, D1, KV, Cloudflare Browser Rendering (`cvkit-render`), Vitest + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-20-red-dot-atelier-standards-design.md`

## Global Constraints

- Brand name is `cvkit`; sole production domain is `https://codecv.zalize.com`; package manager is `npm` only.
- No heavy runtime UI/router/state libraries (zero React Router, Redux, MUI, AntD, Chakra). Only devDependency added is `@biomejs/biome`.
- Self-hosted fonts only (`font-src 'self' data:`): Display serif uses self-hosted `Noto Serif SC` (`400`/`700` only); UI sans uses native system Latin + self-hosted `Noto Sans SC` (`400`/`500`/`700`).
- All 114 templates must remain 100% zero-regression (`scripts/verify-render.mjs`: `identical=114 improved=0 regression=0`).
- `PUT /api/resumes/:id/extras` photo cap strictly aligned with `functions/_paper.ts` `MAX_PHOTO_CHARS = 512_000`.
- Bundle budget: `index.js <= 90 kB` uncompressed, `EditorPage.js <= 60 kB` uncompressed; zero native `alert`/`confirm`/`prompt`; zero `!important` dark-mode hacks; WCAG 2.2 AA contrast (`≥ 4.5:1` text, `≥ 3:1` `--border-strong` `#958A7B`/`#6E655B`).

## Review Focus

1. **RFC 9457 & `camelCase` contract parity across Web, LocalStore, Sync & MCP:** Changing `update_time`→`updatedAt` / `created_at`→`createdAt` / `company_name`→`companyName` and switching to `application/problem+json` must not break `localStore.importBackup` of legacy v1 backups, `sync.ts`, `client.ts` 401 refresh retry (including `exportFile`), or MCP `isError: true` handling.
2. **Warm Paper Atelier Dark Mode & WCAG contrast completeness:** Every page (Landing, Gallery pills/favs, Editor CodeMirror + toolbar + popovers, Master Drawer, Resumes, Progress table, Account, Modals) must cleanly honor `html.cv-dark` without white cutouts or invisible CTAs, while keeping ONLY the A4 resume paper white.
3. **Editor 3-pane & Mobile `390×844` responsiveness:** At `1440×900`, the left `MasterLibrary` drawer (`296px shrink-0`) must never be crushed; at `390×844`, the mobile editor must show 52px bar + 3-tab switcher (`母库|编辑|预览`) with zero horizontal viewport overflow and auto-fitted A4 preview.
4. **Template seed cleanup safety:** Replacing CloudBase avatar URLs with `/images/avatar-placeholder.svg` and sanitizing legacy `CodeCV` brand/email strings in `public/seeds/tpl/*.json` must preserve 114/114 valid JSON files, zero broken local assets, and `verify-render.mjs` `identical=114 regression=0`.
5. **Accessibility & Focus Traps:** `Dialog` and `Drawer` must trap `Tab`/`Shift+Tab`, close on `Escape`, restore focus on close, expose `aria-labelledby`, and every `<button>` must have explicit `type="button"` (or `"submit"`).

---

### Task 1: Living Standards Docs, Biome Toolchain & OpenAPI 3.1 Contract

**Files:**
- Create: `biome.json`, `CONTRIBUTING.md`, `SECURITY.md`, `docs/api/openapi.yaml`, `docs/standards/01-design-system.md`, `docs/standards/02-frontend-engineering.md`, `docs/standards/03-accessibility.md`, `docs/standards/04-backend-api.md`, `docs/standards/05-observability-security.md`, `docs/standards/06-mcp-parity.md`, `docs/standards/adr/0001-template.md`, `docs/standards/adr/0002-local-first-and-zaccount-sso.md`, `docs/standards/adr/0003-warm-paper-atelier-design-system.md`
- Modify: `package.json`, `docs/STANDARDS.md`, `scripts/gate.mjs`, `.github/workflows/gates.yml`

**Interfaces:**
- Produces: `npm run lint` (`biome check`), `npm run format`, living standards index and OpenAPI 3.1 contract referenced by Tasks 2–6.

- [ ] **Step 1:** Install `@biomejs/biome` as a `devDependency` and create `biome.json` scoped to `web/src/`, `functions/`, `shared/` (excluding `shared/mth/` vendor-ported internals if needed, or clean rules). Add `lint` & `format` scripts to `package.json`.
- [ ] **Step 2:** Author `docs/STANDARDS.md`, `docs/standards/01~06`, `docs/standards/adr/0001~0003`, `docs/api/openapi.yaml`, `CONTRIBUTING.md`, and `SECURITY.md`.
- [ ] **Step 3:** Wire `npm run lint` into `scripts/gate.mjs` (initially warning/scoped or ready to enforce strictly once Tasks 2–6 clear existing `any` & button types — run `biome check` and record exact baseline; full strict enforcement in Task 6).
- [ ] **Step 4:** Verify `npm run gate` passes and commit.

---

### Task 2: Backend Contract Overhaul — RFC 9457, 100% Zod, Uniform `camelCase`, `X-Request-Id`/`logJson`, Atomic `execBatch` & Honest 404s

**Files:**
- Create: `shared/schemas.ts`, `functions/api/_errors.ts`
- Modify: `shared/types.ts`, `functions/api/[[route]].ts`, `functions/api/_ctx.ts`, `functions/api/_routes/{public,account,master,resumes,ai,workspace,admin}.ts`, `functions/api/_export.ts`, `functions/api/_mcp.ts`, `functions/p/[id].ts`, `functions/sitemap.xml.ts`, `services/renderer/src/index.ts`, `web/src/core/api/client.ts`, `web/src/core/localStore.ts`, `web/src/core/mdImport.ts`, `web/src/core/sync.ts`, `tsconfig.json`
- Test: `functions/api/api.test.ts`, `functions/ssr.test.ts`, `web/src/core/localStore.test.ts`, `web/src/core/mdImport.test.ts`, `web/src/core/sync.test.ts`

**Interfaces:**
- Produces:
  - `problem(c, status, code, title, detail, errors?)` & `logJson(event, data)` in `functions/api/_errors.ts`
  - Shared Zod schemas in `shared/schemas.ts` (`ResumeCreateSchema`, `ResumePatchSchema`, `ResumeExtrasSchema`, `ItemCreateSchema`, `VariantCreateSchema`, `ProgressCreateSchema`, `ProgressPatchSchema`, `AiActionSchema`, `JdSelectSchema`, `JdGenerateSchema`, `JdBatchSchema`, `JdGapSchema`, `MasterChatSchema`, `MasterCreateSchema`, `MasterImportSchema`, `CommentCreateSchema`, `MianjingCreateSchema`, `FavoriteSetSchema`)
  - Uniform `camelCase` `shared/types.ts` + strongly typed `web/src/core/api/client.ts` (0 `any`, `ApiError` with `.code`, `.status`, `.requestId`, `.errors`).

- [ ] **Step 1 (RED):** Add failing tests in `functions/api/api.test.ts`, `web/src/core/localStore.test.ts`, and `web/src/core/mdImport.test.ts` asserting:
  - RFC 9457 `application/problem+json` response (`type`, `title`, `status`, `code`, `detail`, `requestId`, `errors[]`) on invalid Zod body and `404` on foreign/missing `PATCH /api/resumes/:id`, `DELETE /api/resumes/:id`, `DELETE /api/progress/:id`, `DELETE /api/mcp-tokens/:id`.
  - `X-Request-Id` response header + forwarded header into `RENDERER`.
  - `PUT /api/resumes/:id/extras` rejects disallowed key and rejects `photo > 512_000` chars with `400`.
  - Uniform `camelCase` responses on `/api/progress` (`updatedAt`), `/api/resumes/:id/versions` (`createdAt`), `/api/posts` (`contentMd`, `createdAt`), `/api/mianjing` (`companyName`, `createdAt`), `/api/admin/events` (`createdAt`), and `PATCH /api/progress/:id` skips duplicate event when status is unchanged.
  - MCP tool error returns `isError: true`.
  - `localStore.importBackup` migrates legacy v1 `update_time` → `updatedAt`, and `parseMarkdownToMasterItems` preserves preamble before first `##`.
- [ ] **Step 2:** Run Vitest on those test files and verify RED failure.
- [ ] **Step 3 (GREEN):** Implement `shared/schemas.ts`, `functions/api/_errors.ts`, update `shared/types.ts`, all backend routes, `_ctx.ts`, `_export.ts`, `_mcp.ts`, `p/[id].ts`, `sitemap.xml.ts`, `services/renderer/src/index.ts`, `client.ts`, `localStore.ts`, `mdImport.ts`, `sync.ts`, and callers referencing old snake_case fields (`ProgressPage.tsx`, `VersionHistoryDrawer.tsx`, `CommunityPage.tsx`, `AdminPage.tsx`). Enable `"noImplicitAny": true` in `tsconfig.json`.
- [ ] **Step 4:** Run `npm run gate`, `wrangler pages functions build --outdir=.cache/functions-bundle`, and `services/renderer` `npm run typecheck`. Verify 100% GREEN.
- [ ] **Step 5:** Commit Task 2 and record in ledger.

---

### Task 3: 「Warm Paper Atelier」3-Layer Design Tokens, 14 UI Primitives & Zero-Dep SVG Icon Kit

**Files:**
- Create: `web/src/design-system/tokens.css`, `web/src/design-system/index.ts`, `web/src/design-system/primitives/{Icon,Button,Field,Badge,Card,Alert,EmptyState,Skeleton,Dialog,Drawer,Popover,Tabs,ErrorBoundary}.tsx`, `web/src/design-system/designSystem.test.ts`
- Modify: `web/src/index.css`, `web/src/components/Feedback.tsx`, `web/src/components/LoginPromptModal.tsx`, `web/src/main.tsx`

**Interfaces:**
- Produces: Complete barrel export from `web/src/design-system` (`Icon`, `Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Badge`, `Card`, `Alert`, `EmptyState`, `Skeleton`, `Dialog`, `Drawer`, `Popover`, `DropdownMenu`, `Tabs`, `ErrorBoundary`) + Warm Paper Atelier CSS custom properties.

- [ ] **Step 1 (RED):** Write `web/src/design-system/designSystem.test.ts` asserting:
  - `tokens.css` & `index.css` contain ZERO `!important` declarations, define `--border-strong: #958A7B` (light) and `#6E655B` (dark) with computed WCAG contrast `>= 3.0:1`, and define `:focus-visible` and `prefers-reduced-motion`.
  - `Button` defaults to `type="button"` and sets `aria-busy="true"` when `loading`.
  - `Dialog` renders `role="dialog" aria-modal="true"`, closes on `Escape`, and traps focus.
- [ ] **Step 2:** Run `npx vitest run web/src/design-system/designSystem.test.ts` → verify FAIL.
- [ ] **Step 3 (GREEN):** Implement `tokens.css`, slim `index.css`, all 14 primitives + `Icon` kit, refactor `Feedback.tsx` & `LoginPromptModal.tsx` onto `Dialog`/`Button`/`Icon`, and wrap `main.tsx` in `<ErrorBoundary>`.
- [ ] **Step 4:** Run `npm run gate` & `npm run build` → verify PASS.
- [ ] **Step 5:** Commit Task 3 and record in ledger.

---

### Task 4: History URL Router, 52px App Shell, Mobile Bottom Nav, Seed Cleanup, Landing & Template Gallery

**Files:**
- Create: `web/src/core/router.ts`, `web/src/core/router.test.ts`, `web/src/core/useMasterImport.ts`, `web/src/features/templates/taxonomy.ts`, `web/src/features/templates/taxonomy.test.ts`, `public/images/avatar-placeholder.svg`
- Modify: `web/src/App.tsx`, `web/src/features/landing/Landing.tsx`, `web/src/features/templates/TemplateGallery.tsx`, `public/seeds/tpl/*.json` (targeted brand/email/avatar cleanup only)

**Interfaces:**
- Produces:
  - `useAppRoute()` & `navigate(path)` in `web/src/core/router.ts`
  - `useMasterImport(opts)` in `web/src/core/useMasterImport.ts`
  - `TAXONOMY_GROUPS`, `matchTaxonomy(tags, groupKey, value)` in `web/src/features/templates/taxonomy.ts`

- [ ] **Step 1 (RED):** Write `web/src/core/router.test.ts` (maps `/templates`, `/resumes`, `/master`, `/progress`, `/community`, `/account`, `/admin`, `/builder`, `/editor`, and legacy `/?r=x`/`/?tpl=22`) and `web/src/features/templates/taxonomy.test.ts` (deduplicates `应届`/`应届生` and `简洁`/`简约`, groups into 场景/岗位/风格).
- [ ] **Step 2:** Run Vitest on both test files → verify FAIL.
- [ ] **Step 3 (GREEN):**
  - Implement `router.ts`, `useMasterImport.ts`, `taxonomy.ts`, `public/images/avatar-placeholder.svg`.
  - Clean `public/seeds/tpl/*.json` targeted brand strings (`CodeCV*`, `codecv*@163.com`/`qq.com`, `github.com/acmenlei/codecv`, CloudBase avatar URLs → `/images/avatar-placeholder.svg`).
  - Redesign `Landing.tsx` (Warm Paper Atelier `Noto Serif SC` `400`/`700`, static `/covers/*.webp` 12-card showcase, zero broken images, clean copy).
  - Redesign `TemplateGallery.tsx` (3-axis clean filters, mobile single-row horizontal scroll pills, SVG heart with rollback, `Dialog` preview synced to `shown` with dark warm scrim & highlighted auto-scroll).
  - Redesign `App.tsx` (52px single-row desktop header: `cvkit` + 4 core tabs + `发现 ▾` | `继续编辑` + theme `IconButton` + single User/Sync pill; mobile 52px top bar + 56px bottom 4-Tab nav; SPA History routing).
- [ ] **Step 4:** Run `npm run gate` (confirm `identical=114 regression=0`!) & `npm run build` → verify PASS.
- [ ] **Step 5:** Commit Task 4 and record in ledger.

---

### Task 5: 52px Single-Row Editor Workbench, Atelier CodeMirror Theme, Fixed 3-Pane/Mobile Layout & Rich-Mode Polish

**Files:**
- Create: `web/src/features/resume/atelierCmTheme.ts`, `web/src/features/resume/useResumeExport.ts`
- Modify: `web/src/features/resume/EditorToolbar.tsx`, `web/src/features/resume/PreviewPane.tsx`, `web/src/features/resume/ContentEditor.tsx`, `web/src/features/resume/VersionHistoryDrawer.tsx`, `web/src/features/resume/AiPanel.tsx`, `web/src/features/resume/EditorPage.tsx`

**Interfaces:**
- Consumes: `web/src/design-system`, `web/src/core/router.ts`
- Produces: Calm 52px single-row editor workbench (`排版 ▾` Popover, `导出 ▾` Dropdown, `换模板` Drawer, collapsible `296px shrink-0` `MasterLibrary`, Atelier Light/Dark CodeMirror with `lineWrapping`, auto-fit `PreviewPane`, mobile 3-tab `[母库 | 编辑 | 预览]` with zero clipping).

- [ ] **Step 1:** Implement `atelierCmTheme.ts` (Warm Paper Light + Warm Obsidian Dark + `EditorView.lineWrapping`) and extract `useResumeExport.ts` (cloud export, `.md`, CSP-safe `printPdf`, photo compression).
- [ ] **Step 2:** Upgrade `PreviewPane.tsx` (add `autoFit` container-width scaling via `ResizeObserver`, keep only `.re-render` white paper in dark mode) and `ContentEditor.tsx` (cap avatar preview `96×96`, quiet `:::` directive styling, compact Bold/Italic/H2/List micro-bar).
- [ ] **Step 3:** Rebuild `EditorToolbar.tsx` (single 52px bar + `排版 ▾` Popover + `导出 ▾` Dropdown + theme toggle + `e.target.value = ''` on photo upload), `VersionHistoryDrawer.tsx` (using `Drawer` primitive), `AiPanel.tsx` (Atelier tokens + functional `setMd`), and `EditorPage.tsx` (remove `.cv-light-zone`, fix `shrink-0` / `min-w-0` 3-pane flex, mobile 3-tab switcher, template-picker `Drawer`).
- [ ] **Step 4:** Run `npm run gate` & `npm run build` (verify `EditorPage.js <= 60 kB` and `ContentEditor`/`AiPanel` remain lazy chunks) → verify PASS.
- [ ] **Step 5:** Commit Task 5 and record in ledger.

---

### Task 6: Business Pages Red-Dot Upgrade (`Master`, `Resumes`, `Progress`, `Account`, `Community`, `Admin`, `Builder`) + Zero `any` + Strict Biome Gate

**Files:**
- Modify: `web/src/features/master/{MasterManagerPage,MasterItemCard,MasterLibrary,JdTailorPanel}.tsx`, `web/src/features/resume/ResumeList.tsx`, `web/src/features/progress/ProgressPage.tsx`, `web/src/features/account/AccountPage.tsx`, `web/src/features/community/CommunityPage.tsx`, `web/src/features/admin/AdminPage.tsx`, `web/src/features/builder/BuilderChat.tsx`, `scripts/gate.mjs`, `biome.json`

**Interfaces:**
- Consumes: `web/src/design-system`, `web/src/core/router.ts`, `web/src/core/useMasterImport.ts`, typed `shared/types.ts` & `client.ts`

- [ ] **Step 1:** Redesign `MasterManagerPage.tsx` (sole home for master switcher + `AI 建库` + `useMasterImport`; right-side `Drawer` for multi-version editing; fixed mobile add-form order), `MasterItemCard.tsx`, `MasterLibrary.tsx` (semantic `<button>` drag handle + `aria-label` + error toasts), and `JdTailorPanel.tsx` (SPA navigation via `navigate` instead of `location.href`).
- [ ] **Step 2:** Redesign `ResumeList.tsx` (WebP cover thumbnail + template name + bound job count + primary `继续编辑` + `•••` `DropdownMenu` + `+ 从模板新建` + clipboard error feedback).
- [ ] **Step 3:** Redesign `ProgressPage.tsx` (all 8 stages in funnel, desktop Table/Card toggle, explicit form labels, one-click `推进 → 下一阶段`, SPA resume open, expandable timeline).
- [ ] **Step 4:** Redesign `AccountPage.tsx` (Warm Paper tier matrix, current-plan badge, clean `ZAL-*` redeem without raw backticks, highlighted Local Backup card, MCP token table) and upgrade `CommunityPage.tsx`, `AdminPage.tsx`, `BuilderChat.tsx` onto Design System primitives with full ARIA labels & zero `any`.
- [ ] **Step 5:** Enforce strict `npm run lint` (Biome `noExplicitAny: error`, `useButtonType: error`) in `scripts/gate.mjs`, verify **0 `any`**, **0 emoji UI icons**, **0 `!important` dark hacks**, **0 native popups**, `npm run gate`, `npm run build` (`index.js <= 90 kB`, `EditorPage.js <= 60 kB`), `wrangler pages functions build`, `services/renderer` `typecheck`, and commit Task 6.

---

### Task 7: Whole-Branch `pro` Review + TDD Fix Pass + Round-2 Multi-Persona Browser Visual Verification + Merge & Deploy

**Files:**
- Modify: `README.md`, `docs/ARCHITECTURE.md`, `docs/HANDOFF.md` (sync docs), plus any TDD fixes from review

- [ ] **Step 1:** Update `README.md`, `docs/ARCHITECTURE.md`, `docs/HANDOFF.md` to reflect Warm Paper Atelier Design System, Biome + strict TS, RFC 9457, OpenAPI 3.1, and commit.
- [ ] **Step 2:** Dispatch ONE fresh `pro` Whole-Branch Code Reviewer against `main...HEAD` (passing spec, plan, all 5 Review Focus items verbatim, and ledger rulings). Fix all Critical & Important findings in ONE TDD pass and ledger all Deferred Minors.
- [ ] **Step 3:** Dispatch Round-2 Browser Verification Personas against `http://127.0.0.1:5173/` (Desktop `1440×900` Light & Dark + Mobile `390×844` across Landing, Gallery, Preview Modal, Editor, Master Drawer, Resumes, Progress Table, Account) and inspect host-verified screenshots with `read_file`. Fix any visual defect found before merging!
- [ ] **Step 4:** Merge `feat/red-dot-atelier-standards` into `main` (`--ff-only`), push `origin/main`, deploy `cvkit-render` and `cvkit` Pages, and smoke-test live `https://codecv.zalize.com`.
