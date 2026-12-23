# Tri-Mode Editable Studio & Live A4 Canvas WYSIWYG Implementation Plan

> **For agentic workers:** Implementing via Native execution (approved by user). Follow TDD (RED -> GREEN) per task, keep commits clean, and run full `npm run gate` + real browser E2E verification before deployment.

**Goal:** Deliver real-time continuous canvas zoom, three unified editable modes (`原始源码` / `标准 MD` / `完整画布`) + optional `分屏预览`, and direct in-place A4 canvas editing across all 114 resume templates.

**Architecture:** Opt-in `sourceMap` line annotation in `shared/mth` (zero change to default export HTML) paired with a pure bidirectional DOM ↔ Markdown line codec (`canvasEdit.ts`), real-time `Ctrl/Cmd + wheel` zoom HUD in `PreviewPane.tsx`, semantic syntax highlighting in CodeMirror 6, semantic directive pills in Milkdown (`ContentEditor.tsx`), and a unified tri-mode toolbar with canvas undo/redo.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Base UI, CodeMirror 6 (`@codemirror/language`, `@lezer/highlight`), Milkdown / ProseMirror, Vitest + jsdom, Cloudflare Pages.

**Spec:** `docs/superpowers/specs/2026-12-24-tri-mode-live-canvas-editor-design.md`

## Global Constraints
- `npm run gate` (`biome lint`, `tsc --noEmit`, all Vitest suites, `verify-render.mjs` `identical=114 improved=0 regression=0`) MUST pass 100%.
- Zero `shadow-*` classes and zero `!important` in Tailwind/CSS UI code (Figma Studio UI3 flat tokens).
- `PreviewPane.paperHTML()` MUST emit pure HTML free of `data-md-line`, `data-md-col`, `contenteditable`, or editing state attributes.
- Never allow canvas editing to delete or corrupt `:::` layout directives or `icon:xxx` icons.

## Review Focus
1. **IME composition (`isComposing`)**: Pressing `Enter` while confirming Chinese Pinyin candidates in `contentEditable` MUST NOT trigger line splitting or premature commit.
2. **Iconfont & inline badge preservation**: Editing text next to `icon:vuejs`, `icon:bytedance`, `` `React` ``, or `!bg[标题](#ffdc63)` MUST round-trip those tokens losslessly.
3. **Nested list items**: Editing a parent `<li>` that has nested sub-bullets MUST NOT swallow or duplicate the nested `<ul>`.
4. **Zoom clamping & browser zoom suppression**: `Ctrl/Cmd + wheel` over the A4 canvas MUST prevent browser page zoom and clamp smoothly in `[0.3, 2.0]`, while regular wheel scrolling continues scrolling the canvas normally.
5. **Pure export HTML**: Vector print PDF (`paperHTML()`) and cloud PDF/PNG MUST stay 100% free of editor instrumentation attributes and preserve exact layout.

---

### Task 1: Opt-in Line Source Mapping in `shared/mth` & `canvasEdit.ts` Codec (TDD)
**Files:**
- Modify: `shared/mth/lib/core/parseToHTML.ts`, `parseTitle.ts`, `parseText.ts`, `parseBlock.ts`, `parseNoOrderList.ts`, `parseOrderList.ts`, `parseTable.ts`, `parseLayout.ts`, `parseHeadLayout.ts`, `parseMainLayout.ts`, `shared/mth/utils/index.ts`, `shared/mth/render.ts`
- Create: `web/src/features/resume/canvasEdit.ts`, `web/src/features/resume/canvasEdit.test.ts`

- [ ] Write failing tests in `web/src/features/resume/canvasEdit.test.ts` covering:
  - `convertResumeDOM(md, document, { sourceMap: true })` emits accurate 0-based `data-md-line` inside `::: headStart`, `::: start`, headings, bullets, nested bullets (`<span data-md-line>`), ordered lists, blockquotes, and tables (`data-md-col`), while default `convertResumeDOM(md)` emits ZERO `data-md-line` attributes.
  - `serializeEditableDomToMd` preserves `**bold**`, `*italic*`, `` `code` ``, `[link](url)`, `icon:vuejs `, `!bg[tag](#ff0)`, `!c[txt](#123)`, `![alt](src)`, and `&nbsp;`.
  - `applyCanvasLineEdit`, `insertCanvasLineAfter`, `deleteCanvasEmptyLine` preserve prefixes, table columns, and refuse to corrupt `:::` directive lines.
- [ ] Run Vitest (verify RED), implement opt-in `sourceMap` and `canvasEdit.ts`, re-run Vitest (verify GREEN).

### Task 2: Real-Time Canvas Zoom + Live In-Place Canvas Editing in `PreviewPane.tsx`
**Files:**
- Modify: `web/src/features/resume/PreviewPane.tsx`, `web/src/features/resume/renderContract.ts`

- [ ] Add `wheel` zoom (`Ctrl/Cmd + wheel` & trackpad pinch, `0.3`–`2.0`), floating 1:1 bottom-right Zoom HUD (`-` / `%` / `+` / `自适应`), and keyboard shortcuts (`Ctrl/Cmd + = / - / 0`).
- [ ] Implement direct in-place `contentEditable` editing on `[data-md-line]` blocks inside Shadow DOM with:
  - Subtle hover outline (`#0072E5/35`) and crisp active edit outline (`#0072E5`), IME composition guard, `Enter` to add sibling bullet/line, `Backspace` on empty line to remove, `Escape` to exit.
  - Floating 1:1 screen-crisp Format Bubble (`B`, `I`, `</>`, `链接`, `高亮`, `+ 换行`, `删行`, `完成`) positioned cleanly above the active block.
  - Clean HTML sanitizer in `paperHTML()` stripping all editor attributes before print export.

### Task 3: Raw Source Syntax Coloring & Upgraded Standard MD Editor (`ContentEditor.tsx`)
**Files:**
- Modify: `web/src/features/resume/atelierCmTheme.ts`, `web/src/features/resume/ContentEditor.tsx`, `web/src/design-system/primitives/Icon.tsx`

- [ ] Add rich Light/Dark syntax highlighting (`HighlightStyle`) to `atelierCmTheme.ts` so Mode 1 (`原始源码`) renders crisp color-coded raw Markdown.
- [ ] Upgrade `ContentEditor.tsx` (Mode 2 `标准 MD`): map `:::` directives into clean semantic divider pills (`页眉区` / `多栏排版` / `分栏` / `多栏结束` / `正文区`), expand rich formatting toolbar (`H1 / H2 / H3 / B / I / 列表 / 分割线 / 插入图片`), and polish Standard Markdown reading/editing typography.

### Task 4: Unified Tri-Mode Toolbar, Split Preview Toggle & Canvas Undo/Redo (`EditorToolbar.tsx`, `EditorPage.tsx`, `InspectorPanel.tsx`)
**Files:**
- Modify: `web/src/features/resume/EditorToolbar.tsx`, `web/src/features/resume/EditorPage.tsx`, `web/src/features/resume/InspectorPanel.tsx`

- [ ] Replace old `paneMode` + `mode` with unified `editMode: 'source' | 'md' | 'canvas'` + `splitPreview: boolean` toggle.
- [ ] Wire live canvas zoom callbacks (`onUserZoomChange`) and undo/redo history stack for canvas edits (`Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z`).
- [ ] Update Inspector zoom presets (`自适应 / 50% / 75% / 100% / 125%`) + live percentage readout.

### Task 5: Full Gate, Real Browser E2E Verification, Commit & Production Deploy
- [ ] Run `npm run gate` (`24+` test files, `114/114 identical`, Biome 0 errors, `tsc --noEmit` 0 errors) and `npm run build`.
- [ ] Verify locally and on live `https://codecv.zalize.com` with a real browser subagent across all 3 editable modes, `Ctrl + wheel` zoom, direct canvas text editing + `Enter` new bullet + bold formatting, and live PDF/PNG export.
