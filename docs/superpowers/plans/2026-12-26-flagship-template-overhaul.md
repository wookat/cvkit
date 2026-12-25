# cvkit 全量旗舰原创简历模板体系与社区升级实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild cvkit's entire template system into a unified, zero-legacy-baggage library of **200 100% Flagship Original templates** spanning 22 declarative CSS archetypes, 12 original AI studio portraits + redesigned placeholder SVGs, 6 pure languages (`zh`/`en`/`ja`/`ko`/`de`/`fr`, zero `bilingual`), real paginated full-page layout enforcement (Chrome CDP + `Page.printToPDF`), true 2× WebP covers, D1 popularity telemetry, and an orthogonal 4-axis / 4-sort Template Community.

**Architecture:** A single-source-of-truth declarative pipeline (`scripts/skin-engine.mjs` + `scripts/template-manifest.mjs` + `scripts/template-factory.mjs`) generates all 200 CSS skins, `catalog.json`, `functions/_catalog.ts`, and Chrome-rendered 2× WebP covers behind an automated paginated fill-rate and content-uniqueness hard gate. Commander orchestrates strongest-model (`inherit`) subagents in waves (web research → anonymized generation → CDP calibration → independent 4-gate audit), while frontend/backend switch cleanly to the pure `fg_*` namespace, self-hosted JP/KR/Inter fonts, D1 `template_stats`/`template_daily_stats`, and zero-overlap 4-axis + 4-sort gallery UX.

**Tech Stack:** TypeScript, React 19, Tailwind CSS v4, Hono on Cloudflare Pages Functions, Cloudflare D1 (Drizzle ORM), Vitest, Biome, Node.js ESM, headless Chrome DevTools Protocol (CDP), `ffmpeg`, `image-generator` (Nano Banana).

**Spec:** [docs/superpowers/specs/2026-12-26-flagship-template-overhaul-design.md](file:///d:/yotal/Documents/Projects/international-products/cvkit/docs/superpowers/specs/2026-12-26-flagship-template-overhaul-design.md)

## Global Constraints

- **Zero legacy baggage / clean cut:** Delete all 114 old non-`fg_*` CSS, seed JSON, and cover files plus unused `codecv-iconfont.*`; no `classic` tier, no `bilingual` language anywhere in code/schemas/UI, no `LEGACY_ID_MAP` or `/t/*` 301 shims.
- **Default template ID:** `DEFAULT_TEMPLATE_ID = 'fg_26_cn_tech_senior'` across all schemas, routes, MCP/Agent tools, and defensive unknown-ID fallbacks.
- **CSS skin invariants:** Zero `!important`, zero `mm` units, all accent styling derived from `--markdown-primary-bg-color` / `color-mix`, `break-after: avoid` on headings, compatible with A4 (`794×1123`) & US Letter (`816×1056`).
- **Full-page paginated hard gate:** `pagedCount === pdfPageCount === spec.pages`; single-page fill `0.88–0.97`; multi-page intermediate pages `>= 0.88` and final page `0.85–0.97`; `orphanHeadingCount === 0`; `brokenImageCount === 0`.
- **Content authenticity & hygiene:** 200 unique fictional personas; zero legacy brand/placeholder tokens (`codecv`, `acmenlei`, `小C`, `xxxx`, `XX大学`); pure single-language content per template; cross-template n-gram similarity `< 0.25`; zero AI slop clichés.
- **Cover image invariant:** All 200 `public/covers/*.webp` files must have real `RIFF....WEBP` magic bytes rendered via 2× Chrome CDP from the exact current seed + CSS.
- **Pure multi-language roster:** `zh`, `en`, `ja`, `ko`, `de`, `fr` driven by one shared `TEMPLATE_LANGUAGES` registry, with self-hosted OFL fonts (`Noto Sans SC/Serif SC`, `Noto Sans JP`, `Noto Sans KR`, `Inter`, `Nunito`) staged in both `public/fonts/` and `services/renderer/.assets/fonts/`.

## Review Focus

1. **Stale dev-browser `localStorage` guest draft or Live Director undo snapshot referencing a deleted old template ID (e.g. `"22"`, `"10front_end"`):** Must defensively normalize to `DEFAULT_TEMPLATE_ID` without crashing `EditorPage`, aborting `syncAllLocalToCloud`, or writing an invalid ID back in `_live.ts` revert. *(Pinned in Tasks 8 & 9)*
2. **Empty/cold-start `template_stats` or D1 read failure when sorting by `使用最多` / `最热门` / `猜你喜欢`:** Must return HTTP 200 `{}` (or gracefully fallback in UI) and order deterministically by `recommendWeight` with zero empty states or uncaught rejections. *(Pinned in Tasks 8 & 9)*
3. **Multi-page (2–3 page) templates spilling 1–3 lines onto an extra page in `PreviewPane` `paged` mode or Cloud PDF export:** Both `audit-layout` (paginated DOM + CDP `Page.printToPDF`) and unified `@page` margin tests pin identical page counts across preview, browser print, and cloud PDF. *(Pinned in Tasks 3 & 4)*
4. **Toggling `atsBlind: true`, switching theme color, or customizing avatar styling on templates using `/images/avatars/*.webp`:** `isAvatarImageRef` and `LOCAL_IMAGE_PATH_RE` must recognize `/images/avatars/*.webp` as standard avatars so hiding, replacing, and PDF rendering all work identically to `/images/avatar-placeholder.svg`. *(Pinned in Task 1)*
5. **Non-Latin (`ja`/`ko`) and European diacritic (`de`/`fr`) templates rendering tofu glyphs or failing CVMD round-trip normalization:** Pinned via self-hosted font slice presence assertions, `verify-render.mjs`, `resumeBlocks` round-trip, and script-purity checks. *(Pinned in Tasks 2, 4 & 10)*

## File Structure Overview

- **Shared metadata & contracts:** `shared/templateCatalogMeta.ts` (new), `shared/types.ts`, `shared/schemas.ts`, `shared/brand.ts`
- **Visual assets & fonts:** `public/images/avatars/*.webp` (12 new), `public/images/avatar-placeholder.svg`, `public/images/school-badge-placeholder.svg`, `public/fonts/slices/*`, `public/fonts/resume-fonts.css`, `public/common.css`
- **Render & avatar boundaries:** `web/src/features/resume/imageMarkdown.ts`, `web/src/features/resume/paperOpts.ts`, `functions/_paper.ts`, `functions/api/_export.ts`, `web/src/features/resume/useResumeExport.ts`, `web/src/features/resume/composer.ts`
- **Template factory & pipeline scripts:** `scripts/skin-engine.mjs` (new), `scripts/template-manifest.mjs` (new), `scripts/template-factory.mjs` (new), `docs/superpowers/references/2026-12-26-resume-benchmarks.md` (new)
- **Generated template artifacts (200 sets):** `public/css/style_fg_*.css`, `public/seeds/tpl/fg_*.json`, `public/covers/cv-fg-*.webp`, `web/src/features/templates/catalog.json`, `functions/_catalog.ts`, `services/renderer/.assets/`
- **Backend D1 & API routes:** `migrations/0028_flagship_unification.sql` (new), `functions/schema.ts`, `functions/api/_routes/templates.ts`, `functions/api/_routes/resumes.ts`, `functions/api/_routes/workspace.ts`, `functions/api/_mcp.ts`, `functions/api/_agent.ts`, `functions/api/_live.ts`, `functions/gallery.ts`, `functions/r/[id].ts`, `functions/t/[id].ts`, `functions/_seo/data.ts`
- **Frontend Template Community & workspace:** `web/src/features/templates/taxonomy.ts`, `web/src/features/templates/affinity.ts` (new), `web/src/features/templates/TemplateGallery.tsx`, `web/src/features/resume/TemplateSubmitDialog.tsx`, `web/src/core/api/client.ts`, `web/src/core/i18n.tsx`, `web/src/core/localStore.ts`, `web/src/core/sync.ts`
- **Docs, skills & tests:** `web/src/features/docs/*`, `web/src/features/account/*`, `web/src/features/resume/AiAgentPanel.tsx`, `.agents/skills/cvkit/SKILL.md`, `public/skills/cvkit/SKILL.md`, `web/src/features/resume/templateAssets.test.ts`, `web/src/features/templates/taxonomy.test.ts`, `shared/*.test.ts`, `functions/**/*.test.ts`, `web/src/core/*.test.ts`

---

### Task 1: Shared Flagship Metadata Contract & Avatar Path Recognition

**Files:**
- Create: `shared/templateCatalogMeta.ts`
- Create: `shared/templateCatalogMeta.test.ts`
- Modify: `shared/types.ts` (update `CommunityTemplateItem.lang` & add `TemplateStatEntry`)
- Modify: `shared/schemas.ts` (replace `'22'` defaults & `'bilingual'` enum with pure languages)
- Modify: `web/src/features/resume/imageMarkdown.ts:18-29`
- Modify: `web/src/features/resume/paperOpts.ts:20-23`
- Modify: `functions/_paper.ts:6-16`
- Modify: `public/common.css:65-72`

**Interfaces:**
- Produces:
  - `shared/templateCatalogMeta.ts`:
    - `DEFAULT_TEMPLATE_ID = 'fg_26_cn_tech_senior'`
    - `TEMPLATE_LANGUAGES: readonly { code: TemplateLang; label: string; labelEn: string }[]` (`zh`, `en`, `ja`, `ko`, `de`, `fr`)
    - `TemplateLang`, `TemplateRegion`, `ScenarioAxisId`, `IndustryAxisId`, `StyleAxisId`, `CatalogEntry`
    - `isTemplateLang(raw: unknown): raw is TemplateLang`
    - `normalizeTemplateLang(raw: unknown): TemplateLang`
  - `shared/types.ts`: `TemplateStatEntry = { uses: number; favs: number; hot: number }`
  - `web/src/features/resume/imageMarkdown.ts`: `isAvatarImageRef(alt, src)` matches `/images/avatars/<slug>.webp`
  - `functions/_paper.ts`: `sanitizePhotoDataUrl` accepts `/images/avatars/<slug>.webp`

- [ ] **Step 1: Write failing tests for shared catalog meta, pure-language validation, and `/images/avatars/*` avatar handling**

Create `shared/templateCatalogMeta.test.ts` asserting:
- `DEFAULT_TEMPLATE_ID === 'fg_26_cn_tech_senior'`
- `TEMPLATE_LANGUAGES.map(x => x.code)` equals `['zh', 'en', 'ja', 'ko', 'de', 'fr']`
- `isTemplateLang('bilingual') === false`, `isTemplateLang('ja') === true`, `normalizeTemplateLang('bilingual') === 'zh'`
- `TemplateSubmissionCreateSchema.safeParse({ name: 'test', sampleMd: 'x'.repeat(30), lang: 'bilingual' }).success === false`
- `TemplateSubmissionCreateSchema.safeParse({ name: 'test', sampleMd: 'x'.repeat(30), lang: 'ja' }).success === true`
- `isAvatarImageRef('', '/images/avatars/tech-m.webp') === true` and `isAvatarImageRef('个人头像', '/images/avatars/campus-f.webp') === true`
- `sanitizePhotoDataUrl('/images/avatars/corporate-f.webp') === '/images/avatars/corporate-f.webp'` and rejects path traversal `'/images/avatars/../secret.webp'`
- `createResumePaper('![个人头像](/images/avatars/tech-m.webp)\n\n## Experience', {}, { atsBlind: true }, '', doc)` strips the `/images/avatars/tech-m.webp` `<img>` element cleanly.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run shared/templateCatalogMeta.test.ts`
Expected: FAIL (`Cannot find module './templateCatalogMeta'`).

- [ ] **Step 3: Implement `shared/templateCatalogMeta.ts` and update types, schemas, avatar allowlists, and `public/common.css`**

- Create `shared/templateCatalogMeta.ts` with exact types, `DEFAULT_TEMPLATE_ID`, `TEMPLATE_LANGUAGES`, `TEMPLATE_REGIONS`, `SCENARIO_AXIS_IDS`, `INDUSTRY_AXIS_IDS`, `STYLE_AXIS_IDS`, `isTemplateLang`, `normalizeTemplateLang`, and `CatalogEntry`.
- Update `shared/types.ts`: change `CommunityTemplateItem.lang` to `TemplateLang`, add optional `region?: TemplateRegion`, `scenarioGroup?: string`, `style?: string`, and export `TemplateStatEntry`.
- Update `shared/schemas.ts`: import `DEFAULT_TEMPLATE_ID` & `TEMPLATE_LANG_CODES`; replace `.default('22')` with `.default(DEFAULT_TEMPLATE_ID)`; replace `z.enum(['zh', 'en', 'bilingual'])` with `z.enum(['zh', 'en', 'ja', 'ko', 'de', 'fr'])`.
- Update `isAvatarImageRef` in `web/src/features/resume/imageMarkdown.ts` to match `/^\/images\/avatars\/[a-z0-9_-]+\.(?:webp|png|jpe?g|svg)$/i`.
- Update `LOCAL_IMAGE_PATH_RE` in `functions/_paper.ts` and `SAFE_IMAGE_KEY_RE` in `web/src/features/resume/paperOpts.ts` to allow single safe `/images/avatars/<file>` subdirectory (no `..`).
- Update `public/common.css` so `.markdown-transform-html img[alt*="个人头像"], .markdown-transform-html img[data-cv-avatar="1"]` includes `object-fit: cover; object-position: center 20%;`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run shared/templateCatalogMeta.test.ts web/src/features/resume/renderContract.test.ts web/src/features/resume/paperOpts.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/specs/2026-12-26-flagship-template-overhaul-design.md docs/superpowers/plans/2026-12-26-flagship-template-overhaul.md shared/templateCatalogMeta.ts shared/templateCatalogMeta.test.ts shared/types.ts shared/schemas.ts web/src/features/resume/imageMarkdown.ts web/src/features/resume/paperOpts.ts functions/_paper.ts public/common.css
git commit -m "feat(templates): establish unified flagship metadata contract, 6 pure languages and avatar allowlist"
```

---

### Task 2: Original Visual Assets — 12 AI Studio ID Portraits, Redesigned Placeholder SVGs & Self-Hosted Multi-Language Fonts

**Files:**
- Create: `public/images/avatars/campus-f.webp`, `campus-m.webp`, `tech-m.webp`, `tech-f.webp`, `corporate-m.webp`, `corporate-f.webp`, `executive-m.webp`, `executive-f.webp`, `medical-f.webp`, `edu-f.webp`, `creative-f.webp`, `craft-m.webp`
- Modify: `public/images/avatar-placeholder.svg`
- Modify: `public/images/school-badge-placeholder.svg`
- Modify: `public/fonts/resume-fonts.css` + add `public/fonts/slices/*` for `Noto Sans JP` (400/700), `Noto Sans KR` (400/700), `Inter` (latin + latin-ext 400/600/700)
- Delete: `public/fonts/codecv-iconfont.ttf`, `public/fonts/codecv-iconfont.woff2`, `public/fonts/face-iconfont*.css` (after verifying zero runtime references)
- Create: `scripts/fetch-multilang-fonts.mjs` (reproducible OFL font slice downloader)
- Test: `web/src/features/resume/visualAssets.test.ts`

**Interfaces:**
- Produces:
  - 12 crisp `360×450` WebP studio portraits under `public/images/avatars/*.webp` (verified `RIFF....WEBP` magic bytes, `< 45KB` each)
  - Refined vector `public/images/avatar-placeholder.svg` & `public/images/school-badge-placeholder.svg`
  - Self-hosted `@font-face` entries for `'Noto Sans JP'`, `'Noto Sans KR'`, `'Inter'` in `public/fonts/resume-fonts.css` with all referenced `/fonts/slices/*.woff2` present on disk

- [ ] **Step 1: Write failing asset integrity test `web/src/features/resume/visualAssets.test.ts`**

Assert:
- All 12 expected `/public/images/avatars/*.webp` files exist, start with `RIFF....WEBP` magic bytes, and are `<= 50_000` bytes each.
- `public/images/avatar-placeholder.svg` and `public/images/school-badge-placeholder.svg` exist and contain valid `<svg` markup.
- `public/fonts/resume-fonts.css` defines `@font-face` rules for `Noto Sans JP`, `Noto Sans KR`, and `Inter`, and every `/fonts/slices/...` URL referenced in `resume-fonts.css` exists on disk.
- No `codecv-iconfont.*` files exist in `public/fonts/`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run web/src/features/resume/visualAssets.test.ts`
Expected: FAIL (missing avatars, JP/KR/Inter fonts, legacy iconfont present).

- [ ] **Step 3: Generate 12 original virtual studio portraits via `image-generator` subagent(s) and convert to `360×450` WebP**

- Invoke `image-generator` for each of the 12 personas with consistent studio ID portrait framing (3:4 portrait, head & shoulders centered with headroom, natural approachable expression, crisp lighting, clean solid light-blue / neutral light-gray / pure white studio backdrop, zero watermarks or text).
- Inspect generated images with `read_file` to verify photographic naturalness & clean framing; regenerate any unnatural result.
- Run `ffmpeg` crop+scale to `360×450` WebP (`-c:v libwebp -quality 86`) into `public/images/avatars/<name>.webp`.

- [ ] **Step 4: Redesign `avatar-placeholder.svg` and `school-badge-placeholder.svg`**

- Craft a refined, crisp editorial vector portrait placeholder in `public/images/avatar-placeholder.svg` (subtle card frame, soft gradient backdrop, well-proportioned shoulders/head silhouette, subtle collar detail) and a crisp academic crest in `public/images/school-badge-placeholder.svg`.

- [ ] **Step 5: Install self-hosted OFL `Noto Sans JP`, `Noto Sans KR`, and `Inter` font slices and remove dead `codecv-iconfont` files**

- Write and run `scripts/fetch-multilang-fonts.mjs` fetching official Google Fonts CSS2 (`User-Agent: Mozilla/5.0 ... Chrome/131`) for `Noto Sans JP:wght@400;700`, `Noto Sans KR:wght@400;700`, and `Inter:wght@400;600;700` (latin & latin-ext), downloading every `.woff2` slice into `public/fonts/slices/` with deterministic hashed filenames, and appending local `@font-face` blocks to `public/fonts/resume-fonts.css`.
- Verify zero references to `codecv-iconfont` across `web/`, `functions/`, `shared/`, `public/`, then delete `public/fonts/codecv-iconfont.ttf`, `public/fonts/codecv-iconfont.woff2`, and `public/fonts/face-iconfont*.css`.
- Run `node services/renderer/scripts/stage-assets.mjs` to sync staged renderer assets.

- [ ] **Step 6: Run test to verify pass**

Run: `npx vitest run web/src/features/resume/visualAssets.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add public/images/ public/fonts/ scripts/fetch-multilang-fonts.mjs web/src/features/resume/visualAssets.test.ts
git commit -m "feat(assets): add 12 original studio portraits, redesigned placeholder SVGs and JP/KR/Inter font slices"
```

---

### Task 3: 22-Archetype Declarative Flagship Skin Engine & Unified Print/PDF Margin Contract

**Files:**
- Create: `scripts/skin-engine.mjs`
- Create: `scripts/skin-engine.test.ts`
- Modify: `functions/api/_export.ts:38-58` (unify `@page` continuation margin & break rules)
- Modify: `web/src/features/resume/useResumeExport.ts:30-48` (unify `@page` continuation margin & break rules)
- Test: `functions/api/_export.test.ts`, `web/src/features/resume/useResumeExport.test.ts`

**Interfaces:**
- Produces (`scripts/skin-engine.mjs`):
  - `ARCHETYPE_IDS: readonly string[]` (22 distinct archetypes mapped to 7 community styles)
  - `ARCHETYPE_STYLE_MAP: Readonly<Record<string, StyleAxisId>>`
  - `renderSkinCss(spec: { id: string; archetype: string; accent: string; ink: string; muted: string; bodyFont: string; headingFont: string; density?: 'compact' | 'standard' | 'airy'; lang?: TemplateLang }): string`
- Contract update (`_export.ts` & `useResumeExport.ts`):
  - Both emit identical print pagination rules: `@page{size:${dim.cssPage};margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}` (or matched padding-reset rule so page 1 top padding comes from `.markdown-transform-html` and continuation pages get exact safe top/bottom breathing room matching `PreviewPane` `paged` mode, plus identical `break-after: avoid` on `h2, h3, .flex-layout` and `break-inside: avoid` on `li, tr`).

- [ ] **Step 1: Write failing tests for all 22 CSS archetypes and print-margin parity**

Create `scripts/skin-engine.test.ts` asserting:
- `ARCHETYPE_IDS` has length `22`, every archetype maps to a valid `StyleAxisId`, and all 7 `StyleAxisId` values are represented by at least 2 archetypes.
- Calling `renderSkinCss` for every archetype produces non-empty CSS with:
  - zero `!important`
  - zero `\d+mm\b`
  - uses `var(--paper-width, 794px)` and `var(--markdown-primary-bg-color`
  - includes `break-after: avoid`
  - distinct CSS output across all 22 archetypes (22 unique outputs).
- Update `functions/api/_export.test.ts` and `web/src/features/resume/useResumeExport.test.ts` to assert both `buildRenderHtml` and `buildPrintHtml` emit matching `@page` margins and `break-after: avoid` rules.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run scripts/skin-engine.test.ts functions/api/_export.test.ts web/src/features/resume/useResumeExport.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `scripts/skin-engine.mjs` with all 22 distinct visual archetypes and unify `_export.ts` / `useResumeExport.ts` `@page` rules**

- Implement the 22 visually distinct, ATS-friendly archetypes (`ivy-classic`, `swiss-minimal`, `dense-pro`, `atelier-rail`, `metro-ribbon`, `campus-fresh`, `executive-banner`, `split-header-card`, `civic-formal`, `academic-latex`, `scholar-clean`, `medical-clinical`, `silicon-mono`, `blueprint-spec`, `obsidian-geek`, `editorial-serif`, `creative-accent`, `warm-gallery`, `timeline-track`, `sidebar-accent`, `craft-practical`, `jp-shokumu`), each respecting `density` (`compact`/`standard`/`airy`) and `lang`-appropriate typography (`Noto Sans JP` for `ja`, `Noto Sans KR` for `ko`, `Inter`/`Georgia` for `en`/`de`/`fr`, `Noto Sans SC`/`Noto Serif SC` for `zh`).
- Align `@page` rules and `@media print` break rules in `functions/api/_export.ts` and `web/src/features/resume/useResumeExport.ts`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run scripts/skin-engine.test.ts functions/api/_export.test.ts web/src/features/resume/useResumeExport.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/skin-engine.mjs scripts/skin-engine.test.ts functions/api/_export.ts functions/api/_export.test.ts web/src/features/resume/useResumeExport.ts web/src/features/resume/useResumeExport.test.ts
git commit -m "feat(skins): add 22-archetype declarative flagship skin engine and unify print/PDF @page margins"
```

---

### Task 4: High-Speed Chrome CDP Paginated Layout Hard Gate & 2× WebP Cover Factory

**Files:**
- Create: `scripts/template-factory.mjs`
- Create: `scripts/template-factory.test.ts`

**Interfaces:**
- Produces (`scripts/template-factory.mjs`):
  - CLI commands:
    - `node scripts/template-factory.mjs build-skins` — generates `public/css/style_<id>.css`, `web/src/features/templates/catalog.json`, `functions/_catalog.ts` from `scripts/template-manifest.mjs` + `scripts/skin-engine.mjs`
    - `node scripts/template-factory.mjs audit-layout [--ids=fg_01,...] [--json]` — single persistent headless Chrome over CDP measuring both `PreviewPane`-equivalent paginated layout (`pagedCount`, `pageFillRatios[]`, `orphanHeadingCount`, `brokenImageCount`) AND real `Page.printToPDF` PDF page count (`pdfPageCount`); exits non-zero if any template fails thresholds
    - `node scripts/template-factory.mjs audit-content [--ids=...]` — checks pure-language script compliance, zero legacy/slop tokens, unique persona names, and pairwise 5-gram Jaccard similarity `< 0.25`
    - `node scripts/template-factory.mjs render-covers [--ids=...]` — captures 2× DPR Page-1 PNG via CDP + converts via `ffmpeg` to `560px` WebP (`quality 86`) and asserts `RIFF....WEBP` magic bytes
  - Exported testable helpers: `checkContentPurity(md, lang)`, `computeNgramSimilarity(a, b)`, `evaluateLayoutMetrics(metrics, targetPages)`, `countPdfPages(pdfBuffer)`.

- [ ] **Step 1: Write failing unit tests for layout threshold evaluator, PDF page counter, language purity checker, and n-gram similarity**

Create `scripts/template-factory.test.ts` asserting:
- `evaluateLayoutMetrics({ pagedCount: 1, pdfPageCount: 1, pageFillRatios: [0.92], orphanHeadingCount: 0, brokenImageCount: 0 }, 1).ok === true`
- `evaluateLayoutMetrics({ pagedCount: 1, pdfPageCount: 1, pageFillRatios: [0.74], orphanHeadingCount: 0, brokenImageCount: 0 }, 1).ok === false` (underfilled caught!)
- `evaluateLayoutMetrics({ pagedCount: 2, pdfPageCount: 3, pageFillRatios: [0.95, 0.91], orphanHeadingCount: 0, brokenImageCount: 0 }, 2).ok === false` (PDF spill caught!)
- `evaluateLayoutMetrics({ pagedCount: 2, pdfPageCount: 2, pageFillRatios: [0.94, 0.89], orphanHeadingCount: 0, brokenImageCount: 0 }, 2).ok === true`
- `checkContentPurity(jaResume, 'ja').ok === true`; `checkContentPurity(bilingualMixedResume, 'zh').ok === false` (flags excessive untranslated bilingual duplication); `checkContentPurity(slopResumeWithXxxx, 'zh').ok === false`
- `computeNgramSimilarity(textA, textA) === 1`; `computeNgramSimilarity(distinctA, distinctB) < 0.25`
- Real CDP smoke test on 2 temporary fixtures (1 valid full-page HTML, 1 half-empty HTML) confirming Chrome CDP measures exact fill ratios and `pdfPageCount`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run scripts/template-factory.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `scripts/template-factory.mjs`**

- Implement persistent headless Chrome launcher (`--headless=new --remote-debugging-port=0 --disable-gpu`) speaking raw CDP over native Node `WebSocket` (or lightweight HTTP+WS handshake), with automatic local HTTP static server serving `public/` so `/fonts/slices/*`, `/images/avatars/*`, and `/common.css` resolve identically to production without broken `file://` paths!
- Implement `PreviewPane`-equivalent `paged` block-push simulation inside `Runtime.evaluate`, plus `Page.printToPDF` (`preferCSSPageSize: true`, `printBackground: true`) and deterministic PDF `/Type /Page` leaf counting.
- Implement `audit-content`, `build-skins`, and `render-covers` (2× DPR screenshot + `ffmpeg` WebP + `RIFF....WEBP` magic verification).

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run scripts/template-factory.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/template-factory.mjs scripts/template-factory.test.ts
git commit -m "feat(factory): add Chrome CDP paginated layout gate, content purity auditor and 2x WebP cover builder"
```

---

### Task 5: External Resume Benchmark Research & 200-Template Master Manifest

**Files:**
- Create: `docs/superpowers/references/2026-12-26-resume-benchmarks.md`
- Create: `scripts/template-manifest.mjs`
- Create: `scripts/template-manifest.test.ts`

**Interfaces:**
- Produces (`scripts/template-manifest.mjs`):
  - `TEMPLATE_MANIFEST: readonly TemplateManifestEntry[]` (exact length `200`, IDs `fg_01_*`..`fg_200_*`)
  - Every entry specifies all `CatalogEntry` fields + `archetype`, `density`, `avatarPath` (`string | null`), `personaName`, `personaRoleBrief`, `targetPages` (`1 | 2 | 3`).

- [ ] **Step 1: Dispatch research subagents to collect anonymized global & domestic resume benchmarks**

- Use web search across leading real-world resume standards (US/UK FAANG & Wall Street / MBB / Ivy League ATS, LaTeX Academic CV, domestic China campus/senior/Kaoyan/Baoyan/civil service/SOE/traditional engineering/licensed medical-law-CPA/blue-collar craft, Japanese Rirekisho & Shokumu-keirekisho, Korean 이력서/경력기술서, German Lebenslauf, French CV).
- Distill structural patterns, authentic KPI metrics, section conventions, and layout inspirations into `docs/superpowers/references/2026-12-26-resume-benchmarks.md` (100% anonymized, zero PII, zero copied proprietary text).

- [ ] **Step 2: Write failing manifest validation test `scripts/template-manifest.test.ts`**

Assert:
- `TEMPLATE_MANIFEST.length === 200`
- Every `id` matches `/^fg_\d{2,3}_[a-z0-9_]+$/`, all 200 IDs unique, all 46 existing `fg_01..fg_46` slots preserved (with `fg_35_cn_global_mnc` replacing `fg_35_cn_bilingual_pro`)
- Every `lang` is in `['zh', 'en', 'ja', 'ko', 'de', 'fr']` (zero `bilingual`), with minimum counts: `zh >= 125`, `en >= 40`, `ja >= 8`, `ko >= 6`, `de >= 3`, `fr >= 3`
- All 22 `RESUME_SCENARIOS` IDs from `shared/resumeScenarios.ts` appear with **>= 3 templates AND >= 3 distinct `archetype` values each**
- All 22 `ARCHETYPE_IDS` from `scripts/skin-engine.mjs` are used across the 200 templates
- All 8 `ScenarioAxisId`, 7 `IndustryAxisId`, and 7 `StyleAxisId` values have balanced coverage (`>= 6` templates each)
- Multi-page templates exist (`pages === 2` count `>= 20`, `pages === 3` count `>= 6`), and all `us` / `global-us-uk` / `academic-cv` ATS Blind templates enforce `hasPhoto === false`
- All 200 `personaName` values are unique (zero reused fake names) and every `avatarPath` (when `hasPhoto === true`) points to an existing file in `public/images/avatars/`.

- [ ] **Step 3: Run test to verify failure**

Run: `npx vitest run scripts/template-manifest.test.ts`
Expected: FAIL.

- [ ] **Step 4: Author `scripts/template-manifest.mjs` defining all 200 Flagship Templates**

- Map every valuable niche from the original 114 legacy templates (deduplicating clones) + all 46 flagship slots + 66 dedicated 22-Playbook & multi-language (`ja`/`ko`/`de`/`fr`/`en`/`zh`) expansion slots cleanly into the 200-entry manifest.

- [ ] **Step 5: Run test to verify pass**

Run: `npx vitest run scripts/template-manifest.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add docs/superpowers/references/2026-12-26-resume-benchmarks.md scripts/template-manifest.mjs scripts/template-manifest.test.ts
git commit -m "feat(manifest): define 200-template flagship manifest covering 22 playbooks and 6 pure languages"
```

---

### Task 6: Multi-Agent Batch Generation, CDP Full-Page Calibration & 4-Gate Audit (200 Flagship Seeds)

**Files:**
- Create / Overwrite: `public/seeds/tpl/fg_*.json` (all 200 flagship seed files)
- Reference: `docs/superpowers/references/2026-12-26-resume-benchmarks.md`, `.agents/skills/cvkit/references/playbooks/*.md`, `scripts/template-manifest.mjs`

**Interfaces:**
- Consumes: `scripts/template-manifest.mjs`, `scripts/skin-engine.mjs`, `scripts/template-factory.mjs`
- Produces: 200 full-page, audited, pure-language, CVMD 1.0 seed JSON files in `public/seeds/tpl/fg_*.json` passing `audit-layout` and `audit-content` 100%.

- [ ] **Step 1: Generate skin CSS for all 200 manifest entries first so CDP calibration renders against exact target skins**

Run: `node scripts/template-factory.mjs build-skins --css-only`
Expected: 200 `public/css/style_fg_*.css` files written with zero errors.

- [ ] **Step 2: Wave A (46 templates: `fg_01`..`fg_46`) — Commander dispatches strongest-model subagents (`Model: "inherit"`) in parallel batches of 10–12**

- Each generator subagent receives its exact manifest slice + matching Playbook + benchmark reference + strict CVMD 1.0 syntax (`::: header`, `{widths} A || B || C`, icons, `/images/avatars/*.webp` when `hasPhoto: true`, realistic domain-authentic anonymized copy, zero slop, zero bilingual mixing, target page density).
- Run `node scripts/template-factory.mjs audit-layout --ids=<waveA>` and `audit-content --ids=<waveA>`.
- Calibrate any template outside `[0.88, 0.97]` (1p) or `[0.85, 0.97]` (2–3p) or with wrong PDF page count / orphan headings until **46/46 PASS**.
- Commit Wave A seeds.

- [ ] **Step 3: Wave B (48 templates: `fg_47`..`fg_94` — Tech, AI, Product, Data, Traditional Engineering)**

- Parallel strongest-model subagent generation → `audit-layout` + `audit-content` calibration loop until **48/48 PASS**.
- Commit Wave B seeds.

- [ ] **Step 4: Wave C (40 templates: `fg_95`..`fg_134` — Finance, Law, Design, Media, Ops, Medical, Edu, HR, Trade)**

- Parallel strongest-model subagent generation → `audit-layout` + `audit-content` calibration loop until **40/40 PASS**.
- Commit Wave C seeds.

- [ ] **Step 5: Wave D (66 templates: `fg_135`..`fg_200` — 22-Playbook Multi-Style & Multi-Language `ja`/`ko`/`de`/`fr`/`en`/`zh`, including 2–3p Academic/PhD/Executive/Shokumu)**

- Parallel strongest-model subagent generation (dedicated native-grade subagents for `ja` 8, `ko` 6, `de` 3, `fr` 3, `en` global/academic, and domestic Playbook gaps: Kaoyan vs Baoyan, Blue-Collar Craft, Freelance, Founder, Civil Service, Licensed Pros) → `audit-layout` + `audit-content` calibration loop until **66/66 PASS**.
- Commit Wave D seeds.

- [ ] **Step 6: Independent 4-Gate Auditor Subagent Review & Cross-Library Uniqueness Check**

- Run full-library checks:
  - `node scripts/template-factory.mjs audit-content` (assert **200/200 PASS**, pairwise n-gram similarity `< 0.25`)
  - `node scripts/template-factory.mjs audit-layout` (assert **200/200 PASS**, zero overflow, zero underfill, zero orphan headings)
- Dispatch an independent fresh **Auditor Subagent (`Model: "inherit"`)** to inspect sampled seeds + rendered PNGs across all 22 archetypes, all 6 languages, and 1/2/3-page layouts for realism, anti-slop, anonymization, typography balance, and avatar fit; fix any flagged issues and re-verify.

---

### Task 7: Clean-Cut Old Asset Deletion, Final Catalog Build & 200 × 2× WebP Cover Generation

**Files:**
- Delete: all 114 non-`fg_*` files in `public/css/`, `public/seeds/tpl/`, `public/covers/` + obsolete `fg_35_cn_bilingual_pro.*` + legacy `scripts/generate-flagship-templates.mjs` & `scripts/upgrade-114-templates.mjs`
- Regenerate: `web/src/features/templates/catalog.json`, `functions/_catalog.ts`, all 200 `public/covers/cv-fg-*.webp`
- Modify: `web/src/features/resume/composer.ts` (`COVER_ASSET_VERSION = '3'`, remove obsolete classic/flagship sort workaround, update `CatalogEntry` re-export)
- Restage: `services/renderer/.assets/`

**Interfaces:**
- Produces: exact 200-entry `catalog.json`, `functions/_catalog.ts`, `public/css/`, `public/seeds/tpl/`, `public/covers/` in 1:1 sync.

- [ ] **Step 1: Delete all legacy non-`fg_*` template assets and superseded legacy generator scripts**

- Remove every file in `public/css/`, `public/seeds/tpl/`, `public/covers/` whose ID is not in `TEMPLATE_MANIFEST` (114 legacy sets + old `fg_35_cn_bilingual_pro`).
- Delete superseded `scripts/generate-flagship-templates.mjs` and `scripts/upgrade-114-templates.mjs`.

- [ ] **Step 2: Build final skins, `catalog.json`, `functions/_catalog.ts`, and render all 200 crisp 2× WebP covers**

Run:
```bash
node scripts/template-factory.mjs build-skins
node scripts/template-factory.mjs audit-layout
node scripts/template-factory.mjs render-covers
node services/renderer/scripts/stage-assets.mjs
```
Expected: `200/200` layout PASS, `200/200` real `RIFF....WEBP` covers written, renderer `.assets` staged cleanly.

- [ ] **Step 3: Update `web/src/features/resume/composer.ts` (`COVER_ASSET_VERSION = '3'`, unified flagship types)**

- Re-export `CatalogEntry` from `shared/templateCatalogMeta.ts`; sort `SORTED_CATALOG_ENTRIES` by `recommendWeight` descending; bump `COVER_ASSET_VERSION` to `'3'`.

- [ ] **Step 4: Visually inspect representative newly rendered WebP covers via `read_file`**

- Inspect covers spanning Chinese 1-page, English Letter, Japanese 2-page Shokumu, Korean, German/French, 3-page Academic CV, Executive Banner, Civic Formal, and Blue-Collar Craft to confirm zero bottom whitespace and crisp avatar/typography quality.

- [ ] **Step 5: Commit**

```bash
git add -A public/css public/seeds/tpl public/covers web/src/features/templates/catalog.json functions/_catalog.ts web/src/features/resume/composer.ts scripts/
git commit -m "feat(templates): clean-cut legacy templates and publish 200 full-page flagship templates with 2x WebP covers"
```

---

### Task 8: Backend D1 Migration, Official Template Telemetry & Clean-Cut API Routes

**Files:**
- Create: `migrations/0028_flagship_unification.sql`
- Modify: `functions/schema.ts` (add `templateStats`, `templateDailyStats`, update `communityTemplates` columns & default `'fg_26_cn_tech_senior'`)
- Modify: `functions/api/_routes/templates.ts` (add `GET /api/template-stats`, `POST /api/templates/:id/use`, pure 6-language handling, `DEFAULT_TEMPLATE_ID`)
- Modify: `functions/api/_routes/resumes.ts` (increment `template_stats` + `template_daily_stats` on `POST /resumes`)
- Modify: `functions/api/_routes/workspace.ts` (sync `template_stats.fav_count` on `PUT /favorites`)
- Modify: `functions/api/_mcp.ts` (update `template_list` to 200 flagship + 6 languages + `scenarioId`/`industry`/`style` filters; replace `'22'` with `DEFAULT_TEMPLATE_ID`)
- Modify: `functions/api/_agent.ts` (update `search_templates` for 6 languages & unified flagship)
- Modify: `functions/api/_live.ts`, `functions/gallery.ts`, `functions/r/[id].ts`, `functions/t/[id].ts` (1-line defensive fallback to `DEFAULT_TEMPLATE_ID`, remove `'22'` and `160 套` copy)
- Test: `functions/api/api.test.ts`, `functions/api/mcp_v3.test.ts`, `functions/api/live_director.test.ts`, `functions/ssr.test.ts`

**Interfaces:**
- Produces:
  - `GET /api/template-stats` → `200 JSON` `Record<string, TemplateStatEntry>` (`Cache-Control: public, max-age=120, stale-while-revalidate=300`; degrades to `{}` on D1 error)
  - `POST /api/templates/:id/use` → `200 JSON` `{ ok: true }` (validates `TPL_SET.has(id)`, rate-limited `30/min` per IP, increments `template_stats` + `template_daily_stats`)
  - Helper `recordOfficialTemplateUse(db, tplId)` shared across `resumes.ts`, `templates.ts`, and `_mcp.ts`

- [ ] **Step 1: Write failing backend tests in `functions/api/api.test.ts`, `functions/api/mcp_v3.test.ts`, and `functions/ssr.test.ts`**

Add/update tests asserting:
- `GET /api/template-stats` returns aggregated `{ uses, favs, hot }` and returns `200 {}` cleanly when D1 table is empty or fails (Review Focus #2).
- `POST /api/templates/fg_26_cn_tech_senior/use` increments usage; `POST /api/templates/22/use` returns `404`.
- `POST /api/template-submissions` accepts `lang: 'ja'` and rejects `lang: 'bilingual'` with `400`.
- `_live.ts` revert encountering a stale pre-cutover `templateId: '22'` normalizes cleanly to `DEFAULT_TEMPLATE_ID` (Review Focus #1).
- `template_list` in MCP returns 200 flagship templates, filters cleanly by `lang: 'ja' | 'ko' | 'de' | 'fr' | 'en' | 'zh'` and `scenarioId`.

- [ ] **Step 2: Run backend tests to verify failure**

Run: `npx vitest run functions/api/api.test.ts functions/api/mcp_v3.test.ts functions/ssr.test.ts`
Expected: FAIL.

- [ ] **Step 3: Write `migrations/0028_flagship_unification.sql` and implement backend route/schema updates**

- Create `migrations/0028_flagship_unification.sql` defining `template_stats`, `template_daily_stats`, `ALTER TABLE community_templates` (`region`, `scenario_group`, `style`), cleaning any dev rows with `lang = 'bilingual'` or non-`fg_*` IDs.
- Update `functions/schema.ts`, `_routes/templates.ts`, `_routes/resumes.ts`, `_routes/workspace.ts`, `_mcp.ts`, `_agent.ts`, `_live.ts`, `gallery.ts`, `r/[id].ts`, `t/[id].ts`.

- [ ] **Step 4: Run backend tests to verify pass**

Run: `npx vitest run functions/api/api.test.ts functions/api/mcp_v3.test.ts functions/api/agent.test.ts functions/ssr.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add migrations/0028_flagship_unification.sql functions/
git commit -m "feat(api): add D1 template telemetry, 6-language support and clean-cut flagship defaults"
```

---

### Task 9: Template Community Redesign — Orthogonal 4-Axis Filters, 6 Pure Languages & 4-Mode Sorting

**Files:**
- Modify: `web/src/features/templates/taxonomy.ts`
- Create: `web/src/features/templates/affinity.ts`
- Modify: `web/src/features/templates/TemplateGallery.tsx`
- Modify: `web/src/features/templates/taxonomy.test.ts`
- Modify: `web/src/features/resume/TemplateSubmitDialog.tsx`, `web/src/features/resume/EditorPage.tsx`, `web/src/features/resume/LiveWatchPage.tsx`, `web/src/features/resume/LiveVisualCompare.tsx` (replace `'22'` fallback with `DEFAULT_TEMPLATE_ID`, remove `bilingual` / `classic` checks)
- Modify: `web/src/core/api/client.ts` (add `templateStats()` & `trackTemplateUse(id)`, update `submitCommunityTemplate` lang type)
- Modify: `web/src/core/i18n.tsx` (remove `tpl.langBilingual`, `tpl.tierFlagship` redundancy; add 4 sort labels, 6 language labels, 4-axis labels, `200` copy)
- Modify: `web/src/core/localStore.ts` & `web/src/core/sync.ts` (1-line unknown `templateId` defensive fallback to `DEFAULT_TEMPLATE_ID`)
- Modify: `web/src/core/localStore.test.ts`, `web/src/core/sync.test.ts`, `web/src/core/router.test.ts`

**Interfaces:**
- Produces (`web/src/features/templates/taxonomy.ts`):
  - `TemplateSortMode = 'recommended' | 'for-you' | 'most-used' | 'hottest'`
  - `TaxonomyFilter = { scenarioGroup?: ScenarioAxisId; industry?: IndustryAxisId; style?: StyleAxisId; lang?: 'all' | TemplateLang; withPhoto?: boolean; multiPage?: boolean; letterOnly?: boolean }`
  - `matchTemplate(entry: CatalogEntry, filter: TaxonomyFilter): boolean`
  - `sortTemplates(entries: ReadonlyArray<readonly [string, CatalogEntry]>, mode: TemplateSortMode, ctx: { stats: Record<string, TemplateStatEntry>; affinity: AffinityProfile }): Array<readonly [string, CatalogEntry]>`
- Produces (`web/src/features/templates/affinity.ts`):
  - `recordTemplateSignal(entry: Pick<CatalogEntry, 'scenarioGroup' | 'industry' | 'style' | 'lang'>, weight: 1 | 3 | 5): void`
  - `buildAffinityProfile(opts: { favIds: string[]; resumeTemplateIds: string[]; catalog: Record<string, CatalogEntry> }): AffinityProfile`

- [ ] **Step 1: Write failing tests in `web/src/features/templates/taxonomy.test.ts`, `web/src/core/localStore.test.ts`, and `web/src/core/sync.test.ts`**

Assert:
- Zero overlap between `scenarioGroup`, `industry`, `style`, and `lang` option sets; all 200 catalog templates match exactly one `scenarioGroup`, one `industry`, one `style`, and one pure `lang` (zero `bilingual`, zero `classic`).
- `sortTemplates` handles all 4 modes (`recommended`, `for-you`, `most-used`, `hottest`) deterministically:
  - `most-used` orders strictly by `stats[id].uses` desc with `recommendWeight` tie-break
  - `hottest` orders by `stats[id].hot` desc and degrades gracefully to `recommendWeight` when `stats` is `{}` (Review Focus #2)
  - `for-you` boosts templates matching user favorites/resume history/recent local affinity signals, while cold-start empty affinity falls back cleanly to curated recommendations
- `localStore` hydration and `syncAllLocalToCloud` normalize stale unknown template IDs (e.g. `'22'`, `'10front_end'`) to `DEFAULT_TEMPLATE_ID` without throwing (Review Focus #1).

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run web/src/features/templates/taxonomy.test.ts web/src/core/localStore.test.ts web/src/core/sync.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `taxonomy.ts`, `affinity.ts`, `TemplateGallery.tsx`, `TemplateSubmitDialog.tsx`, `client.ts`, `i18n.tsx`, `localStore.ts`, `sync.ts`**

- Replace `TemplateGallery.tsx` top tabs with `官方旗舰 (200)` | `社区原创` | `我的收藏`; add 4-mode sort bar (`默认推荐` / `猜你喜欢` / `使用最多` / `最热门`), 6 pure-language pills, 3 strictly orthogonal axes + quick attribute toggles (`带证件照`, `多页`, `US Letter`), card page-count badges (`2 页`/`3 页`), language badges, and fire-and-forget `api.trackTemplateUse(id)` + `recordTemplateSignal(...)` on preview/use/favorite.
- Update `TemplateSubmitDialog.tsx` to replace `bilingual` with pure 6-language selector.
- Add defensive `TPL_SET.has(id) ? id : DEFAULT_TEMPLATE_ID` hydration guard in `localStore.ts` & `sync.ts` (updating test fixtures to use valid `fg_*` IDs while keeping a dedicated stale-ID fallback test).

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run web/src/features/templates/taxonomy.test.ts web/src/core/localStore.test.ts web/src/core/sync.test.ts web/src/core/router.test.ts web/src/core/i18n.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add web/src/features/templates/ web/src/features/resume/TemplateSubmitDialog.tsx web/src/core/
git commit -m "feat(gallery): launch orthogonal 4-axis taxonomy, 6 pure languages and 4-mode recommendation sorting"
```

---

### Task 10: SEO Routes, Docs & Skill Sync, Hardened Asset Gate Tests & Full End-to-End Verification

**Files:**
- Modify: `functions/_seo/data.ts` (update all occupation `templates` & `example.seed` / `example.tpl` to new `fg_*` IDs + `200 套` copy), verify `functions/sitemap.xml.ts` emits all 200 `/t/fg_*` URLs
- Modify: `shared/brand.ts`, `shared/compose.test.ts`, `shared/resumeBlocks.test.ts`, `shared/mth/lib/core/parseLayout.ts`, `shared/resumeBlocks.ts`
- Modify: `web/src/features/docs/docsContent.ts`, `web/src/features/docs/DocsPage.tsx`, `web/src/features/account/AccountPage.tsx`, `web/src/features/account/AgentIntegrationHub.tsx`, `web/src/features/resume/AiAgentPanel.tsx`
- Modify: `.agents/skills/cvkit/SKILL.md`, `public/skills/cvkit/SKILL.md`
- Modify: `web/src/features/resume/templateAssets.test.ts` (upgrade to full 200-template 5-way sync + real WebP magic + zero `classic`/`bilingual` + SEO validity + non-duplicate MD + multi-language `resumeBlocks` round-trip)

**Interfaces:**
- Consumes: Final 200-template catalog, `functions/_catalog.ts`, `functions/_seo/data.ts`, `scripts/template-factory.mjs`.

- [ ] **Step 1: Upgrade `web/src/features/resume/templateAssets.test.ts` with all hardened asset & SEO invariants**

Assert:
- Exact count `200` across `catalog.json`, `TPL_IDS`, `public/css/style_*.css`, `public/seeds/tpl/*.json`, and `public/covers/cv-*.webp` with 100% 1:1 ID parity
- Zero `tier !== 'flagship'`, zero `lang === 'bilingual'`, zero `!important`, zero `mm`, zero legacy tokens (`codecv`, `acmenlei`, `小C`, `xxxx`, `XX大学`)
- All 200 `public/covers/*.webp` files start with `RIFF....WEBP` magic bytes
- Zero duplicate Markdown bodies across all 200 seeds; pairwise 5-gram similarity `< 0.25`
- Every template ID referenced in `functions/_seo/data.ts` (`OCCUPATIONS[*].templates` and `example.tpl`) exists in `TPL_SET`
- `parseMarkdownToBlocks` round-trip succeeds cleanly on representative `zh`, `en`, `ja`, `ko`, `de`, `fr` templates (Review Focus #5).

- [ ] **Step 2: Update `functions/_seo/data.ts`, shared tests, docs, account snippets, and `SKILL.md` references to the unified 200-template `fg_*` catalog**

- Map every occupation in `functions/_seo/data.ts` to authentic new `fg_*` flagship templates; update all `160 套` copy to `200 套` and example curl snippets from `"22"` to `"fg_26_cn_tech_senior"`.
- Update `shared/compose.test.ts` and `shared/resumeBlocks.test.ts` fixtures to `fg_*` IDs (including `ja`/`ko` round-trip coverage).

- [ ] **Step 3: Run full engineering verification gate**

Run:
```bash
npm run gate
node scripts/template-factory.mjs audit-layout
node scripts/template-factory.mjs audit-content
```
Expected:
- `tsc --noEmit` PASS (0 errors)
- `biome lint .` PASS (0 errors)
- `vitest run` PASS (all suites green)
- `verify-render.mjs` PASS (`regression=0` across all 200 templates)
- `vite build` PASS
- `audit-layout`: `200/200` PASS (100% full-page, exact PDF page count, zero orphan headings)
- `audit-content`: `200/200` PASS (zero slop, pure languages, zero duplicate MDs).

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore(release): sync SEO, docs, skills and harden 200-template flagship asset gate"
```
