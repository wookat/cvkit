# Tri-Mode Editable Studio & Live A4 Canvas WYSIWYG Design

**Date:** 2026-12-24  
**Status:** Approved (Approach A — Line-Mapped Live Canvas Editing)  
**Scope:** Real-time continuous canvas zoom (`Ctrl/Cmd + wheel` / trackpad pinch + floating zoom HUD), three unified editable views (Raw Source / Standard Markdown / Full Resume Canvas WYSIWYG), and direct in-place text editing on all 114 resume skins.

---

## 1. Goals & Non-Goals

### Goals
1. **Real-Time Continuous Canvas Zoom**: `Ctrl/Cmd + mouse wheel` and trackpad pinch-to-zoom smoothly scale the A4 resume preview between `30%` and `200%` in real time, paired with a 1:1 screen-crisp floating Figma zoom HUD (`-` / `%` / `+` / `自适应`) and shortcuts (`Ctrl/Cmd + = / - / 0`).
2. **Three Editable Modes over One Markdown Truth**:
   - **Mode 1 · 原始源码 (`source`)**: Raw Markdown text in CodeMirror 6 with crisp semantic syntax color highlighting (distinct tones for `#` headings, `**bold**`, `` `code` ``, `[link](url)`, `icon:xxx`, and muted `:::` directives), zero structural distortion.
   - **Mode 2 · 标准 MD (`md`)**: Upgraded Milkdown/ProseMirror standard Markdown WYSIWYG editor with clean typography, rich formatting bar, and human-friendly semantic divider pills replacing ugly `cvdir` code blocks for `::: headStart` / `::: start` / `::: end` directives (100% lossless round-trip).
   - **Mode 3 · 完整画布 (`canvas`)**: True Word/PDF-like direct editing directly on the 114-skin A4 resume canvas — click any heading, paragraph, bullet, blockquote, or table cell to edit in place with full skin CSS styling, floating inline format bubble (`B` / `I` / `</>` / `链接` / `高亮`), `Enter` to add a sibling line/bullet, `Backspace` on empty lines to remove, plus existing Figma avatar drag/resize/replace and inline image controls.
3. **Unified Top Bar**: Consolidate the previous two overlapping mode switches into `[ 原始源码 | 标准 MD | 完整画布 ]` + an optional `[ 分屏预览 ]` toggle (available in `原始源码` and `标准 MD` modes to preview & direct-edit the A4 canvas side-by-side).
4. **Zero Regression**: Preserve 100% `verify-render.mjs` (`114/114 identical`), 100% isomorphic cloud PDF/PNG & browser vector print HTML (stripping all editor attributes from `paperHTML()`), zero `shadow-*`, zero `!important`, and full Light/Dark WCAG AA contrast.

### Non-Goals
- Rewriting `shared/mth` into a full-document ProseMirror schema (Approach B — rejected due to 114-skin CSS coupling and export parity risk).
- Drag-and-drop cross-column restructuring of arbitrary `:::` layout blocks directly inside the A4 canvas (structural layout refactoring stays effortless in `原始源码` and `标准 MD`).

---

## 2. Approaches Considered

| Approach | Summary | Trade-off | Decision |
| :--- | :--- | :--- | :--- |
| **A (Selected): Line-Mapped Live Canvas Editing** | Opt-in `sourceMap: true` in `shared/mth` emits `data-md-line` (and `data-md-col` for tables) on editable blocks during preview only. Clicking edits in place via `contentEditable` styled by real skin CSS, then reverse-serializes the edited line back to Markdown preserving prefixes (`#`, `- `, `1. `, `> `), `icon:xxx`, `**bold**`, `!bg[]`, and `:::` directives. | Cross-directive multi-block selection stays in Source/MD modes; single/inline text, bullets, tables, headings, and additions/deletions work natively on all 114 skins with zero export divergence. | **Chosen** |
| **B: Full ProseMirror Skin Rewrite** | Re-implement all 114 template layout structures as ProseMirror nodes. | High coupling to legacy skin CSS selectors; breaks `114/114` export parity guarantee and inflates bundle complexity. | Rejected |

---

## 3. Architecture & Contracts

### 3.1 Opt-in Line Source Mapping (`shared/mth`)
- Extend `ITransformOptions` with optional `sourceMap?: boolean` and internal `lineMap?: number[]`.
- Default (`sourceMap` omitted/false): output HTML is **byte-for-byte unchanged** for SSR, cloud PDF/PNG, and `verify-render.mjs`.
- When `sourceMap: true`:
  - Top-level `markdownToHTML` constructs `lineMap = [0, 1, ..., len - 1]`.
  - `parseHeadLayout`, `parseMainLayout`, `parseLayout` track original 0-based line indices into sub-`lineMap` arrays so lines inside `::: headStart` / `::: start` retain exact top-level Markdown line numbers.
  - `parseTitle`, `parseNormalText`, `parseBlock`, `parseNoOrderList`, `parseOrderList`, and `parseTable` attach `data-md-line="<n>"` (and `data-md-col="<c>"` on `th`/`td`). For nested list items with child lists, `data-md-line` is placed on an inner `<span data-md-line="<n>">` wrapping only that item's own content so editing a parent bullet never mutates child lists.

### 3.2 Bidirectional DOM ↔ Markdown Line Codec (`web/src/features/resume/canvasEdit.ts`)
- `serializeEditableDomToMd(el: HTMLElement): string`: converts edited inline DOM back to cvkit Markdown (`<strong>` → `**`, `<i class="iconfont icon-X">` → `icon:X `, `<i>`/`<em>` → `*`, `<del>` → `~~`, `<code>` → `` ` ``, `<a href>` → `[text](href)`, `<span class="font-bg">` → `!bg[text](color)`, `<span style="color:...">` → `!c[text](color)`, `<img>` → `![alt](src)`), preserving `&nbsp;` spacing cleanly.
- `applyCanvasLineEdit(md, lineIdx, newInnerMd, colIdx?)`: replaces only the editable payload of `lines[lineIdx]` while preserving structural prefix (`# `, `  - `, `1. `, `> `) or table cell slot `colIdx`. Refuses to overwrite `:::` directive lines.
- `insertCanvasLineAfter(md, lineIdx, initialText?)`: inserts a matching sibling line after `lineIdx` (e.g., `- ` for unordered list, `N+1. ` for ordered list, plain line after heading/paragraph) and returns `{ md, nextLineIdx }`.
- `deleteCanvasEmptyLine(md, lineIdx)`: deletes an empty editable line (never a `:::` directive) and returns `{ md, focusLineIdx }`.

### 3.3 Live Canvas Editing & Real-Time Zoom (`PreviewPane.tsx`)
- `wheel` listener on canvas container (`passive: false`): intercepts `e.ctrlKey || e.metaKey`, adjusts `zoom` multiplicatively (`0.3`–`2.0`), exits `autoFitZoom`, and prevents browser page zoom.
- Floating 1:1 bottom-right Figma zoom HUD: `-`, percentage readout, `+`, `自适应` reset button.
- Interactive text editing (enabled when `onCanvasMdChange` is provided):
  - Injects minimal hover/focus CSS into ShadowRoot (only in interactive mode; never present in `paperHTML()`).
  - Click any `[data-md-line]` element (ignoring clicks on avatar/image overlays) to focus & edit in place (`contentEditable="true"`).
  - Floating 1:1 Format Bubble anchored above active text block with `加粗` / `斜体` / `代码` / `链接` / `高亮` / `回车新增一行` / `完成`.
  - `Enter` (non-Shift, non-IME composition): commits current line, inserts sibling line, and auto-focuses the newly created `[data-md-line]` on the next frame.
  - `Backspace` on empty line: deletes the line and focuses previous editable line.
  - `paperHTML()` clones `paperRef.current`, strips `data-md-line`, `data-md-col`, `contenteditable`, and `data-cv-editing` so exported print HTML remains 100% pure.

### 3.4 Raw Source Highlighting & Standard MD Upgrade
- `atelierCmTheme.ts`: add `@codemirror/language` `HighlightStyle` + subtle semantic syntax tokens (headings, bold, italic, inline code, links, muted directives) for Light & Dark themes.
- `ContentEditor.tsx`: replace raw `cvdir` code blocks with clean read-only semantic layout pills (`页眉区` / `多栏排版` / `分栏` / `多栏结束` / `正文区`), widen formatting toolbar (`H1` / `H2` / `H3` / `B` / `I` / `列表` / `分割线` / `插入图片`), and style as a clean readable Standard Markdown document.

### 3.5 Unified Tri-Mode Toolbar & Undo Stack (`EditorToolbar.tsx`, `EditorPage.tsx`)
- State model: `editMode: 'source' | 'md' | 'canvas'` + `splitPreview: boolean` (default `true` on desktop for `source`/`md`).
- Document-level undo/redo stack (`Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z`) active when editing directly on the A4 canvas.
