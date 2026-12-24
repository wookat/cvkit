# Global Upgrade & 150 Proprietary Templates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the platform into a 100% proprietary, globally competitive resume studio with centralized brand config + Concept A geometric SVG logo, all 114 existing templates modernized and de-open-sourced plus 36 new international flagship templates (150 total), full A4/US Letter support, EN/ZH i18n, zero-login PDF/DOCX import, live ATS & JD keyword diagnostics, and native `.docx` export.

**Architecture:** Introduce `shared/brand.ts` as the single brand/token source across SPA and SSR, replace third-party Ali `iconfont` with an inline SVG icon engine inside `shared/mth/icons.ts`, normalize all 114 legacy CSS skins onto A4/Letter-capable tokenized geometry while adding a declarative `flagship-engine.css` powering 36 original international/academic/editorial/Pro templates, and extend `renderContract.ts` + `services/renderer` + `EditorPage` for dual paper sizes, ATS diagnostics, zero-login import, EN/ZH i18n, and pure OOXML `.docx` generation.

**Tech Stack:** React 19, TypeScript 5.6, Tailwind CSS 4, Base UI, Cloudflare Pages Functions + Hono + D1 + KV, Cloudflare Puppeteer Renderer (`services/renderer`), `unpdf`, `mammoth`, Vitest, Biome.

**Spec:** `C:/Users/yotal/.gemini/antigravity/brain/d724162c-f6ff-4d51-a1a1-86d86890f89d/global_product_strategy_and_brand_blueprint.md`

## Global Constraints

- Brand name stays parameterized in `shared/brand.ts` (default display name `cvkit`, dynamic origin from `location.origin` / `request.url` with fallback `https://codecv.zalize.com`) so switching to a newly purchased independent domain requires editing one file only.
- Logo visual mark follows **Concept A (Architectural Precision Grid)**: deep ink `#18181B` + electric cobalt `#0072E5` anchor square, strictly flat 2D SVG, crisp at 16px favicon.
- Strict Figma Studio UI3 flat aesthetic: ZERO `shadow-*` / `box-shadow`, ZERO `!important` in app CSS and template CSS, WCAG 2.2 AA contrast in Light & Dark modes, unified `#0072E5` primary brand blue across SPA and SSR.
- All 114 existing template IDs MUST remain backward-compatible for saved drafts and SEO URLs (`/t/:id`, `/jianli/*`) while being stripped of `!important`, hardcoded `mm`, third-party images, and legacy `CodeCV` / `小C` / `acmenlei` strings; total catalog reaches 150 templates (114 upgraded + 36 new flagship).
- Zero TypeScript `any` in production code (`noExplicitAny: "error"`), Biome 0 errors, `tsc --noEmit` 0 errors, all Vitest suites passing, `verify-render.mjs` 0 regressions across all 150 templates.
- Windows PowerShell 5.1 shell: never use `&&` / `||` command chaining.

## Review Focus

1. **Legacy saved drafts referencing old template IDs (`22`, `10front_end`, `7simple_avatar`) or old `icon:alibaba` tokens**: must render cleanly without missing glyphs, broken layout, or console errors after removing `iconfont.*` and upgrading all 114 CSS skins.
2. **US Letter (`816×1056px`) vs A4 (`794×1123px`) parity across Preview, Page-Break lines, Measure, PDF/PNG Export, and `.docx` Export**: switching paper size must update paper width/height, page-count math, `@page` size in `_export.ts`, Puppeteer PDF format in `services/renderer`, and OOXML `w:pgSz` in `.docx` identically.
3. **Zero-login PDF/DOCX import with malformed, encrypted, oversized (>6MB), or empty files**: must return clean RFC 9457 / friendly localized error messages without crashing the worker or poisoning `localStore`.
4. **ATS Blind / Compliance Mode (`ats_blind`)**: hiding photo and personal metadata must be non-destructive (toggling back restores the original photo/text intact) and must apply identically in live preview and exported PDF/PNG.
5. **OOXML `.docx` export with CJK characters, XML special chars (`&`, `<`, `>`), multi-column `::: start ... ::: end` rows, and hyperlinks**: must produce valid unzippable OOXML (`[Content_Types].xml`, `_rels/.rels`, `word/document.xml`, `word/styles.xml`) with zero XML escaping corruption and valid CRC32 headers.

---

## Phase 0: Brand Config, Concept A SVG Logo & Design-Token Unification

### Task 1: Centralize Brand Config (`shared/brand.ts`) & Concept A SVG BrandMark Across SPA + SSR

**Files:**
- Create: `shared/brand.ts`
- Modify: `web/src/design-system/primitives/StudioControls.tsx:108-121`
- Modify: `public/favicon.svg`
- Modify: `web/index.html`
- Modify: `functions/_seo/render.ts`
- Modify: `functions/gallery.ts`
- Modify: `functions/t/[id].ts`
- Modify: `functions/p/[id].ts`
- Modify: `functions/r/[id].ts`
- Modify: `functions/api/_export.ts:25-48`
- Test: `shared/brand.test.ts`

**Interfaces:**
- Produces: `BRAND` constant (`name`, `defaultOrigin`, `primaryHex: '#0072E5'`, `primaryHoverHex: '#005EC4'`, `inkHex: '#18181B'`), `resolveBrandOrigin(runtimeOrigin?: string): string`, `CONCEPT_A_SVG_INNER` (pure SVG paths for 24×24 Concept A grid mark), `ssrBrandMarkHtml(): string`.
- Consumed by: `StudioControls.tsx`, `functions/_seo/render.ts`, `functions/r/[id].ts`, `functions/api/_export.ts`, `Landing.tsx`, `AgentIntegrationHub.tsx`.

- [ ] **Step 1: Write failing unit tests in `shared/brand.test.ts`**
  Assert `BRAND.primaryHex === '#0072E5'`, `resolveBrandOrigin('https://resugrid.com/editor') === 'https://resugrid.com'`, `resolveBrandOrigin('') === BRAND.defaultOrigin`, and `ssrBrandMarkHtml()` emits an `<svg` containing `#0072E5` with zero legacy 4-color `cv-mark` spans.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run shared/brand.test.ts`
  Expected: FAIL (module not found).
- [ ] **Step 3: Implement `shared/brand.ts` and Concept A SVG geometry**
  Define `BRAND`, `resolveBrandOrigin`, and `CONCEPT_A_SVG_INNER` (3 crisp `#18181B` / `currentColor` asymmetric precision grid blocks forming an abstract R-grid + 1 `#0072E5` anchor square in `viewBox="0 0 24 24"`).
- [ ] **Step 4: Replace `BrandMark`, `public/favicon.svg`, `web/index.html`, SSR headers, and `_export.ts` watermark**
  - Update `BrandMark` in `StudioControls.tsx` to render Concept A inline SVG (`currentColor` bars + `#0072E5` cobalt square, crisp at 16px–48px in both Light & Dark modes).
  - Overwrite `public/favicon.svg` with clean standalone Concept A SVG (removing legacy `data-v-70b83f88` CodeCV yellow/pink icon).
  - Update `functions/_seo/render.ts` (`SSR_NAV_CSS` primary blue `#0D99FF` -> `BRAND.primaryHex` `#0072E5`, hover `#005EC4`; replace 4-square `SSR_BRAND_MARK_HTML` with `ssrBrandMarkHtml()`; remove legacy hardcoded domain strings in footer/copy).
  - Update `functions/r/[id].ts`, `functions/gallery.ts`, `functions/t/[id].ts`, `functions/p/[id].ts`, `functions/api/_export.ts` (`brand` watermark uses `BRAND.name` + dynamic host from `origin`), and `web/index.html` (add `<link rel="icon" href="/favicon.svg">`, update meta description for 150 templates & global readiness).
- [ ] **Step 5: Run tests & SSR test suite**
  Run: `npx vitest run shared/brand.test.ts functions/ssr.test.ts web/src/design-system/designSystem.test.ts`
  Expected: PASS (update `ssr.test.ts` assertion from `cv-mark` if needed to assert Concept A `<svg` + `#0072E5`).
- [ ] **Step 6: Commit**
  `git commit -m "feat(brand): centralize shared/brand.ts, ship Concept A geometric SVG logo and unify SPA/SSR cobalt tokens"`

### Task 2: Eliminate Hardcoded UI Hex Leaks, Legacy `.cv-*` Aliases & Unify Layout/Mobile Tokens

**Files:**
- Modify: `web/src/design-system/tokens.css`
- Modify: `web/src/index.css`
- Modify: `web/src/features/landing/Landing.tsx`
- Modify: `web/src/features/resume/PreviewPane.tsx`
- Modify: `web/src/features/resume/InspectorPanel.tsx`
- Modify: `web/src/features/progress/ProgressPage.tsx`
- Modify: `web/src/features/account/AgentIntegrationHub.tsx`
- Modify: `web/src/features/resume/useResumeExport.ts`
- Modify: `web/src/design-system/designSystem.test.ts`

**Interfaces:**
- Consumes: `BRAND`, `resolveBrandOrigin` from `shared/brand.ts`.
- Produces: Zero legacy `.cv-card/.cv-btn/.cv-input` / `--cv-*` aliases in `index.css` & `tokens.css`; semantic container tokens (`--container-reading: 800px`, `--container-workspace: 1200px`, `--container-gallery: 1360px`) and safe-area bottom inset helper.

- [ ] **Step 1: Audit all remaining references to `.cv-card`, `.cv-btn`, `.cv-input`, `--cv-*`, and `codecv` across `web/src`**
  Run PowerShell `Select-String` across `web/src` to confirm zero active callers of legacy CSS helpers before removing them.
- [ ] **Step 2: Add design-system token guard test in `web/src/design-system/designSystem.test.ts`**
  Assert `web/src/index.css` has zero `.cv-btn` / `--cv-` legacy aliases, `tokens.css` defines `--container-workspace` and `--action-primary-bg: #0072E5`, and `AgentIntegrationHub.tsx` / `Landing.tsx` / `useResumeExport.ts` contain zero hardcoded `codecv.zalize.com` strings (using `resolveBrandOrigin`).
- [ ] **Step 3: Clean `tokens.css`, `index.css`, and converge UI hex literals to CSS variables**
  - Add container & safe-area tokens to `tokens.css`; drop Layer 3 `--cv-*` aliases and `.cv-card/.cv-btn/.cv-input` from `index.css` (migrating any straggler component to Design System primitives / `var(--*)`).
  - Replace non-paper UI hex values in `Landing.tsx`, `PreviewPane.tsx` (overlay UI chrome), `ProgressPage.tsx`, and `InspectorPanel.tsx` with `var(--*)` semantic tokens so Light & Dark modes stay 100% harmonious.
  - Replace hardcoded `codecv.zalize.com` in `AgentIntegrationHub.tsx`, `Landing.tsx`, and `useResumeExport.ts` with `resolveBrandOrigin(...)` + `BRAND.name`.
- [ ] **Step 4: Run lint, typecheck, and design-system tests**
  Run: `npm run lint; npm run typecheck; npx vitest run web/src/design-system/designSystem.test.ts web/src/features/resume/useResumeExport.test.ts`
  Expected: 0 errors, all tests PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(ui): remove legacy CSS aliases, converge UI hex tokens and centralize brand origin"`

---

## Phase 1: Modernize & De-Open-Source ALL 114 Templates + 100% Original SVG Assets

### Task 3: Self-Owned Inline SVG Resume Icon Engine (Replace Ali `iconfont`)

**Files:**
- Create: `shared/mth/icons.ts`
- Modify: `shared/mth/lib/core/parseText.ts:88-93`
- Modify: `public/common.css`
- Modify: `web/src/features/resume/renderContract.ts:225` (`FONT_STYLESHEETS`)
- Modify: `web/index.html:13`
- Modify: `functions/api/_export.ts:40`
- Modify: `functions/jianli/[slug]/fanwen.ts:49`
- Delete: `public/fonts/iconfont.css`, `public/fonts/iconfont.ttf`, `public/fonts/iconfont.woff2`, `public/iconfont.colors.css`
- Test: `shared/mth/icons.test.ts`

**Interfaces:**
- Produces: `renderInlineSvgIcon(name: string): string` (returns clean 1em×1em `currentColor` inline `<svg viewBox="0 0 24 24">` for all 48 existing `icon:*` names + international icons `linkedin`, `globe`, `orcid`, `scholar`, `calendar`, `award`, `code`, `layers`, `spark`; falls back cleanly to a subtle geometric bullet dot SVG for unknown names without ever emitting broken tofu glyphs).
- Consumed by: `shared/mth/lib/core/parseText.ts` (`parseIcon`).

- [ ] **Step 1: Write failing tests in `shared/mth/icons.test.ts`**
  Assert every one of the 48 inventory `icon:*` names used across the 114 templates (`email`, `github`, `phone`, `business`, `alibaba`, `bytedance`, `user`, `location`, `school`, `project`, `trophy`, `linkedin`, `wechat`, `vuejs`, `tsinghua`, etc.) plus new global names (`globe`, `scholar`, `orcid`, `calendar`) renders a valid inline `<svg` with `viewBox="0 0 24 24"` and `stroke="currentColor"`, AND `markdownToHTML('icon:phone 138-0000')` emits `<span class="cv-ic iconfont icon-phone" aria-hidden="true"><svg` with zero XSS on malicious `icon:foo"onclick=1`.
- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run shared/mth/icons.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `shared/mth/icons.ts` and update `parseText.ts` + `common.css`**
  - Map all 48 legacy tokens & global tokens to clean, 100% original 1.75px stroke geometric SVGs (semantic category mapping for university/company names -> crisp graduation-cap / building / globe / code badges, zero trademarked third-party logos!).
  - Update `parseText.ts` `parseIcon` to emit `<span class="cv-ic iconfont icon-${name}" aria-hidden="true">${renderInlineSvgIcon(name)}</span>`.
  - Add `.cv-ic { display: inline-flex; align-items: center; vertical-align: -0.14em; margin-right: 4px; width: 1em; height: 1em; } .cv-ic svg { width: 100%; height: 100%; }` in `public/common.css`.
  - Remove `/fonts/iconfont.css` from `FONT_STYLESHEETS`, `web/index.html`, `_export.ts`, `fanwen.ts`, and delete `public/fonts/iconfont.*` + `public/iconfont.colors.css`.
- [ ] **Step 4: Run gate tests + `verify-render.mjs`**
  Run: `npm run gate`
  Expected: All tests PASS; `verify-render.mjs` `identical=114 improved=0 regression=0`.
- [ ] **Step 5: Commit**
  `git commit -m "feat(icons): replace legacy Ali iconfont with 100% original inline SVG resume icon engine"`

### Task 4: Modernize & De-Open-Source ALL 114 Existing CSS Skins, Seeds & Static Assets

**Files:**
- Create: `scripts/upgrade-114-templates.mjs`
- Modify: `public/css/style_*.css` (clean all 21 `!important` + convert all 27 `mm` units -> responsive `px`/CSS vars)
- Modify: `public/seeds/tpl/*.json` (scrub all 10 files containing `CodeCV` / `小C` / `acmenlei` / `掘金`)
- Modify: `public/images/avatar-placeholder.svg` (upgrade to crisp original editorial portrait vector)
- Modify: `public/images/school-badge-placeholder.svg` (upgrade to crisp original shield-crest vector)
- Delete: unreferenced legacy third-party files in `public/images/` (`1.png..52.webp`), `public/mianjing/logos/*`, `public/post_cover/*` (after verifying zero code/seed references!)
- Test: `web/src/features/resume/templateAssets.test.ts`

**Interfaces:**
- Produces: 114 clean, `!important`-free, `mm`-free, zero-third-party-asset upgraded templates ready for both A4 and US Letter rendering.

- [ ] **Step 1: Verify zero references to `public/images/[0-9]*`, `public/mianjing/logos/`, `public/post_cover/` across `web/`, `functions/`, `public/seeds/`**
  Run a Node audit script confirming no seed, DB query, or frontend route depends on those dead files (if any `public/seeds/ex/*.json` or `public/seeds/posts.json` references them, clean/update or keep only verified referenced paths).
- [ ] **Step 2: Write failing hygiene regression test in `web/src/features/resume/templateAssets.test.ts`**
  Assert across ALL `public/css/style_*.css` and `public/seeds/tpl/*.json`:
  - `0` occurrences of `!important` in `public/css/`
  - `0` occurrences of hardcoded `mm` units in `public/css/` (using `px`/`%`/`em`/CSS vars instead)
  - `0` occurrences of `CodeCV`, `acmenlei`, `小C` in `public/seeds/tpl/*.json`
  - `0` legacy `iconfont.woff2` / `iconfont.ttf` files in `public/fonts/`
- [ ] **Step 3: Write and execute `scripts/upgrade-114-templates.mjs` + upgrade SVG placeholders + delete dead third-party images**
  - Convert CSS `mm` values cleanly using exact 96dpi factor (`1mm = 3.7795px`, rounded to clean integer `px`; e.g., `210mm` -> `var(--paper-width, 794px)`, `297mm` -> `var(--paper-height, 1123px)`, `32mm` -> `120px`, `220mm` -> `105%`).
  - Remove `!important` while preserving visual precedence using `.markdown-transform-html` scoped selectors.
  - Scrub the 10 legacy seeds (`CodeCV` -> authentic project names, `小C` -> realistic Chinese candidate names, `acmenlei` -> `example-dev`, remove `掘金签约作者` / third-party links).
  - Replace `avatar-placeholder.svg` & `school-badge-placeholder.svg` with clean original Figma-grade SVG art; remove dead unreferenced legacy image folders.
- [ ] **Step 4: Run full gate + hygiene test**
  Run: `npm run gate`
  Expected: `templateAssets.test.ts` PASS, `verify-render.mjs` `regression=0`, all 28+ test files PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(templates): de-open-source and modernize all 114 skins (0 !important, 0 mm, 0 legacy assets)"`

---

## Phase 2: Tokenized Proprietary Template Engine + 36 New International Flagship Templates (= 150 Total!)

### Task 5: Build `flagship-engine.css` + 36 Original International/Academic/Editorial/Pro Templates + 36 WebP Covers

**Files:**
- Create: `public/css/flagship-engine.css`
- Create: `public/css/style_fg_01_ivy_classic.css` .. `style_fg_36_cn_onepage_exec.css` (thin 10-line token manifests importing `flagship-engine.css`!)
- Create: `public/seeds/tpl/fg_01_ivy_classic.json` .. `fg_36_cn_onepage_exec.json` (rich, authentic bilingual/EN/Academic/CN example resumes)
- Create: `scripts/generate-flagship-templates.mjs` (declarative generator for the 36 flagship manifests + seeds + deterministic SVG/WebP preview covers via headless renderer or high-fidelity static generator)
- Modify: `web/src/features/templates/catalog.json` (expand from 114 -> **150** entries with `tier: 'flagship' | 'classic'`, `lang: 'en' | 'zh' | 'bilingual'`, `ats: boolean`)
- Modify: `functions/_catalog.ts` (expand `TPL_IDS` to all **150** IDs)
- Create: `public/covers/cv-fg-*.webp` (36 crisp WebP covers so `ssr.test.ts` verifies 150/150 covers!)
- Test: `functions/ssr.test.ts`, `web/src/features/resume/renderContract.test.ts`

**Interfaces:**
- Produces: 150-template catalog (`36 flagship` + `114 upgraded classic`), `CatalogEntry` extended with optional `tier?: 'flagship' | 'classic'`, `lang?: 'zh' | 'en' | 'bilingual'`, `ats?: boolean`, `defaultPaper?: 'a4' | 'letter'`.
- Consumed by: `TemplateGallery.tsx`, `taxonomy.ts`, `functions/_catalog.ts`, `functions/api/_mcp.ts` (`template_list`).

- [ ] **Step 1: Design `public/css/flagship-engine.css`**
  Support 8 clean architectural layout archetypes via root/skin tokens (`--fg-accent`, `--fg-accent-soft`, `--fg-ink`, `--fg-muted`, `--fg-heading-font`, `--fg-body-font`, `--fg-header-align`, `--fg-h2-style`, `--fg-pad-x`, `--fg-pad-y`, `--fg-radius`):
  1. `ivy-serif` (Harvard / Wall Street / MBB single-column classic serif)
  2. `silicon-mono` (Jake's-grade technical ultra-crisp sans + tabular mono)
  3. `swiss-grid` (Architectural clean hairline horizontal rules + modern sans)
  4. `atelier-rail` (Refined left vertical color rail on H2 + clean whitespace)
  5. `editorial-mag` (Editorial serif display name + crisp sans body)
  6. `executive-banner` (Full-bleed subtle tinted/dark top executive header bar)
  7. `academic-cv` (LaTeX-inspired generous academic multi-page serif + publication spacing)
  8. `dual-clean` (Balanced modern header + clean structured multi-column meta)
  Zero `!important`, zero `mm`, native `var(--paper-width)` / `var(--paper-height)` for A4 & US Letter!
- [ ] **Step 2: Author all 36 Flagship Template specs & authentic sample personas in `scripts/generate-flagship-templates.mjs` and generate all 36 CSS + JSON seeds + catalog entries + `_catalog.ts`**
  Categories:
  - 10 US/EU/SG English ATS Flagship (`fg_01`..`fg_10`)
  - 6 Academic & Research Multi-Page CV (`fg_11`..`fg_16`)
  - 8 Swiss / Figma Modern Editorial (`fg_17`..`fg_24`)
  - 12 Next-Gen CN Pro & Bilingual (`fg_25`..`fg_36`)
- [ ] **Step 3: Render all 36 crisp WebP covers into `public/covers/`**
  Use local Chromium / Playwright or `services/renderer` / sharp-free Node render pipeline to capture authentic 2× crisp WebP thumbnails for every single `fg_01`..`fg_36` template!
- [ ] **Step 4: Run `npm run gate`**
  Expected: `ssr.test.ts` verifies **150/150** static WebP covers exist, `renderContract.test.ts` + `surgical.test.ts` validate all **150** templates, `verify-render.mjs` outputs `identical=150 improved=0 regression=0`!
- [ ] **Step 5: Commit**
  `git commit -m "feat(templates): launch Tokenized Flagship Engine and 36 original international templates (150 total)"`

### Task 6: Upgrade Template Gallery & Taxonomy for 150-Template Smart Discovery

**Files:**
- Modify: `web/src/features/resume/composer.ts` (`CatalogEntry` metadata types)
- Modify: `web/src/features/templates/taxonomy.ts`
- Modify: `web/src/features/templates/taxonomy.test.ts`
- Modify: `web/src/features/templates/TemplateGallery.tsx`

**Interfaces:**
- Produces: Tier toggle (`flagship` 36 vs `all` 150), Language filter (`zh` / `en` / `bilingual`), `ATS 100%` badge, Flagship-first ordering so top-shelf original templates shine immediately while preserving full 150-template breadth.

- [ ] **Step 1: Add failing tests in `web/src/features/templates/taxonomy.test.ts`**
  Assert `ALL_ENTRIES` has 150 items, flagship templates sort first by default, language filter `'en'` returns >= 14 templates (10+ new English flagship + 4 upgraded), and `ats: true` filter works cleanly.
- [ ] **Step 2: Update `composer.ts`, `taxonomy.ts`, and `TemplateGallery.tsx`**
  - Add clean segmented view (`旗舰原创 36` / `全部模板 150`) + `语言` filter row (`全部` / `中文` / `English` / `中英双语`) + `ATS 100%` & `原创旗舰` micro-badges on cards.
  - Ensure `defaultPaper` from a Flagship US template (e.g., `fg_01_ivy_classic`) automatically initializes Letter or A4 cleanly when picked!
- [ ] **Step 3: Run tests & build check**
  Run: `npx vitest run web/src/features/templates/taxonomy.test.ts`
  Expected: PASS.
- [ ] **Step 4: Commit**
  `git commit -m "feat(gallery): add Flagship/All tiering, language & ATS filters for 150-template catalog"`

---

## Phase 3: Global Competitiveness Features (A4/Letter, i18n, Zero-Login Import, Live ATS/JD Radar, `.docx`)

### Task 7: End-to-End Dual Paper Size (`A4` & `US Letter`) + US/EU ATS Compliance Mode

**Files:**
- Modify: `web/src/features/resume/renderContract.ts`
- Modify: `web/src/features/resume/paperOpts.ts`
- Modify: `web/src/features/resume/PreviewPane.tsx`
- Modify: `web/src/features/resume/InspectorPanel.tsx`
- Modify: `functions/api/_export.ts`
- Modify: `functions/api/_mcp.ts` (`resume_style_set` + `resume_inspect` + `resume_export`)
- Modify: `services/renderer/src/index.ts`
- Modify: `web/src/features/resume/paperOpts.test.ts`
- Modify: `web/src/features/resume/renderContract.test.ts`

**Interfaces:**
- Produces:
  - `export type PaperSize = 'a4' | 'letter'`
  - `export const PAPER_DIMENSIONS: Record<PaperSize, { widthPx: number; heightPx: number; cssPage: string; pdfFormat: 'A4' | 'Letter'; label: string }>` (`a4`: `794×1123px` / `A4`; `letter`: `816×1056px` / `Letter`)
  - `PaperOptions.paperSize?: PaperSize`
  - `PaperOptions.atsBlind?: boolean` (non-destructively hides avatar photo & personal-info badges like age/gender/marital hints during render & export!)

- [ ] **Step 1: Write failing tests in `paperOpts.test.ts` and `renderContract.test.ts`**
  Assert `sanitizeClientPaperOpts({ paperSize: 'letter', atsBlind: true })` preserves both fields, invalid `paperSize` is stripped, `createResumePaper` sets `--paper-width: 816px; --paper-height: 1056px; data-paper="letter"` for US Letter, and `atsBlind: true` removes inline/floating avatar without mutating Markdown source.
- [ ] **Step 2: Implement dual paper dimensions & `atsBlind` across `renderContract.ts`, `paperOpts.ts`, `PreviewPane.tsx`, `InspectorPanel.tsx`**
  - Update `PreviewPane.tsx` board width/height, page-break indicator interval, and header label (`A4 · 210 × 297 mm` vs `US Letter · 8.5 × 11 in`).
  - Add clean `纸张规格` (`A4` / `US Letter`) segmented selector + `欧美 ATS 无照片合规模式` Switch inside `InspectorPanel.tsx`.
- [ ] **Step 3: Propagate `paperSize` through `_export.ts`, `_mcp.ts`, and `services/renderer/src/index.ts`**
  - `_export.ts` emits `@page { size: Letter; ... }` vs `A4` and passes `paperSize` in payload to `RENDERER`.
  - `services/renderer/src/index.ts` selects `{ width: 816, height: 1056, format: 'Letter' }` when `body.paperSize === 'letter'`.
  - `_mcp.ts` `resume_style_set` accepts `paperSize?: 'a4' | 'letter'` and `atsBlind?: boolean`.
- [ ] **Step 4: Run tests**
  Run: `npx vitest run web/src/features/resume/paperOpts.test.ts web/src/features/resume/renderContract.test.ts functions/api/mcp_v3.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(paper): support native A4 & US Letter paper geometry and non-destructive ATS blind mode"`

### Task 8: Full EN/ZH Internationalization (i18n) System

**Files:**
- Create: `web/src/core/i18n.tsx` (lightweight zero-dependency typed dictionary + `I18nProvider` + `useI18n()` hook + `locale: 'zh' | 'en'` persisted in `localStorage` with automatic browser locale detection)
- Modify: `web/src/main.tsx` (wrap `<App />` in `<I18nProvider>`)
- Modify: `web/src/App.tsx` (add compact `中 / EN` toggle button in Topbar + translate nav labels, mobile 4-tab bar, and topbar actions)
- Modify: `web/src/features/landing/Landing.tsx` (full English + Chinese copy for global landing!)
- Modify: `web/src/features/templates/TemplateGallery.tsx` (bilingual headings, filter labels, CTAs)
- Modify: `web/src/features/resume/EditorToolbar.tsx` & `InspectorPanel.tsx` (bilingual studio labels)
- Modify: `web/src/features/resume/ResumeList.tsx` (bilingual file browser labels)
- Test: `web/src/core/i18n.test.ts`

**Interfaces:**
- Produces: `Locale = 'zh' | 'en'`, `I18nProvider`, `useI18n(): { locale: Locale; setLocale: (l: Locale) => void; toggleLocale: () => void; t: (key: I18nKey, vars?: Record<string, string | number>) => string }`.

- [ ] **Step 1: Write failing tests in `web/src/core/i18n.test.ts`**
  Assert every key in `zh` dictionary has a non-empty counterpart in `en` dictionary (100% parity), interpolation `t('tpl.count', { shown: 36, total: 150 })` works in both locales, and `detectInitialLocale` respects saved storage over `navigator.language`.
- [ ] **Step 2: Implement `web/src/core/i18n.tsx` and wire across `App.tsx`, `Landing.tsx`, `TemplateGallery.tsx`, `EditorToolbar.tsx`, `InspectorPanel.tsx`, `ResumeList.tsx`**
  Keep Chinese default for `zh*` browsers and English automatic for `en*` browsers, with 1-click instant `中 / EN` switch in the topbar (also syncing `<html lang="en">` / `<html lang="zh-CN">`).
- [ ] **Step 3: Run tests & typecheck**
  Run: `npm run typecheck; npx vitest run web/src/core/i18n.test.ts`
  Expected: PASS.
- [ ] **Step 4: Commit**
  `git commit -m "feat(i18n): add full EN/ZH localization provider and bilingual studio interface"`

### Task 9: Zero-Login 5-Second Old Resume Import (PDF / DOCX / MD / TXT -> Instant Studio Draft)

**Files:**
- Create: `shared/resumeParse.ts` (clean deterministic heuristic converter: raw extracted PDF/DOCX/LinkedIn text -> clean structured cvkit Markdown with `# Name`, contact line, `## Education` / `## Experience` / `## Projects` / `## Skills` headings, `::: start 70 left ... ::: 30 right` date rows, and bullet lists — zero LLM credits required!)
- Modify: `functions/api/_routes/public.ts` (add public IP-rate-limited `POST /api/import-draft` accepting `{ filename, data }` base64 <= 6MB, reusing `unpdf` + `mammoth` + `structureRawResumeText()`)
- Modify: `web/src/core/api/client.ts` (add `importDraft(file: File)` client helper; `.md`/`.txt` parsed 100% locally with zero network round-trip!)
- Create: `web/src/components/QuickImportButton.tsx` (reusable drag-and-drop / file picker button that imports any PDF/DOCX/MD/TXT, creates a local/cloud resume draft immediately, and navigates straight into `/editor?r=<id>`!)
- Modify: `web/src/features/landing/Landing.tsx` & `web/src/features/templates/TemplateGallery.tsx` (mount `QuickImportButton` cleanly as a first-class entry action)
- Test: `shared/resumeParse.test.ts`

**Interfaces:**
- Produces: `structureRawResumeText(raw: string, filename?: string): { title: string; md: string; detectedLang: 'zh' | 'en'; suggestedTemplateId: string }`.

- [ ] **Step 1: Write failing tests in `shared/resumeParse.test.ts`**
  Test both an English resume raw text (with `Experience`, `Education`, `Skills`, date ranges `Jan 2022 - Present`) and a Chinese resume raw text (`教育背景`, `实习经历`, `专业技能`, `2021.09 - 2025.06`) -> verify clean Markdown headings, bullets, `suggestedTemplateId` (`fg_02_silicon_mono` for EN, `fg_25_cn_campus_pro` for ZH), and graceful handling of empty/garbage input.
- [ ] **Step 2: Implement `shared/resumeParse.ts`, `POST /api/import-draft`, `api.importDraft`, and `QuickImportButton.tsx`**
  - Public endpoint enforces `rateLimit(c, 'import_draft', 15, 300)` + 6MB payload limit + clean `422` on corrupt/encrypted PDF without leaking internals.
  - `.md` and `.txt` files skip network completely and convert instantaneously in-browser.
- [ ] **Step 3: Wire `QuickImportButton` into `Landing.tsx` Hero and `TemplateGallery.tsx` header**
- [ ] **Step 4: Run tests**
  Run: `npx vitest run shared/resumeParse.test.ts functions/api/api.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(import): add zero-login 5-second PDF/DOCX/MD resume import into instant studio draft"`

### Task 10: Built-In Live ATS Plain-Text Inspector & JD Keyword Match Radar

**Files:**
- Create: `web/src/features/resume/atsAnalyzer.ts`
- Create: `web/src/features/resume/AtsCheckPanel.tsx`
- Modify: `web/src/features/resume/InspectorPanel.tsx` (add compact 2-tab switch at top of Inspector: `排版属性` | `ATS 体检`)
- Test: `web/src/features/resume/atsAnalyzer.test.ts`

**Interfaces:**
- Produces: `analyzeResumeAts(md: string, opts: { jd?: string; pageCount?: number; targetPages?: number | null; paperSize?: PaperSize; hasPhoto?: boolean; atsBlind?: boolean }): AtsReport` (`score: 0..100`, `plainText: string`, `checks: AtsCheckItem[]`, `jdMatch?: { percent: number; matched: string[]; missing: string[] }`, `metricsCount: number`, `wordCount: number`).

- [ ] **Step 1: Write failing tests in `web/src/features/resume/atsAnalyzer.test.ts`**
  Assert:
  - Linear `plainText` strips `:::` / Markdown formatting cleanly in exact reading order.
  - Detects quantified metrics (`+40%`, `10w QPS`, `$2M`, `3x`), contact info (email/phone), standard section headings, and flags missing metrics or photo on US Letter without `atsBlind`.
  - Bilingual EN/ZH JD keyword matcher extracts meaningful technical & domain keywords (ignoring EN/ZH stop words), calculates accurate hit %, and lists `matched` & `missing` chips.
- [ ] **Step 2: Implement `atsAnalyzer.ts` and `AtsCheckPanel.tsx` (zero-shadow Studio UI3)**
  Include: Score gauge badge (`0-100`), collapsible "ATS Plain-Text View" preview box, actionable checklist (click-to-fix hint), and "Paste Job Description (JD)" textarea showing real-time keyword match % + green matched / amber missing keyword chips (0 AI credits consumed!).
- [ ] **Step 3: Mount `排版` / `ATS 体检` compact Tabs inside `InspectorPanel.tsx`**
- [ ] **Step 4: Run tests**
  Run: `npx vitest run web/src/features/resume/atsAnalyzer.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(ats): add real-time local ATS plain-text inspector and JD keyword match radar"`

### Task 11: Native Editable `.docx` Export (Zero-Dependency Pure OOXML Generator)

**Files:**
- Create: `web/src/features/resume/docxExport.ts`
- Modify: `web/src/features/resume/useResumeExport.ts` (add `exportDocx()`)
- Modify: `web/src/features/resume/EditorToolbar.tsx` & `InspectorPanel.tsx` (add `导出 Word (.docx)` option alongside PDF / PNG / Markdown!)
- Test: `web/src/features/resume/docxExport.test.ts`

**Interfaces:**
- Produces: `buildResumeDocxBytes(md: string, opts?: { title?: string; color?: string; fontSize?: number; paperSize?: PaperSize }): Uint8Array` (valid PKZIP-stored OOXML `.docx` containing `[Content_Types].xml`, `_rels/.rels`, `word/_rels/document.xml.rels`, `word/styles.xml`, `word/document.xml` with proper CRC32, UTF-8 Chinese/English text, `w:pgSz` matching A4 `11906×16838 twips` or US Letter `12240×15840 twips`, styled H1/H2/H3 with accent border, bold/italic/inline-code runs, bullet lists, and borderless multi-column Word tables for `::: start ... ::: end`!).

- [ ] **Step 1: Write failing tests in `web/src/features/resume/docxExport.test.ts`**
  Assert:
  - Output starts with ZIP magic bytes `PK\x03\x04`.
  - Round-tripping the generated `Uint8Array` directly through **`mammoth.extractRawText`** (already installed!) succeeds with ZERO errors and recovers all Chinese + English headings, bold items, multi-column company/role/date cells, and XML-escaped characters (`A & B < C`)!
  - Generated XML contains `w:w="12240"` for `paperSize: 'letter'` and `w:w="11906"` for `paperSize: 'a4'`.
- [ ] **Step 2: Implement `web/src/features/resume/docxExport.ts` and wire `exportDocx` in `useResumeExport.ts` + UI export buttons**
- [ ] **Step 3: Run tests**
  Run: `npx vitest run web/src/features/resume/docxExport.test.ts web/src/features/resume/useResumeExport.test.ts`
  Expected: PASS (mammoth parses our `.docx` cleanly!).
- [ ] **Step 4: Commit**
  `git commit -m "feat(export): add native editable OOXML .docx export with A4/Letter geometry and multi-column Word tables"`

---

## Phase 4: Full Verification, Production Deploy & Live Multi-Device Acceptance

### Task 12: Full Quality Gate, Deploy (`cvkit-render` + `cvkit` Pages) & Live Browser Acceptance

**Files:**
- Verify all modified files across `shared/`, `web/`, `functions/`, `services/renderer/`, `public/`.

- [ ] **Step 1: Run full quality gate & production build**
  Run: `npm run gate; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build`
  Expected: Biome 0 errors, `tsc --noEmit` 0 errors, ALL Vitest suites PASS, `verify-render.mjs` `identical=150 improved=0 regression=0`, `vite build` clean.
- [ ] **Step 2: Deploy `services/renderer` (US Letter support) and `cvkit` Cloudflare Pages**
  Run Wrangler deploy for `services/renderer` and `cvkit` Pages (`CLOUDFLARE_ACCOUNT_ID = 583090ace6fb9a02db3f2625487ed865`).
- [ ] **Step 3: Live multi-device browser acceptance on `https://codecv.zalize.com`**
  Verify live via fresh browser subagent (`Model: "flash"`):
  - Concept A SVG logo & unified `#0072E5` across SPA + SSR (`/`, `/templates`, `/gallery`, `/jianli`)
  - 150 templates visible (`旗舰原创 36` / `全部模板 150`) with language/ATS filters & crisp covers
  - EN/ZH `中 / EN` instant language toggle across Landing, Templates, and Editor
  - US Letter vs A4 switch + `ATS 体检` tab (live plain-text + JD keyword match radar) + `.docx` & PDF export
  - Zero-login quick import button & clean `390×844` mobile layout (0 horizontal overflow, 0 console errors).
- [ ] **Step 4: Present executive completion report with screenshots and verified deliverables**
