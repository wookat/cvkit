# Universal Resume Studio & Mainstream Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native, previously selected by user) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform cvkit into a beginner-friendly, all-industry resume studio with a jargon-free mainstream landing page, a lossless bidirectional structured card-form editor (default mode) covering all 160 templates with zero raw Markdown exposure, card-level Web AI polish (`polish_block`), progressive disclosure for Markdown/Source/Agent power features, and 10 new original non-CS industry flagship templates (150 → 160).

**Architecture:** `contentMd` remains the single source of truth across all modes and exports. A new pure TypeScript module `shared/resumeBlocks.ts` parses any template into a typed `ResumeDocumentModel` (with dirty-tracking `rawMd` passthrough for untouched blocks and structural adapters for `main-wrap`, `sidebar-rows`, `split-page`, 1–4 col headers, multi-slot headers, and mixed preamble+table sections) and serializes edited blocks cleanly without exposing `icon:*`, `[label](url)`, `` `badge` ``, or `**bold**` syntax inside form controls.

**Tech Stack:** React 19, TypeScript (strict, zero `any`), Tailwind CSS v4 (Figma Studio UI3 flat zero-shadow tokens), Base UI, Vitest, Biome, Hono (Cloudflare Pages Functions), Cloudflare Puppeteer (`services/renderer`).

**Spec:** `docs/superpowers/specs/2026-12-24-universal-resume-studio-design.md`

## Global Constraints

- Zero shadows (`shadow-*`, `box-shadow`), zero `!important`, zero explicit `any`, mandatory `type="button"` on non-submit buttons, crisp `1px` borders, `#0072E5` primary cobalt, WCAG 2.2 AA Light & `html.cv-dark` Dark contrast.
- Zero internal/protocol jargon (`MCP v3`, `27 Tools`, `Frame · Agent-Native`, `CodeMirror`, `语义胶囊`, `Streamable HTTP`) on Landing, default workspace topbar, `web/index.html`, `shared/brand.ts`, or `CommandPalette.tsx` (developer/Agent integration remains intact under `/account#agent`).
- 100% EN/ZH dictionary key parity in `web/src/core/i18n.tsx`.
- Every existing cloud/local resume, all 160 CSS skins, canvas direct edit, PDF/PNG/DOCX export, ATS check, Master Library, and MCP tools must remain 100% compatible with zero regressions.
- Full quality gate (`npm run gate` with Biome 0 errors, `tsc --noEmit` 0 errors, all Vitest files PASS, `verify-render.mjs` `identical=160 regression=0`) + dual deploy (`cvkit-render` & `cvkit` Pages).

## Review Focus

1. **Double-bold & token corruption on edit (`icon:bytedance **字节跳动** \`985\``):** Editing a structured entry title or toggling `2col → 3col → 1col` must never emit `****text****` or strip `icon:*` / `` `985` `` badges; pinned in Task 3 (`shared/resumeBlocks.test.ts`).
2. **Chinese IME composition & HTML paste inside `<InlineRichInput>`:** Typing Chinese via Pinyin IME or pasting rich HTML from Word/browser into a bullet input must never duplicate characters, jump the cursor, or inject raw `<span>`/`<script>` tags; pinned in Task 5 (`web/src/features/resume/inlineRich.test.ts`).
3. **LLM returning rogue `##` headings or `:::` directives from `polish_block`:** Backend + client sanitizer for `polish_block` must strip stray headings/directives and NEVER modify `entry.cols` (company/school/role/dates) or `entry.layout`; pinned in Task 4 (`functions/api/api.test.ts`) and Task 5 (`web/src/features/resume/sectionPresets.test.ts`).
4. **Form ↔ Canvas ↔ Source state sync without stale overwrites:** Switching `form → canvas → form`, invoking Undo/Redo, Master Library recompose, Version restore, or `/live` Agent poll must re-hydrate the form model cleanly without clobbering the latest `md` or losing unsaved edits; pinned in Task 6 (`web/src/features/resume/studioMode.test.ts`).
5. **160-template zero-fallback invariant (`raw` block count === 0 across all 160 seeds):** Every built-in template including `22`, `29`, `35`, `38`, `18art`, `9business`, `37`, `5graduation_reexam`, and all 46 flagships must round-trip byte-identically when untouched and yield zero `raw` fallback sections; pinned in Task 3 (`shared/resumeBlocks.test.ts`).

---

## File Map

- **Modify:** `scripts/generate-flagship-templates.mjs` — append 10 original non-CS flagship industry templates (`fg_37`–`fg_46`, total 160) & generate CSS/seeds/Chrome WebP covers.
- **Modify:** `web/src/features/templates/catalog.json`, `functions/_catalog.ts`, `web/src/features/resume/renderContract.test.ts`, `functions/api/_mcp.ts`, `functions/t/[id].ts`, `scripts/baseline.json` (via render gate).
- **Modify:** `web/src/features/templates/taxonomy.ts`, `web/src/features/templates/taxonomy.test.ts`, `web/src/features/templates/TemplateGallery.tsx` — 6 universal industry tracks + quick scenario pills.
- **Create:** `shared/resumeBlocks.ts`, `shared/resumeBlocks.test.ts` — lossless bidirectional parser/serializer covering all 160 templates, contact items, badges, 1–4 col rows, tables, and page envelopes.
- **Modify:** `shared/schemas.ts`, `functions/api/_routes/ai.ts`, `functions/api/api.test.ts`, `web/src/core/api/client.ts` — dedicated `polish_block` action + response sanitizer.
- **Create:** `web/src/features/resume/sectionPresets.ts`, `web/src/features/resume/sectionPresets.test.ts` — 13 all-industry section presets + `parsePolishBlockReply` helper.
- **Create:** `web/src/features/resume/InlineRichInput.tsx`, `web/src/features/resume/inlineRich.test.ts` — syntax-free single-line bold/code/link editable bullet input with IME guard & plain-text paste.
- **Create:** `web/src/features/resume/StructuredFormEditor.tsx` — beginner-first visual form editor (header card, contact items, collapsible multi-entry cards with `1列/2列/3列` + 4-col support, badge pills, inline AI polish preview, list `单列/两列` toggle, table editor, 13-module picker).
- **Create:** `web/src/features/resume/studioMode.ts`, `web/src/features/resume/studioMode.test.ts` — studio mode storage (`cvkit:studio_mode`, default `'form'`) & progressive disclosure helpers.
- **Modify:** `web/src/features/resume/EditorPage.tsx`, `web/src/features/resume/EditorToolbar.tsx`, `web/src/features/resume/InspectorPanel.tsx`, `web/src/features/resume/PreviewPane.tsx` — default `'form'` mode, read-only text preview in `'form'`, `专业模式 ▾` dropdown, simplified Inspector with collapsible international/advanced section, mobile `填表 | 预览 | 更多`.
- **Modify:** `web/src/core/i18n.tsx`, `web/src/core/i18n.test.ts` — full EN/ZH keys for mainstream landing, workspace nav, form cards, 13 presets, 6 industries, and AI polish.
- **Modify:** `web/src/features/landing/Landing.tsx`, `web/src/App.tsx`, `web/src/features/account/AccountPage.tsx`, `web/src/components/CommandPalette.tsx`, `web/index.html`, `shared/brand.ts` — mainstream 4-section landing, 3-tab + `更多工具 ▾` workspace topbar, `/account#agent` jump, full jargon scrub.

---

### Task 1: Add 10 Original Non-CS Industry Flagship Templates (150 → 160 Total)

**Files:**
- Modify: `scripts/generate-flagship-templates.mjs`
- Modify: `web/src/features/templates/catalog.json`, `functions/_catalog.ts` (generated)
- Modify: `web/src/features/resume/renderContract.test.ts`, `functions/api/_mcp.ts`, `functions/t/[id].ts`

**Interfaces:**
- Produces: 10 new flagship entries `fg_37_cn_mechanical_eng` through `fg_46_cn_hr_admin` across `public/css/style_fg_*.css`, `public/seeds/tpl/fg_*.json`, `public/covers/cv-fg-*.webp`, `catalog.json` (160 entries, 46 flagships), and `functions/_catalog.ts` (160 IDs).

- [ ] **Step 1: Update `renderContract.test.ts` expectation to 160 templates and verify RED**
  Change catalog length assertion in `web/src/features/resume/renderContract.test.ts` from `150` to `160` and assert all 10 IDs (`fg_37_cn_mechanical_eng` .. `fg_46_cn_hr_admin`) exist.
  Run: `npx vitest run web/src/features/resume/renderContract.test.ts`
  Expected: FAIL (150 !== 160).

- [ ] **Step 2: Add 10 realistic non-CS industry flagship specs to `scripts/generate-flagship-templates.mjs` and run generator**
  Add rich, realistic Chinese/bilingual resume seeds (zero placeholders, authentic industry metrics, software/certificates, multi-entry sections) for:
  `fg_37_cn_mechanical_eng`, `fg_38_cn_electrical_ic`, `fg_39_cn_civil_arch`, `fg_40_cn_grad_reexam`, `fg_41_cn_law_legal`, `fg_42_cn_accounting_cpa`, `fg_43_cn_teacher_edu`, `fg_44_cn_media_pr`, `fg_45_cn_medical_nurse`, `fg_46_cn_hr_admin`.
  Run: `node scripts/generate-flagship-templates.mjs`
  Expected: 46 flagship CSS + seeds + Chrome WebP covers generated, `catalog.json` & `functions/_catalog.ts` updated to 160 entries.

- [ ] **Step 3: Sync template-count references in `_mcp.ts` (`limit.max(160)` / `160 套`) and `functions/t/[id].ts` (`160 套`) and verify GREEN**
  Run: `npx vitest run web/src/features/resume/renderContract.test.ts web/src/features/resume/templateAssets.test.ts; node scripts/verify-render.mjs`
  Expected: PASS; `identical=160 improved=0 regression=0`.

- [ ] **Step 4: Commit**
  `git commit -m "feat(templates): add 10 original non-CS industry flagship templates (160 total)"`

---

### Task 2: 6 Universal Industry Tracks & Quick Scenario Picker in Template Center

**Files:**
- Modify: `web/src/features/templates/taxonomy.ts`
- Modify: `web/src/features/templates/taxonomy.test.ts`
- Modify: `web/src/features/templates/TemplateGallery.tsx`

**Interfaces:**
- Produces: `INDUSTRY_OPTIONS` / updated `TAXONOMY_GROUPS` (`role` group upgraded to 6 universal industries: `tech`, `engineering`, `academic`, `finance-law`, `humanities`, `medical-general`) + `SCENARIO_PRESETS` (`campus`, `social`, `engineering`, `academic`, `finance-law`, `humanities`, `english`).

- [ ] **Step 1: Write failing tests in `web/src/features/templates/taxonomy.test.ts`**
  Assert all 6 universal industry keys exist in `TAXONOMY_GROUPS` (`tech`, `engineering`, `academic`, `finance-law`, `humanities`, `medical-general`), each matches >= 5 templates across the 160-entry catalog (including new `fg_37`–`fg_46`), and `SCENARIO_PRESETS` contains all 7 one-click scenario shortcuts.
  Run: `npx vitest run web/src/features/templates/taxonomy.test.ts`
  Expected: FAIL.

- [ ] **Step 2: Implement 6-industry taxonomy & scenario presets in `taxonomy.ts` and wire into `TemplateGallery.tsx`**
  Add one-click 「适合我的场景」 pill strip at the top of `TemplateGallery.tsx` that sets `{ filter, langFilter, tier }` cleanly with active state highlight and clear toggle.

- [ ] **Step 3: Run tests & typecheck**
  Run: `npm run typecheck; npx vitest run web/src/features/templates/taxonomy.test.ts`
  Expected: PASS.

- [ ] **Step 4: Commit**
  `git commit -m "feat(templates): organize template center into 6 universal industry tracks with quick scenario presets"`

---

### Task 3: Lossless Bidirectional Block Engine (`shared/resumeBlocks.ts`) — 160/160 Zero-Fallback

**Files:**
- Create: `shared/resumeBlocks.ts`
- Create: `shared/resumeBlocks.test.ts`

**Interfaces:**
- Produces:
  - Types: `HeaderColLayout`, `ContactItem`, `HeaderBlock`, `ExperienceEntry`, `KeyValueItem`, `TableBlockData`, `SectionKind`, `ResumeSectionBlock`, `ResumeDocumentModel`
  - `parseMarkdownToBlocks(md: string): ResumeDocumentModel`
  - `serializeBlocksToMarkdown(doc: ResumeDocumentModel): string`
  - `splitContactItems(line: string): ContactItem[]` & `serializeContactItems(items: ContactItem[]): string`
  - `extractTitleBadgesAndIcon(rawCol: string): { iconToken?: string; text: string; badges: string[] }` & `formatTitleCol(col: { iconToken?: string; text: string; badges: string[] }): string`

- [ ] **Step 1: Write comprehensive failing tests in `shared/resumeBlocks.test.ts`**
  Include:
  1. **160-seed byte-identical untouched round-trip**: load all 160 JSON files in `public/seeds/tpl/*.json`, assert `serializeBlocksToMarkdown(parseMarkdownToBlocks(md)) === md` for EVERY seed.
  2. **160-seed zero-fallback invariant (Review Focus #5)**: assert across all 160 seeds that `doc.sections.every(s => s.kind !== 'raw')` AND `doc.header.name.length > 0` (explicitly asserting `22`, `29`, `35`, `38`, `18art`, `9business`, `37`, `5graduation_reexam`, `fg_01_ivy_classic`, `fg_25_cn_campus_pro`, `fg_37_cn_mechanical_eng`).
  3. **No double-bold / token preservation (Review Focus #1)**: parse `icon:bytedance **字节跳动** \`985\` \`211\``, edit text to `腾讯`, switch `2col → 3col → 1col`, assert output contains `icon:bytedance`, `` `985` ``, `` `211` ``, `**腾讯**`, and NEVER `****`.
  4. **Contact item round-trip**: parse `icon:phone 138-0000-0000 · icon:github [github.com/u](https://github.com/u)` into 2 `ContactItem` objects with `icon`, `text`, `href` (zero raw `icon:` or `[...](...)` in `text`), edit and serialize cleanly.
  5. **Multi-entry CRUD, reorder, 1–4 col switch, list 2-col grid, and mixed preamble+table**: add/delete/swap entries & sections, toggle list `list ↔ 2col-grid`, edit table cell on `5graduation_reexam` asserting preamble survives untouched, and verify `markdownToHTML(serialized)` succeeds cleanly.
  Run: `npx vitest run shared/resumeBlocks.test.ts`
  Expected: FAIL (`Cannot find module './resumeBlocks'`).

- [ ] **Step 2: Implement `shared/resumeBlocks.ts`**
  Implement exact dirty-tracking parser/serializer handling:
  - `pageEnvelope`: `'standard' | 'main-wrap' | 'sidebar-rows' | 'split-page'` (handling `16prominent_content`/`17business`/`3operation`, `18art`, and `9business` cleanly).
  - Multi-slot / nested `HeaderBlock` with `nameHeadingLevel` (`1|2|3`), `structuralMeta` (avatar/badge columns & nested contact columns), and `ContactItem[]`.
  - Section classifier supporting `entries` (1–4 col `::: start`, `###`, bold lead + bullets), `list` (`list` / `2col-grid` with `KeyValueItem[]`), `text` (`paragraphs`), and `table` (preserving optional `preambleMd`).
  - Safe title formatter preventing double `****` and preserving `iconToken` + `` `badge` ``.

- [ ] **Step 3: Run tests & typecheck**
  Run: `npm run typecheck; npx vitest run shared/resumeBlocks.test.ts`
  Expected: ALL tests PASS (including 160/160 seeds byte-identical & 0 `raw` fallback!).

- [ ] **Step 4: Commit**
  `git commit -m "feat(blocks): build lossless bidirectional resume block engine with 160-template zero-fallback coverage"`

---

### Task 4: Dedicated Card-Level Web AI Polish Action (`polish_block`)

**Files:**
- Modify: `shared/schemas.ts` (`AI_ACTIONS`)
- Modify: `functions/api/_routes/ai.ts`
- Modify: `functions/api/api.test.ts`
- Modify: `web/src/core/api/client.ts`

**Interfaces:**
- Produces: `AI_ACTIONS` includes `'polish_block'`; `POST /api/ai` with `{ action: 'polish_block', text, jd }` returns `{ text }` sanitized against rogue `##` / `:::` lines; `api.ai('polish_block', text, context)`.

- [ ] **Step 1: Write failing test in `functions/api/api.test.ts` (Review Focus #3)**
  Call `POST /api/ai` with `{ action: 'polish_block', text: '- 负责前端开发', jd: '实习经历｜字节跳动' }`, verify HTTP 200, prompt includes section context `实习经历｜字节跳动` and forbids `##`/`:::`, and even if mock LLM outputs `## 标题\n::: start\n- 优化性能 **40%**\n::: end`, returned `text` strips `##` and `:::` lines cleanly!
  Run: `npx vitest run functions/api/api.test.ts`
  Expected: FAIL (`polish_block` rejected by Zod `AiActionEnum`).

- [ ] **Step 2: Add `'polish_block'` to `shared/schemas.ts`, implement prompt + output guardrail sanitizer in `functions/api/_routes/ai.ts`**
  Keep existing `perf` action 100% untouched.

- [ ] **Step 3: Run tests & typecheck**
  Run: `npm run typecheck; npx vitest run functions/api/api.test.ts`
  Expected: PASS.

- [ ] **Step 4: Commit**
  `git commit -m "feat(ai): add dedicated polish_block endpoint action with layout-safe output guardrails"`

---

### Task 5: Syntax-Free `<InlineRichInput>`, 13 Industry Section Presets, and `<StructuredFormEditor>`

**Files:**
- Create: `web/src/features/resume/sectionPresets.ts`
- Create: `web/src/features/resume/sectionPresets.test.ts`
- Create: `web/src/features/resume/InlineRichInput.tsx`
- Create: `web/src/features/resume/inlineRich.test.ts`
- Create: `web/src/features/resume/StructuredFormEditor.tsx`

**Interfaces:**
- Consumes: `shared/resumeBlocks.ts`, `web/src/features/resume/canvasEdit.ts` (`serializeEditableDomToMd`), `web/src/core/api/client.ts` (`api.ai`), `web/src/core/i18n.tsx`.
- Produces:
  - `SECTION_PRESETS: ReadonlyArray<SectionPreset>` (13 all-industry presets across Experience & Skill/Supplemental groups)
  - `createSectionFromPreset(presetId: string, customTitle?: string): ResumeSectionBlock`
  - `getFieldPlaceholders(sectionTitle: string): { c0: string; c1: string; c2: string; c3: string }`
  - `parsePolishBlockReply(raw: string): { bullets: string[]; summary?: string }`
  - `InlineRichInput` component (single-line `contentEditable`, `isComposing` IME guard, plain-text paste strip, `B` bold toggle)
  - `StructuredFormEditor` component (`md`, `onMdChange`, `hasPhoto`, `photo`, `onUploadPhoto`, `onClearPhoto`, `onSwitchMode`, `onRequireLogin`)

- [ ] **Step 1: Write failing tests in `sectionPresets.test.ts` and `inlineRich.test.ts` (Review Focus #2 & #3)**
  - `sectionPresets.test.ts`: assert all 13 presets produce valid `ResumeSectionBlock`s that serialize & re-parse cleanly; assert `getFieldPlaceholders('教育背景')` / `('科研经历')` / `('法律执业')` return semantic placeholders; assert `parsePolishBlockReply` strips stray `##`/`:::`/code fences and splits `- ` bullets cleanly without touching entry headers.
  - `inlineRich.test.ts` (jsdom): assert `inlineMdToHtml('优化性能 **45%** 与 `React`')` renders `<strong>45%</strong>` and `<code>React</code>`, round-trips via `serializeEditableDomToMd` back to `'优化性能 **45%** 与 \`React\`'`, and `sanitizePastedPlainText('<script>alert(1)</script>提升 30%\n第二行')` collapses to clean safe single-line text without HTML tags!
  Run: `npx vitest run web/src/features/resume/sectionPresets.test.ts web/src/features/resume/inlineRich.test.ts`
  Expected: FAIL.

- [ ] **Step 2: Implement `sectionPresets.ts`, `InlineRichInput.tsx`, and `StructuredFormEditor.tsx`**
  Ensure zero `shadow-*`/`box-shadow`, mandatory `type="button"`, WCAG 2.2 AA Light/Dark contrast, top sticky section jump bar, collapsible Header card (with structured ContactItems + icon picker + avatar bar), collapsible Multi-Entry cards (`1列 | 2列 | 3列` + 4-col support, badge pills, reorder/duplicate/delete, inline `<InlineRichInput>` bullets, card-level `✨ AI 帮我润色这段` with preview & `采纳替换这段` / `放弃`), List cards (`单列清单 | 两列并排`), Text cards, Editable Table cards, and bottom 13-module `+ 添加新模块` picker!

- [ ] **Step 3: Run tests & typecheck**
  Run: `npm run typecheck; npx vitest run web/src/features/resume/sectionPresets.test.ts web/src/features/resume/inlineRich.test.ts`
  Expected: PASS.

- [ ] **Step 4: Commit**
  `git commit -m "feat(editor): build syntax-free StructuredFormEditor, InlineRichInput, and 13 industry section presets"`

---

### Task 6: Default Form Mode, Progressive Disclosure Studio, Simplified Inspector & i18n Sync

**Files:**
- Create: `web/src/features/resume/studioMode.ts`, `web/src/features/resume/studioMode.test.ts`
- Modify: `web/src/core/i18n.tsx`
- Modify: `web/src/features/resume/EditorToolbar.tsx`
- Modify: `web/src/features/resume/InspectorPanel.tsx`
- Modify: `web/src/features/resume/EditorPage.tsx`

**Interfaces:**
- Consumes: `StructuredFormEditor.tsx`, `shared/resumeBlocks.ts`.
- Produces: `StudioEditMode = 'form' | 'canvas' | 'md' | 'source'`, `readSavedStudioMode()` (default `'form'`), `saveStudioMode(mode)`, read-only text `PreviewPane` when `editMode === 'form'`.

- [ ] **Step 1: Write failing tests in `studioMode.test.ts` (Review Focus #4)**
  Assert `resolveInitialStudioMode(null)` returns `'form'`, respects valid saved `'source' | 'md' | 'canvas' | 'form'`, ignores garbage stored values, and `isProMode('source' | 'md') === true` while `isProMode('form' | 'canvas') === false`. Also verify `i18n.test.ts` passes after adding all new EN/ZH keys!
  Run: `npx vitest run web/src/features/resume/studioMode.test.ts`
  Expected: FAIL.

- [ ] **Step 2: Implement `studioMode.ts`, expand `web/src/core/i18n.tsx`, and wire `EditorToolbar.tsx`, `InspectorPanel.tsx`, and `EditorPage.tsx`**
  - `EditorToolbar.tsx`: center primary tabs **`填表编辑` | `画布直改`**, compact **`专业模式 ▾`** dropdown (`标准 Markdown` / `原始源码` / `分屏预览` / `经历复用母库`), zero jargon.
  - `EditorPage.tsx`: default `'form'` (from `readSavedStudioMode()`), default `libOpen = false` in `'form'` mode so form + preview breathe cleanly, pass `onCanvasMdChange={editMode === 'form' ? undefined : handleCanvasMdChange}` so right-hand preview is clean read-only text in `'form'` mode (with zoom + avatar drag intact), track `formExternalRev` to cleanly re-hydrate `StructuredFormEditor` only on external `md` mutations (mode switch, undo/redo, AI drawer apply, Master recompose, version restore, `/live` poll), and upgrade mobile bar to `填表 | 预览 | 更多`.
  - `InspectorPanel.tsx`: rename tabs to `排版外观` | `投递体检`, keep 5 everyday settings visible by default, tuck `A4 / US Letter` + `欧美无照片 ATS 模式` inside collapsible **「海外与高级设置 ▸」** (auto-expanded when `curPaperSize === 'letter' || Boolean(opts.atsBlind)`).

- [ ] **Step 3: Run tests & typecheck**
  Run: `npm run typecheck; npx vitest run web/src/features/resume/studioMode.test.ts web/src/core/i18n.test.ts; npx biome lint --diagnostic-level=error .`
  Expected: PASS, 0 lint errors.

- [ ] **Step 4: Commit**
  `git commit -m "feat(studio): default to beginner StructuredFormEditor with progressive pro mode and simplified inspector"`

---

### Task 7: Mainstream Landing Page, Simplified Workspace Topbar & Global Jargon Scrub

**Files:**
- Modify: `web/src/features/landing/Landing.tsx`
- Modify: `web/src/App.tsx`
- Modify: `web/src/features/account/AccountPage.tsx`
- Modify: `web/src/components/CommandPalette.tsx`
- Modify: `web/index.html`
- Modify: `shared/brand.ts`
- Modify: `web/src/design-system/designSystem.test.ts`

**Interfaces:**
- Consumes: `QuickImportButton.tsx`, `useI18n()`, `SORTED_CATALOG_ENTRIES`.
- Produces: Mainstream 4-section Landing (interactive mini form-card → live A4 preview, 3 user-persona cards, cross-industry 8 featured templates, single-line developer footer bar → `/account#agent`), simplified 3-tab + `更多工具 ▾` workspace topbar in `App.tsx`, and jargon-free public copy.

- [ ] **Step 1: Add copy-hygiene guard test in `web/src/design-system/designSystem.test.ts`**
  Assert `Landing.tsx`, `web/index.html`, and `shared/brand.ts` contain ZERO occurrences of `MCP v3`, `27 工具`, `27 Tools`, `Streamable HTTP`, `CodeMirror`, or `语义胶囊`.
  Run: `npx vitest run web/src/design-system/designSystem.test.ts`
  Expected: FAIL (current `Landing.tsx` contains those terms).

- [ ] **Step 2: Overhaul `Landing.tsx`, simplify `App.tsx` topbar, add `#agent` scroll in `AccountPage.tsx`, and scrub `CommandPalette.tsx`, `web/index.html`, `shared/brand.ts`**
  - `Landing.tsx`: 4 crisp mainstream sections + interactive "左填表加减段/切列数/换色 → 右成稿" demo + cross-industry 8 featured templates (`fg_25_cn_campus_pro`, `fg_26_cn_tech_senior`, `fg_37_cn_mechanical_eng`, `fg_40_cn_grad_reexam`, `fg_42_cn_accounting_cpa`, `fg_44_cn_media_pr`, `fg_45_cn_medical_nurse`, `fg_01_ivy_classic`) + 1-line developer bar at bottom linking to `/account#agent`.
  - `App.tsx`: primary nav `模板中心` / `我的简历` / `投递记录` + `更多工具 ▾` (`经历复用母库` / `社区与面经` / `公开简历广场`); mobile 4-tab bar `模板 / 简历 / 投递 / 更多`.
  - `AccountPage.tsx`: update `114 套` -> `160 套`, add `id="agent"` + smooth scroll on `#agent` hash.

- [ ] **Step 3: Run tests & typecheck**
  Run: `npm run typecheck; npx vitest run web/src/design-system/designSystem.test.ts web/src/core/i18n.test.ts web/src/components/CommandPalette.test.ts; npx biome lint --diagnostic-level=error .`
  Expected: PASS.

- [ ] **Step 4: Commit**
  `git commit -m "feat(landing): declutter landing page and workspace nav for mainstream all-industry users"`

---

### Task 8: Full Quality Gate, Whole-Branch Senior Code Review & Dual Production Deploy

**Files:**
- Verify all changes across `shared/`, `functions/`, `web/`, `public/`, `scripts/`, `services/renderer/`.

- [ ] **Step 1: Run full quality gate & production build**
  Run: `node services/renderer/scripts/stage-assets.mjs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run gate; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build`
  Expected: Biome 0 errors, `tsc --noEmit` 0 errors, ALL Vitest suites PASS (including 160/160 block round-trip & 0-raw invariant), `verify-render.mjs` `identical=160 improved=0 regression=0`, Vite build clean.

- [ ] **Step 2: Dispatch fresh `research` subagent for whole-branch code review**
  Review entire branch diff against the spec and all 5 Review Focus items. Fix any Critical/Important findings with TDD RED→GREEN in one pass, re-run `npm run gate` & `npm run build`, commit fixes, and clean temporary ledger.

- [ ] **Step 3: Push `main` and deploy BOTH `cvkit-render` Worker & `cvkit` Cloudflare Pages**
  Run Wrangler deploy for `services/renderer` (staging 160 skins) and `cvkit` Pages (`CLOUDFLARE_ACCOUNT_ID = 583090ace6fb9a02db3f2625487ed865`).

---

### Task 9: Live Multi-Device Production Acceptance (`https://codecv.zalize.com`)

- [ ] **Step 1: Dispatch fresh `browser` subagent (`Model: "flash"`) across Desktop `1440×900` & Mobile `390×844`**
  Verify live on `https://codecv.zalize.com`:
  - Mainstream Landing `/` (zero `MCP v3`/`CodeMirror`/`27 Tools`, interactive form demo, 8 cross-industry templates, 1-line developer bar at bottom, instant `中/EN` toggle).
  - Template Center `/templates` (`160 / 160 套`, 6 industry tracks, quick scenario pills, crisp covers for `fg_37`–`fg_46`).
  - Default Studio Editor `/editor?tpl=fg_37_cn_mechanical_eng` & `/editor?tpl=22`: opens directly in `填表编辑` mode with ZERO raw `:::` or `icon:*` syntax visible; add a new experience entry, switch `2列 ↔ 3列`, reorder entries, add a new module from the 13-preset picker, verify live right-hand preview updates instantaneously; switch to `画布直改` & `专业模式 ▾ -> 原始源码` cleanly; verify simplified Inspector (`排版外观` | `投递体检` + collapsed `海外与高级设置`).
  - Mobile `390×844`: 0 horizontal overflow on `/`, `/templates`, and `/editor` (defaulting to `填表` view!).
  - 0 console errors, 0 broken images.
