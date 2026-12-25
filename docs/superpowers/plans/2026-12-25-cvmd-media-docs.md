# cvkit CVMD 1.0, R2 Media & Watermark System, Standard MD Alignment & Docs Center Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native execution chosen by user) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver our self-owned CVMD 1.0 resume Markdown specification across all 160 templates and editors, Cloudflare R2 same-origin short-link image hosting (`/i/<hex12>.<ext>`) wired end-to-end into Pages and `cvkit-render`, full custom inline-image & watermark layout controls plus avatar border/shadow, canvas-aligned Standard Markdown editing, MCP v3 28-tool parity, and a built-in 6-chapter `/docs` Help Center.

**Architecture:** Four cleanly staged slices where each slice compiles, passes unit tests, and commits independently: (1) R2 `cvkit-media` bucket + `POST /api/media` + `GET /i/:key` + `cvkit-render` R2 direct read + frontend `uploadImageToMedia`; (2) CVMD 1.0 single-stack parser (`shared/mth`) + 7-step shielded inline pipeline + `migrateLegacyCodeCvMd` + 160-seed/范文 migration + all secondary parsers/editors/MCP; (3) Avatar border/shadow + `paper_opts.images` 4-way isomorphic renderer + Canvas/Form/Inspector/Standard MD visual alignment + 28th MCP tool `resume_image_style`; (4) Built-in `/docs` 6-chapter Help Center + interactive icon wall + dual Skill sync + full gate, whole-branch adversarial review, production deploy, and live verification.

**Tech Stack:** TypeScript (ES2022), React 19, Vite 8 (Rolldown), Tailwind v4, Milkdown/ProseMirror, Hono on Cloudflare Pages Functions, Cloudflare R2 + D1 + KV, `cvkit-render` Puppeteer Worker, Vitest, Biome.

**Spec:** [docs/superpowers/specs/2026-12-25-cvmd-media-docs-design.md](file:///d:/yotal/Documents/Projects/international-products/cvkit/docs/superpowers/specs/2026-12-25-cvmd-media-docs-design.md)

## Global Constraints
- Figma Studio UI3 flat zero-shadow aesthetic on all cvkit UI chrome: ZERO `shadow-*`, ZERO `box-shadow`, ZERO `!important` in `tokens.css` / `index.css` / `buildPaperExtraCss` / SSR shells (user-configured avatar/image shadows apply ONLY inline on resume paper `<img>` elements).
- `useButtonType: "error"`, `noExplicitAny: "error"`, ES2022 target (no `Array.prototype.findLastIndex`), WCAG 2.2 AA Light & Dark contrast, ZERO secrets in git.
- Respect `designSystem.test.ts` copy gates: use `resolveBrandOrigin()`, keep protocol jargon (`MCP v3`, `27 工具`, `Streamable HTTP`, `CodeMirror`, `语义胶囊`) out of `Landing.tsx`, `web/index.html`, `shared/brand.ts`, `i18n.tsx`.
- Guest-first ("不登录也能用"): guests can upload images via `POST /api/media` (IP rate-limited 10/min), edit, watermark, and export without logging in.
- Windows PowerShell 5.1 syntax (`;` + `$LASTEXITCODE`, never `&&`/`||`), run full Vitest with `--maxWorkers=2`.

## Review Focus
1. **Cloud PDF / PNG & MCP `resume_inspect` with `/i/<key>` images**: `cvkit-render` MUST serve `/i/<key>` from its own R2 `MEDIA` binding rather than aborting with `blockedbyclient` or `failed`. (Pinned in Task 1 test.)
2. **Code spans, URLs, timestamps & tech identifiers vs CVMD inline syntax**: `` `x == y` ``, `org.apache:spark:3.5`, `user:profile:123`, `12:30:00`, `std::vector`, and `&& / \||` must NEVER be falsely converted into SVG icons, highlights, or multi-column splits. (Pinned in Task 2 test.)
3. **Milkdown round-trip escaping**: editing a line containing `[教育]{#d44c47}` or `==高亮==(#e7f3f8)` in `ContentEditor` or `surgical.ts` must NOT leak `\[` or `\==` into Markdown. (Pinned in Task 3 & Task 6 tests.)
4. **Form Editor image preservation & duplicate image deletion shift**: editing header/table/list/entries in `StructuredFormEditor` must NEVER delete or leak `![alt](/i/...)` images, and deleting occurrence #0 of a duplicated image must shift occurrence #1's `opts.images` config down cleanly without clobbering `29.json`'s school badge. (Pinned in Task 4 & Task 5 tests.)
5. **Four-way watermark stacking & opaque header banner safety**: `buildPaperExtraCss` emits the watermark stacking rule so Preview, Print PDF, Cloud PDF/PNG, and `/r/:id` all place `watermark` above white paper (`z-index: 0`) and behind text (`z-index: 1`) without blocking text selection or PDF copy. (Pinned in Task 4 test.)

---

### Task 1: Cloudflare R2 Bucket (`cvkit-media`), `POST /api/media`, `GET /i/:key` & `cvkit-render` R2 Direct Read
**Files:**
- Modify: `wrangler.toml`, `functions/cloudflare-env.d.ts`, `functions/api/_ctx.ts`, `functions/api/_routes/public.ts`, `functions/_paper.ts`, `functions/api/_mcpPatch.ts`, `web/src/core/api/client.ts`, `vite.config.ts`, `web/src/features/resume/useResumeExport.ts`
- Create: `functions/_media.ts`, `functions/i/[key].ts`, `functions/api/media.test.ts`
- Modify: `services/renderer/wrangler.jsonc`, `services/renderer/src/assets.ts`, `services/renderer/src/index.ts`, `services/renderer/src/assets.test.ts` (if present, else create)

**Interfaces:**
- Produces:
  - `validateImageBytes(bytes: Uint8Array): { ext: 'webp' | 'jpg' | 'png' | 'gif'; contentType: string } | null`
  - `storeMediaBuffer(bucket: R2Bucket, bytes: Uint8Array, meta: { scope: 'user' | 'guest'; userId?: string }): Promise<{ key: string; path: string; contentType: string; bytes: number }>`
  - `POST /api/media` (`multipart/form-data` or `{ dataUrl }`) -> `{ id, path, url, bytes, contentType }`
  - `GET /i/:key` -> binary R2 stream with `immutable`, `nosniff`, `CSP: default-src 'none'; sandbox`, `CORP: cross-origin`
  - `api.uploadMedia(file: File | Blob, filename?: string)` & `uploadImageFile(file: File, kind: 'avatar' | 'inline'): Promise<string>` (returns `/i/<hex12>.<ext>`, offline dev fallback to compressed data URL)
  - `sanitizePhotoDataUrl(photo?: string): string` (accepts `/i/<hex>.<ext>`, same-origin `/i/...`, `/images/...`, and legacy raster `data:image/...`)

- [ ] **Step 1**: Create R2 bucket `cvkit-media` via `wrangler r2 bucket create cvkit-media` and add `[[r2_buckets]]` binding `MEDIA` to `wrangler.toml` and `services/renderer/wrangler.jsonc`.
- [ ] **Step 2**: Write failing unit tests in `functions/api/media.test.ts` covering magic-byte validation (WebP/JPEG/PNG/GIF pass; SVG/HTML/fake-header/oversize >2MB rejected), SHA-256 12-char lowercase hex dedup, guest IP rate-limit (10/min), `GET /i/:key` security headers & invalid-key 404, and `services/renderer` `isAllowedAssetUrl` + R2 direct read for `/i/<key>`.
- [ ] **Step 3**: Implement `functions/_media.ts`, `POST /api/media` in `public.ts`, `functions/i/[key].ts`, `services/renderer/src/assets.ts` + `index.ts` R2 direct read, `sanitizePhotoDataUrl` / `sanitizeInlineImageSrc` / `client.ts` FormData fix / `vite.config.ts` `/i` proxy, and `uploadImageFile` (1400px WebP preserving alpha transparency) in `useResumeExport.ts`.
- [ ] **Step 4**: Run tests (`npx vitest run --maxWorkers=2 functions/api/media.test.ts`), deploy `services/renderer` (`cd services/renderer && npx wrangler deploy`), and commit.

---

### Task 2: CVMD 1.0 Single-Stack Parser (`shared/mth`) & `migrateLegacyCodeCvMd`
**Files:**
- Create: `shared/cvmdMigrate.ts`, `shared/mth/cvmd.test.ts`
- Modify: `shared/mth/icons.ts`, `shared/mth/utils/index.ts`, `shared/mth/lib/core/parseToHTML.ts`, `shared/mth/lib/core/parseText.ts`, `shared/mth/lib/core/parseImage.ts`, `shared/mth/lib/core/parseSuperLink.ts`, `shared/mth/lib/core/parseLayout.ts`, `shared/mth/render.ts`

**Interfaces:**
- Produces:
  - `ICON_NAME_SET: ReadonlySet<string>` and `ICON_GALLERY_ITEMS` in `shared/mth/icons.ts`
  - `parseSingleLineCols(line: string): { cols: string[]; widths?: Array<number | undefined>; aligns?: Array<ColumnAlign | undefined> } | null`
  - `migrateLegacyCodeCvMd(md: string): string` (O(1) fast-path no-op on CVMD 1.0 input)
  - `markdownToHTML(md, { sourceMap?: boolean })` emitting `data-md-line` & `data-md-flex-col` on single-line `||` items, unified stack for `::: header` / `::: main` / `::: cols` + `|||` + `:::`, 7-step code-shielded inline pipeline (`parseImage` non-greedy + no double `<p><p>`, non-greedy `parseSuperLink`, `==text==(#hex)`, `[text]{#hex}`, `**/*/~`, non-word-bounded `:icon:` whitelist).

- [ ] **Step 1**: Write failing tests in `shared/mth/cvmd.test.ts` exercising: single-line `||` (2/3/4 cols, `{68L 32R}`, `\||` escape, non-trigger on `#`/`-`/`1.`/`|`/`>`/code), nested `::: header` + `::: cols` + `|||` + `:::`, 7-step inline pipeline (`` `x == y` ``, `org.apache:spark:3.5`, `user:profile:123`, `12:30:00`, `[重点]{#d44c47} [link](https://a.com)`), `==text==(#e7f3f8)`, non-greedy multi-image line, and `migrateLegacyCodeCvMd` idempotency.
- [ ] **Step 2**: Implement `shared/mth/` upgrades & `shared/cvmdMigrate.ts`.
- [ ] **Step 3**: Run `npx vitest run --maxWorkers=2 shared/mth/` and confirm all pass; commit.

---

### Task 3: Migrate All 160 Templates + `seeds/ex/*.json` & Update All Consumers to CVMD 1.0
**Files:**
- Create: `scripts/migrate-seeds-cvmd.mjs`
- Modify: `public/seeds/tpl/*.json` (160 files), `public/seeds/ex/nurse.json`
- Modify: `shared/resumeBlocks.ts`, `shared/compose.ts`, `shared/resumeParse.ts`, `web/src/core/localStore.ts`, `web/src/core/mdImport.ts`, `web/src/core/serial/blocks.ts`, `web/src/core/serial/surgical.ts`, `web/src/features/resume/canvasEdit.ts`, `web/src/features/resume/canvasLayoutEdit.ts`, `web/src/features/resume/docxExport.ts`, `web/src/features/resume/atsAnalyzer.ts`, `web/src/features/resume/outline.ts`, `web/src/features/resume/insertSnippets.ts`, `web/src/features/resume/slashCommands.ts`, `web/src/features/resume/sectionPresets.ts`, `functions/api/_routes/resumes.ts`, `functions/api/_routes/ai.ts`, `functions/api/_live.ts`, `functions/api/_mcp.ts`, `functions/api/_mcpPatch.ts`, `functions/r/[id].ts`, `scripts/verify-render.mjs`
- Update tests: `web/src/features/resume/canvasEdit.test.ts`, `canvasLayoutEdit.test.ts`, `renderContract.test.ts`, `shared/resumeBlocks.test.ts`, `docxExport.test.ts`

**Interfaces:**
- Produces:
  - All 160 template seeds + `nurse.json` in pure CVMD 1.0 with 100% DOM parity verified before/after migration.
  - `canvasEdit.ts` & `canvasLayoutEdit.ts` supporting BOTH single-line `||` (`flexCol?: number`) and block `::: cols ... ||| ... :::`.
  - `shared/resumeBlocks.ts` preserving standalone non-avatar images across all 4 `pageEnvelope`s and 5 `SectionKind`s (`preservedImages`).
  - Cloud read paths (`resumes.ts`, `_live.ts`, `/r/:id`, `_mcp.ts`) applying O(1) `migrateLegacyCodeCvMd()` transparently.

- [ ] **Step 1**: Write `scripts/migrate-seeds-cvmd.mjs` with built-in before/after DOM structure parity check across all 160 templates + `nurse.json`; run it and verify 0 parity diffs.
- [ ] **Step 2**: Update `shared/resumeBlocks.ts` (CVMD 1.0 + `preservedImages`), `canvasEdit.ts`, `canvasLayoutEdit.ts`, `docxExport.ts`, `serial/blocks.ts`, `serial/surgical.ts` (unescape `\[text]{#hex}` & `\==text==`), `insertSnippets.ts`, `slashCommands.ts`, `atsAnalyzer.ts`, `outline.ts`, `ai.ts`, `localStore.ts`, `mdImport.ts`, cloud read paths.
- [ ] **Step 3**: Run full unit test suite (`npx vitest run --config vitest.config.ts --maxWorkers=2`) and verify all 40+ test files pass; commit.

---

### Task 4: Avatar Border/Shadow & Isomorphic Inline-Image / Watermark Rendering Engine
**Files:**
- Modify: `web/src/features/resume/imageMarkdown.ts`, `web/src/features/resume/renderContract.ts`, `web/src/features/resume/paperOpts.ts`, `shared/schemas.ts`, `web/src/features/resume/useResumeExport.ts`, `functions/api/_mcp.ts`, `functions/api/_mcpPatch.ts`
- Create: `web/src/features/resume/imageLayout.test.ts`

**Interfaces:**
- Produces:
  - `enumerateInlineImages(md: string): EnumeratedInlineImage[]` & `canonicalImageKey(src: string, occurrence: number): string` & `shiftImageConfigsOnDelete(images, src, deletedOcc)` & `migrateImageConfigKey(images, oldKey, newKey)`
  - `AvatarConfig` extended with `borderWidth`, `borderColor`, `shadow`
  - `InlineImageConfig` & `PaperOptions.images` (max 24 entries; `paper_opts` Zod cap `24_000`)
  - `applyInlineImagesToPaper(paper, seed, opts)` called inside `createResumePaper` & `PreviewPane`
  - `buildPaperExtraCss(opts)` emitting 4-way isomorphic watermark stacking CSS when any watermark exists
  - `exportMarkdown` & MCP `resume_export(format='md')` expanding `/i/<key>` -> `${origin}/i/<key>`
  - MCP `resume_style_set` (expanded), `resume_avatar_set` (R2 auto-upload + border/shadow), `resume_image_insert` (R2 auto-upload + initial layout), and 28th MCP tool `resume_image_style`.

- [ ] **Step 1**: Write failing tests in `web/src/features/resume/imageLayout.test.ts` covering avatar border/shadow (`accent` -> `var(--markdown-primary-bg-color)`), inline default 160px without clobbering `/images/school-badge-placeholder.svg`, `left`/`center`/`right` align, `floating` + `watermark` stacking CSS in `buildPaperExtraCss` & `buildPrintHtml`, duplicate image key shifting on delete, and `.md` export absolute URL rewriting.
- [ ] **Step 2**: Implement all contracts in `imageMarkdown.ts`, `renderContract.ts`, `paperOpts.ts`, `schemas.ts`, `useResumeExport.ts`, `_mcp.ts`, `_mcpPatch.ts`.
- [ ] **Step 3**: Run tests (`npx vitest run --maxWorkers=2 web/src/features/resume/imageLayout.test.ts web/src/features/resume/renderContract.test.ts functions/api/mcp_v3.test.ts`); commit.

---

### Task 5: Editor UI Integration — Canvas Drag/Resize/Watermark, Form Editor Image Cards & Inspector Controls
**Files:**
- Modify: `web/src/features/resume/PreviewPane.tsx`, `web/src/features/resume/InspectorPanel.tsx`, `web/src/features/resume/StructuredFormEditor.tsx`, `web/src/features/resume/EditorPage.tsx`

**Interfaces:**
- Consumes: `uploadImageFile`, `enumerateInlineImages`, `canonicalImageKey`, `shiftImageConfigsOnDelete`, `migrateImageConfigKey`, `InlineImageConfig`, `AvatarConfig` from Tasks 1 & 4.
- Produces:
  - `PreviewPane.tsx`: single-line `data-md-flex-col` direct canvas editing + `Tab` column jump; full inline/floating/watermark image selection, drag-to-move (inline -> floating automatically), drag-corner resize with live `W × H px` HUD, quick bar (`左/中/右`, `正文/浮动/水印`, opacity, replace, delete), and `editingWatermarkKey` mode so users can drag watermarks cleanly without blocking text edits.
  - `StructuredFormEditor.tsx`: dedicated 「正文插图与水印」 card displaying thumbnail, real pixel `W × H px`, width slider, align, layer (`inline`/`floating`/`watermark`), opacity, replace, delete, and `+ 插入图片`.
  - `InspectorPanel.tsx`: Avatar border width/color/shadow controls + full inline-images accordion manager + preserve `opts.images` on style reset.
  - `EditorPage.tsx`: R2 upload for both avatar & inline images (with explicit `width: 160` default on insert, preserving config on replace, shifting keys on delete, preserving avatar border/shadow on template switch), plus `? 指南` button linking to `/docs/cvmd-syntax`.

- [ ] **Step 1**: Wire `EditorPage.tsx` upload & `opts.images` state helpers (`handleInsertImage`, `handleReplaceInlineImage`, `handleRemoveInlineImage`, `handleUpdateImageConfig`, `handleTemplateChange`).
- [ ] **Step 2**: Upgrade `PreviewPane.tsx` for `flexCol` direct editing + full inline/floating/watermark image drag/resize/toolbar.
- [ ] **Step 3**: Add avatar border/shadow + inline-image panel to `InspectorPanel.tsx` and 「正文插图与水印」 card to `StructuredFormEditor.tsx`.
- [ ] **Step 4**: Run `npm run typecheck` and `npx vitest run --maxWorkers=2 web/src/features/resume/`; commit.

---

### Task 6: Standard Markdown Mode (`ContentEditor.tsx`) Canvas-Aligned Visual Overhaul
**Files:**
- Modify: `web/src/features/resume/ContentEditor.tsx`, `web/src/features/resume/ContentEditor.test.ts`

**Interfaces:**
- Consumes: CVMD 1.0 (`||`, `{68L 32R}`, `::: cols`, `::: header`, `:icon:`, `==text==`, `[text]{#hex}`), `opts.images`, `onUpdateImageConfig`, `onReplaceInlineImage`, `onRemoveInlineImage`.
- Produces:
  - Obsidian Live Preview `:icon:` inline SVG decoration (shows crisp SVG when caret outside; expands `:name:` when caret enters).
  - Minimal subtle header/main divider frames replacing jarring purple pills.
  - Unified proportional `cvcols` cards for BOTH single-line `||` and block `::: cols` (serializing back cleanly to 1-line `||` or block `::: cols`).
  - Custom ProseMirror `image` NodeView showing real width, alignment (`left/center/right`), opacity, floating/watermark badge, and inline control bar (`−/W/+`, `左/中/右`, `正文/浮动/水印`, `上移/下移`, `替换`, `删除`), refreshed in-place via plugin meta transactions.
  - Paper-aligned typography sheet (`max-w-[760px]`) and Remark unescape in `unwrapDirectives()`.

- [ ] **Step 1**: Write tests in `ContentEditor.test.ts` covering CVMD 1.0 `wrapDirectives` / `unwrapDirectives` / `writebackStandardMd` (single-line `||` round-trip, `{68L 32R}`, `::: header`, `[教育]{#d44c47}` & `==高亮==(#e7f3f8)` unescaping, `::: cols` with avatar preserved).
- [ ] **Step 2**: Implement `ContentEditor.tsx` overhaul and wire `opts.images` / image callbacks from `EditorPage.tsx`.
- [ ] **Step 3**: Run `npx vitest run --maxWorkers=2 web/src/features/resume/ContentEditor.test.ts` & `npm run typecheck`; commit.

---

### Task 7: Official Built-in Help Center (`/docs`) & Dual Skill Synchronization
**Files:**
- Create: `web/src/features/docs/docsContent.ts`, `web/src/features/docs/DocsPage.tsx`, `web/src/features/docs/docs.test.ts`
- Modify: `web/src/core/router.ts`, `web/src/core/i18n.tsx`, `web/src/App.tsx`, `web/src/components/CommandPalette.tsx`, `web/src/features/landing/Landing.tsx`, `web/src/features/account/AgentIntegrationHub.tsx`, `functions/_seo/render.ts`, `functions/_seo/data.ts`, `functions/sitemap.xml.ts`
- Modify (keep byte-identical): `.agents/skills/cvkit/SKILL.md`, `.agents/skills/cvkit/references/syntax.md`, `public/skills/cvkit/SKILL.md`, `public/skills/cvkit/references/syntax.md`

**Interfaces:**
- Produces:
  - SPA routes `/docs` and `/docs/:slug` (`quick-start`, `cvmd-syntax`, `layout-media`, `mcp-setup`, `agent-records`, `agent-control`) with left sidebar TOC, search filter, 1-click copyable code & Agent prompt cards, interactive SVG icon showcase wall (copy `:name:` on click), and Light/Dark Figma UI3 flat styling.
  - Navigation links in `App.tsx`, `Landing.tsx`, `EditorPage.tsx`, `AgentIntegrationHub.tsx`, `CommandPalette.tsx`, `functions/_seo/render.ts`, `sitemap.xml.ts`.
  - Byte-identical `.agents/skills/cvkit/` and `public/skills/cvkit/` verified by test; stale "114 套" references updated to "160 套".

- [ ] **Step 1**: Write `web/src/features/docs/docs.test.ts` asserting all 6 chapters exist, every route slug parses in `router.ts`, `.agents/skills/cvkit/*` === `public/skills/cvkit/*`, and no forbidden copy leaks into Landing/brand/i18n.
- [ ] **Step 2**: Build `docsContent.ts`, `DocsPage.tsx`, router & navigation integration, sitemap update, and update both Skill directories.
- [ ] **Step 3**: Run `npx vitest run --maxWorkers=2 web/src/features/docs/docs.test.ts web/src/design-system/designSystem.test.ts web/src/core/router.test.ts`; commit.

---

### Task 8: Full Verification Gate, Whole-Branch Adversarial Review, Production Deploy & Live Verification
- [ ] **Step 1**: Run `npm run lint`, `npm run typecheck`, `npx vitest run --config vitest.config.ts --maxWorkers=2`, `npm run build` — fix any errors.
- [ ] **Step 2**: Dispatch fresh whole-branch adversarial reviewer (`research` subagent) against baseline commit `4c363ab` and fix all Critical/Important findings.
- [ ] **Step 3**: Deploy `cvkit-render` (if updated again) and deploy main `cvkit` Cloudflare Pages (`wrangler pages deploy dist --project-name cvkit --branch main`), push to `origin/main`.
- [ ] **Step 4**: Verify live production endpoints (`https://codecv.zalize.com/api/health`, `/docs`, `/i/` upload/fetch smoke check, and browser UI audit if Hub browser host is available).
