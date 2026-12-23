# cvkit Figma Studio UI3 Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (user previously selected Native execution) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace cvkit's hand-rolled Warm Paper Atelier UI layer with a zero-shadow Figma Studio UI3 design system powered by `@base-ui/react`, `lucide-react`, `react-resizable-panels`, `cmdk`, and `sonner`, and redesign every frontend page into a crisp, high-density creative workbench.

**Architecture:** Re-implement all 14+ primitives under `web/src/design-system/` on top of `@base-ui/react` headless primitives and `lucide-react` icons while preserving clean component ergonomics and upgrading `Feedback.tsx` to `sonner`. Replace global CSS tokens with WCAG 2.2 AA verified Figma Studio Light/Dark variables (zero `box-shadow`), add a lazy `⌘K` Command Palette (`cmdk`), upgrade the editor to a `react-resizable-panels` workspace with live Markdown AST outline + dedicated right `InspectorPanel`, and sweep every page (`Landing`, `TemplateGallery`, `ResumeList`, `ProgressPage`, `MasterManagerPage`, `AccountPage`, `CommunityPage`, `AdminPage`, `BuilderChat`).

**Tech Stack:** React 19, Vite 8, Tailwind CSS v4, `@base-ui/react`, `lucide-react`, `react-resizable-panels`, `cmdk`, `sonner`, CodeMirror 6, Vitest + jsdom, Biome.

**Spec:** `docs/superpowers/specs/2026-12-24-figma-studio-ui3-redesign-design.md`

## Global Constraints

- `npm` only (never pnpm/yarn/bun); sole production domain `https://codecv.zalize.com`; brand `cvkit`.
- Zero `!important` in `web/src/design-system/tokens.css` and `web/src/index.css`; strictly zero drop shadows (`--shadow-sm/md/lg: none`, no `shadow-[...]` utility classes in app chrome).
- WCAG 2.2 AA contrast verified in both Light (`:root`) and Dark (`html.cv-dark`): all text pairs `>= 4.5:1`, `--border-strong` vs `--surface-card` `>= 3.0:1`, primary CTA `#FFFFFF` on `#0072E5` `>= 4.5:1`.
- Zero regressions on `scripts/verify-render.mjs` (`114/114 identical, regression=0`); never alter `shared/mth/` or `public/skins/`.
- No external Google Fonts CDN; self-hosted fonts only; `npm run gate` (Biome 0 errors, `tsc --noEmit` 0 errors, Vitest pass, render verify) and `npm run build` must pass cleanly.
- Mobile `390×844` must have zero horizontal overflow (`scrollWidth <= innerWidth`) and full access to editor formatting controls.

## Review Focus

1. **Base UI `Dialog` / `Drawer` / `Popover` / `Menu` in jsdom & real browser**: stacked Drawer + Dialog must close only the topmost layer on Escape, restore focus to trigger, and keep body scroll clean. (Pinned in Task 2 `designSystem.test.ts`.)
2. **Dark mode focus rings & black swatch visibility**: tonal inputs must display crisp `--brand-ring` focus border in BOTH Light and Dark themes, and dark color swatches (`#18181B`) must carry `--swatch-ring` so they never vanish on `#262629`. (Pinned in Task 1 & Task 6 tests + Task 8 visual audit.)
3. **True A4 preview isolation inside dot-grid stage**: A4 resume paper must remain pure `#FFFFFF` (or `#FAFBFD` in dark) with `1px` crisp border (zero shadow) and never inherit Tailwind reset that removes bullets inside Shadow DOM. (Pinned in Task 6 + `verify-render.mjs`.)
4. **`react-resizable-panels` v4 collapse & narrow viewport safety**: resizing or toggling left/right studio rails on desktop must never squeeze CodeMirror or A4 preview below usable width, and `<1024px` must cleanly fall back to stacked/tabbed mobile workbench without panel crashes. (Pinned in Task 6 + Task 8 mobile audit.)
5. **Command Palette (`⌘K`) shortcut conflict safety**: pressing `⌘K` / `Ctrl+K` opens the palette without swallowing normal typing inside CodeMirror/inputs, and Esc cleanly closes it without closing an underlying modal. (Pinned in Task 3 unit test.)

---

### Task 1: Dependencies, Vite Chunking & Figma Studio UI3 Token Foundation

**Files:**
- Modify: `package.json`, `vite.config.ts`
- Modify: `web/src/design-system/tokens.css`, `web/src/index.css`
- Modify: `web/src/features/resume/atelierCmTheme.ts`
- Test: `web/src/design-system/designSystem.test.ts`

**Interfaces:**
- Produces: Figma Studio UI3 CSS custom properties (`--surface-canvas`, `--surface-dot`, `--surface-card`, `--surface-subtle`, `--surface-hover`, `--border-default`, `--border-strong`, `--swatch-ring`, `--ink-primary`, `--ink-secondary`, `--ink-muted`, `--action-primary-bg`, `--action-primary-hover`, `--action-primary-fg`, `--accent-fg`, `--accent-soft`, `--brand-ring`, `--comp-fg`, `--comp-soft`, `--shadow-sm/md/lg: none`) + `.canvas-stage` dot-grid utility class.

- [ ] **Step 1: Install frontend UI libraries via npm**

Run: `npm install @base-ui/react lucide-react react-resizable-panels cmdk sonner`
Expected: packages added to `package.json` cleanly; inspect installed `node_modules/react-resizable-panels` and `node_modules/@base-ui/react` `.d.ts` exports to confirm exact named imports.

- [ ] **Step 2: Update `web/src/design-system/designSystem.test.ts` token assertions first (TDD)**

Update the token test in `web/src/design-system/designSystem.test.ts` to assert:
- Zero `!important` in `tokens.css` and `index.css`.
- `--shadow-sm`, `--shadow-md`, `--shadow-lg` are strictly `none` in both `:root` and `html.cv-dark`.
- Light tokens match Figma Studio (`--surface-card: #FFFFFF`, `--surface-canvas: #EEF0F3`, `--action-primary-bg: #0072E5`, `--border-strong: #8E929E`) and Dark tokens match Figma Studio Dark (`--surface-card: #262629`, `--surface-canvas: #1A1A1D`, `--border-strong: #767682`).
- Every Light and Dark text/surface/CTA/accent/border contrast pair passes WCAG 2.2 AA (`>= 4.5:1` text, `>= 3.0:1` `--border-strong`).

- [ ] **Step 3: Run token test to confirm it fails against old Warm Paper Atelier tokens**

Run: `npx vitest run web/src/design-system/designSystem.test.ts`
Expected: FAIL on token value & zero-shadow assertions.

- [ ] **Step 4: Rewrite `tokens.css`, `index.css`, `atelierCmTheme.ts`, and add `vendor-ui` split in `vite.config.ts`**

- Replace Warm Paper Atelier palette in `web/src/design-system/tokens.css` with the exact Spec §3 Figma Studio UI3 Light & Dark tokens, `.canvas-stage` dot-grid helper, `*:focus-visible` electric blue ring, and `prefers-reduced-motion`.
- Strip all `box-shadow` and warm-card classes from `web/src/index.css`; keep `.re-render` / `.markdown-transform-html` isolated white paper rule and `.no-scrollbar`.
- Update `web/src/features/resume/atelierCmTheme.ts` to clean Figma neutral surfaces, electric blue cursor/selection, and soft active-line highlight.
- Add `{ name: 'vendor-ui', test: /node_modules[\\/](@base-ui|lucide-react|react-resizable-panels|sonner|cmdk)[\\/]/, priority: 22 }` to `vite.config.ts`.

- [ ] **Step 5: Run Vitest token test and commit**

Run: `npx vitest run web/src/design-system/designSystem.test.ts`
Expected: PASS.
Commit: `feat(design-system): install Base UI stack and establish zero-shadow Figma UI3 tokens`

---

### Task 2: Rebuild All Design System Primitives on `@base-ui/react`, `lucide-react` & `sonner`

**Files:**
- Modify: `web/src/design-system/primitives/Icon.tsx`, `Button.tsx`, `Badge.tsx`, `Card.tsx`, `Alert.tsx`, `Field.tsx`, `EmptyState.tsx`, `Skeleton.tsx`, `Dialog.tsx`, `Drawer.tsx`, `Popover.tsx`, `Tabs.tsx`
- Create: `web/src/design-system/primitives/StudioControls.tsx` (`Switch`, `Slider`, `SwatchPicker`, `BrandMark`)
- Delete: `web/src/design-system/primitives/focusTrap.ts`
- Modify: `web/src/design-system/index.ts`, `web/src/components/Feedback.tsx`
- Test: `web/src/design-system/designSystem.test.ts`

**Interfaces:**
- Consumes: Task 1 Figma UI3 tokens, `@base-ui/react/*`, `lucide-react`, `sonner`.
- Produces: Backwards-compatible exports for all 14 existing primitives plus new `Switch`, `Slider`, `SwatchPicker`, `BrandMark`, and `BadgeTone` supporting `'neutral' | 'accent' | 'component' | 'success' | 'warning' | 'danger'`.

- [ ] **Step 1: Expand `designSystem.test.ts` with tests for Base UI primitives & `Switch` / `SwatchPicker`**

Add assertions verifying:
- `Button` defaults `type="button"`, `aria-busy="true"` when loading, and zero shadow classes.
- `Dialog` (Base UI `Dialog.Root`) renders `role="dialog"`, accessible title linkage, closes on Escape, and restores focus.
- Stacked `Drawer` + `Dialog` closes only topmost on Escape.
- `Tabs` (Base UI `Tabs.Root`) switches selection & DOM focus on `ArrowRight`.
- `Switch` (`@base-ui/react/switch`) toggles `aria-checked` on click and keyboard Space.

- [ ] **Step 2: Replace `Icon.tsx` with `lucide-react` and rebuild flat tonal `Button`, `Badge`, `Card`, `Alert`, `Field`, `EmptyState`, `Skeleton`**

- Map every existing `IconName` (plus new `command`, `panel-left`, `panel-right`, `diamond`, `zoom-in`, `zoom-out`, `maximize`) to `lucide-react` components with unified `strokeWidth={1.65}`.
- Style `Button` (heights: `sm: h-7 (28px)`, `md: h-8 (32px)`, `lg: h-10 (38px)`), `Input`/`Select`/`Textarea` (tonal `#F4F4F6`/`#323236` filled background, transparent default border, crisp `1.5px` `--brand-ring` focus border in Light & Dark), `Card` (zero shadow, clean `1px` `--border-default` or tonal surface), `Badge` (flat semantic fills including `'component'` purple).

- [ ] **Step 3: Rebuild `Dialog.tsx`, `Drawer.tsx`, `Popover.tsx` (`Popover` + `DropdownMenu`), and `Tabs.tsx` on `@base-ui/react`, create `StudioControls.tsx`, delete `focusTrap.ts`**

- Implement `Dialog` and `Drawer` using `@base-ui/react/dialog` (`Root`, `Portal`, `Backdrop`, `Popup`, `Title`, `Description`), flat zero-shadow panels with `1px` crisp `--border-default` border.
- Implement `Popover` using `@base-ui/react/popover` and `DropdownMenu` using `@base-ui/react/menu` (with mobile-safe positioning and zero drop shadows).
- Implement `Tabs` using `@base-ui/react/tabs` in Figma UI3 segmented tonal track style (`bg-[var(--surface-subtle)] p-0.5 rounded-[7px]`).
- Create `StudioControls.tsx` exporting `Switch` (`@base-ui/react/switch`), `Slider` (`@base-ui/react/slider`), `SwatchPicker` (explicit `var(--swatch-ring)` border on every swatch), and `BrandMark` (4-tile geometric mark).
- Upgrade `web/src/components/Feedback.tsx` to render `<Toaster>` from `sonner` with flat zero-shadow CSS variables while preserving `useFeedback().toast/confirm/prompt` signatures.

- [ ] **Step 4: Run Vitest + typecheck + Biome lint and commit**

Run: `npx vitest run web/src/design-system/designSystem.test.ts; npm run typecheck; npm run lint`
Expected: 100% PASS, 0 errors.
Commit: `feat(design-system): rebuild UI primitives on Base UI, lucide-react, and sonner`

---

### Task 3: 48px Figma Studio App Shell & Lazy `⌘K` Command Palette

**Files:**
- Create: `web/src/components/CommandPalette.tsx`, `web/src/components/CommandPalette.test.tsx`
- Modify: `web/src/App.tsx`

**Interfaces:**
- Consumes: Task 2 `BrandMark`, `Button`, `IconButton`, `DropdownMenu`, `Dialog`, `Icon`, `cmdk`, `CATALOG_MAP`.
- Produces: `CommandPalette({ open, onClose, onNavigate, onPickTemplate, onToggleDark, dark })` lazy-loaded on `⌘K` / `Ctrl+K` or header search button click.

- [ ] **Step 1: Write unit test `web/src/components/CommandPalette.test.tsx`**

Verify:
- Renders navigation commands (`模板中心`, `我的简历`, `大简历母库`, `投递进度`) and theme toggle when `open=true`.
- Typing filters template entries from `CATALOG_MAP` and selecting one invokes `onPickTemplate(id)` and `onClose()`.

- [ ] **Step 2: Implement `CommandPalette.tsx` (`cmdk` inside flat Base UI `Dialog`)**

Flat zero-shadow command modal (`520px` wide, `1px` `--border-default`), tonal search input, keyboard arrow navigation, groups for「页面导航」「快速操作」「精选模板（114 套检索）」。

- [ ] **Step 3: Redesign `web/src/App.tsx` into 48px Figma Studio Shell**

- `48px` sticky flat top bar (`bg-[var(--surface-card)] border-b border-[var(--border-default)]`, zero blur/shadow): `BrandMark` + `cvkit`, 4 core tabs (`28px` active `--accent-soft` / `--accent-fg`), `发现` Base UI dropdown, right-side `搜索 ⌘K` tonal trigger button, `继续编辑`, `深色/浅色` toggle, flat account capsule.
- Global `keydown` listener for `(metaKey || ctrlKey) && key.toLowerCase() === 'k'` toggling lazy `CommandPalette`.
- Clean flat `<1024px` 56px mobile bottom navigation bar (`border-t border-[var(--border-default)]`, zero shadow).

- [ ] **Step 4: Run tests, typecheck & lint, then commit**

Run: `npx vitest run web/src/components/CommandPalette.test.tsx; npm run typecheck; npm run lint`
Expected: PASS, 0 errors.
Commit: `feat(shell): adopt 48px flat Figma Studio shell and lazy Cmd+K command palette`

---

### Task 4: Landing Page Redesign (Figma Creative Studio)

**Files:**
- Modify: `web/src/features/landing/Landing.tsx`

**Interfaces:**
- Consumes: Task 2 `BrandMark`, `Button`, `Icon`, `Switch`, `SwatchPicker`, `CATALOG_MAP`, `coverHref`.
- Produces: `Landing({ onEnter, onPickTemplate, onLogin })` matching verified V3.1 Figma Landing design.

- [ ] **Step 1: Redesign `web/src/features/landing/Landing.tsx`**

- Clean `48px` flat marketing header (no workbench leakage): `BrandMark` + `cvkit`, `简历广场`, theme toggle, `登录`, `免费打开工作台` (`arrow-right` icon).
- Two-line Hero with dedicated `mt-5` spacing isolating the Figma Blue Selection Frame (`Frame · A4 像素级排版` tag + 4 `6×6` corner handles around `每一份精准简历`) — zero text collision in Light & Dark.
- Interactive Dot-Grid Studio Showcase (`.canvas-stage`): left compact `母库组件勾选` live switches, center crisp `aspect-[210/297]` A4 preview responding live to toggles & swatches, right compact `实时排版面板` with live `SwatchPicker` and CTA into workbench.
- 4 flat tonal capability tiles with crisp `1.65px` `lucide-react` icons in semantic color badges (blue / purple / green / coral).
- 8-template flat tonal-stage preview gallery (`4 cols` on desktop, `aspect-[210/297]` static WebP covers, zero drop shadows, blue hover frame) + clean minimal SEO footer preserving all `/jianli/*` links.

- [ ] **Step 2: Verify typecheck + lint and commit**

Run: `npm run typecheck; npm run lint`
Expected: 0 errors.
Commit: `feat(landing): redesign Landing with Figma studio showcase and zero-shadow craft`

---

### Task 5: Template Community Redesign (`TemplateGallery.tsx`)

**Files:**
- Modify: `web/src/features/templates/TemplateGallery.tsx`

**Interfaces:**
- Consumes: Task 2 `Dialog`, `Badge`, `Button`, `Icon`, `EmptyState`, `Skeleton`, `TAXONOMY_GROUPS`.
- Produces: Figma Community-inspired flat 4-column tonal stage gallery + flat split-pane preview Dialog.

- [ ] **Step 1: Refactor `web/src/features/templates/TemplateGallery.tsx`**

- Replace boxed 3-row filter card with flat open header bar: title + count badge (`shown / 114 套`), tonal search input with search icon & inline clear `×` button, flat `收藏` toggle button, and compact borderless horizontal 3-axis tonal pill rows (active = `--accent-soft` / `--accent-fg`).
- Replace shadowy 6-column stamp cards with spacious **4-column** (`grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-8`) flat pastel/neutral **tonal stages** (`aspect-[210/297]` WebP covers, zero drop shadows, `1.5px` `--brand-ring` hover border, crisp title + tag pill + inline `套用` button + flat favorite icon button).
- Upgrade preview `Dialog` body to `.canvas-stage` dot-grid with crisp Figma Frame header (`A4 画板 · {name}` + `210 × 297 mm · {zoom}%`) and flat left filtered sidebar (`↑ / ↓` keyboard navigation preserved).

- [ ] **Step 2: Verify typecheck + lint and commit**

Run: `npm run typecheck; npm run lint`
Expected: 0 errors.
Commit: `feat(templates): redesign TemplateGallery with Figma Community flat tonal stages`

---

### Task 6: Figma UI3 Studio Editor Workbench (`react-resizable-panels` + Live AST Outline + `InspectorPanel`)

**Files:**
- Create: `web/src/features/resume/outline.ts`, `web/src/features/resume/outline.test.ts`
- Create: `web/src/features/resume/InspectorPanel.tsx`
- Modify: `web/src/features/resume/EditorToolbar.tsx`, `web/src/features/resume/PreviewPane.tsx`, `web/src/features/resume/EditorPage.tsx`, `web/src/features/master/MasterLibrary.tsx`

**Interfaces:**
- Produces:
  - `parseMarkdownOutline(md: string): OutlineNode[]` (`{ id, level, title, line }`) in `outline.ts`
  - `InspectorPanel` right-rail component exposing template quick-switch trigger, font-size/line-height `28px` steppers, font family select, `SwatchPicker` + custom color input, target pages + auto-fit `Switch`, real A4 fill health bar, avatar upload, and secondary export actions (`复制源码` / `导出 PNG`).
- Consumes: `react-resizable-panels`, Task 2 `Switch`, `SwatchPicker`, `Tabs`, `DropdownMenu`, `Popover`, `Drawer`.

- [ ] **Step 1: Write failing unit test `web/src/features/resume/outline.test.ts`**

Test `parseMarkdownOutline(md)` extracts `#` and `##` headings with exact 1-based line numbers, skips headings inside fenced code blocks, and returns empty array for blank Markdown.

- [ ] **Step 2: Implement `outline.ts` and verify test passes**

Run: `npx vitest run web/src/features/resume/outline.test.ts`
Expected: PASS.

- [ ] **Step 3: Build `InspectorPanel.tsx` and streamline `EditorToolbar.tsx` (`44px` studio bar)**

- `EditorToolbar.tsx`: `44px` flat bar with Back + tonal inline title + centered segmented layout switch (`双栏` / `源码` / `纯净画布`) + `源码/内容` mode toggle + live page/zoom badge + left/right rail toggle icons + History / AI / Theme + single primary electric-blue `导出 ▾` dropdown; mobile `<768px` keeps compact `排版` Popover/sheet embedding `InspectorPanel` controls so mobile remains 100% functional with zero overflow.
- `InspectorPanel.tsx`: `248px` flat right inspector with zero dead voids (Template quick-switch + Typography steppers + Font family + `SwatchPicker` with `--swatch-ring` + Target Pages & `Switch` Auto-Fit + real A4 fill % health bar from `pageMetrics` + Avatar + Quick Copy/PNG).

- [ ] **Step 4: Upgrade `PreviewPane.tsx` (Dot-Grid Canvas + Figma Artboard Header + Zero Shadow A4)**

- Wrap A4 preview in `.canvas-stage` dot-grid with crisp blue Figma artboard header (`A4 画板 · {tplName}` left, `210 × 297 mm · {Math.round(effectiveZoom * 100)}%` right).
- Replace `shadow-[var(--shadow-lg)]` on `.re-render` with crisp `1px solid var(--border-strong)` (or `1.5px solid var(--brand-ring)` selected frame) — strictly zero drop shadow while keeping paper background pure white and preserving `convertResumeDOM` + `applyPaperStyle` untouched.

- [ ] **Step 5: Wire `react-resizable-panels` + Left `大纲图层 / 母库组件` Tabs in `EditorPage.tsx` & `MasterLibrary.tsx`**

- On desktop (`>=1024px`), render resizable multi-pane layout (`Group` + `Panel` + `Separator` with `1px` crisp `--border-default` hover-to-blue drag handle) supporting collapsible Left Rail (`大纲图层` live outline clicking to scroll CodeMirror to line + `母库组件 ◆` `MasterLibrary`), Center Markdown/Rich editor, Center-Right `PreviewPane`, and collapsible Right `InspectorPanel`.
- Style `MasterLibrary.tsx` rows with flat tonal surfaces + subtle `2px` `--comp-fg` purple left accent bar (zero dark garish fills, zero drop shadows).
- Preserve mobile `<768px` 3-tab (`母库` / `编辑` / `预览`) layout cleanly.

- [ ] **Step 6: Run full Vitest suite, typecheck, and lint; commit**

Run: `npx vitest run --config vitest.config.ts; npm run typecheck; npm run lint`
Expected: PASS, 0 errors.
Commit: `feat(editor): build resizable Figma UI3 studio workbench with live outline and inspector`

---

### Task 7: Figma File Browser (`ResumeList`), Flat Tracker (`ProgressPage`), Secondary Page Sweep & Docs

**Files:**
- Modify: `web/src/features/resume/ResumeList.tsx`, `web/src/features/progress/ProgressPage.tsx`
- Modify: `web/src/features/master/MasterManagerPage.tsx`, `web/src/features/master/MasterItemCard.tsx`, `web/src/features/master/JdTailorPanel.tsx`
- Modify: `web/src/features/account/AccountPage.tsx`, `web/src/features/community/CommunityPage.tsx`, `web/src/features/admin/AdminPage.tsx`, `web/src/features/builder/BuilderChat.tsx`, `web/src/features/resume/AiPanel.tsx`, `web/src/features/resume/VersionHistoryDrawer.tsx`, `web/src/components/LoginPromptModal.tsx`
- Modify: `docs/standards/01-design-system.md`
- Create: `docs/standards/adr/0004-figma-studio-ui3-baseui-design-system.md`

**Interfaces:**
- Consumes: Task 2 flat primitives, `BrandMark`, `lucide-react` icons, Figma UI3 tokens.
- Produces: 100% unified zero-shadow Figma UI3 styling across every route and updated design standards documentation.

- [ ] **Step 1: Redesign `ResumeList.tsx` as Figma File Browser (List default + Thumbnail Grid toggle)**

- Add search input + `列表 / 缩略` segmented toggle + flat zero-shadow table rows (linear file icon, title, template + `1P` badge, status pill, hover quick actions `继续编辑` / `上云` / `•••` Base UI Menu) + flat tonal-stage thumbnail grid view (zero card shadows).

- [ ] **Step 2: Redesign `ProgressPage.tsx` with 3-KPI Funnel Strip & Flat High-Density Table**

- Add 3 flat tonal KPI tiles (`总投递岗位`, `面试推进中`, `已获 Offer`), borderless tonal stage filter chips, collapsible `+ 记录投递` tonal form, and flat table with colored company monogram avatars & inline stage dropdowns (zero shadows).

- [ ] **Step 3: Sweep all remaining pages & remove every Warm Paper Atelier relic**

- Audit and clean `MasterManagerPage.tsx`, `MasterItemCard.tsx`, `JdTailorPanel.tsx`, `AccountPage.tsx`, `CommunityPage.tsx`, `AdminPage.tsx`, `BuilderChat.tsx`, `AiPanel.tsx`, `VersionHistoryDrawer.tsx`, `LoginPromptModal.tsx`: remove every `font-atelier-serif`, `Warm Paper Atelier`, `shadow-[var(--shadow-*)]`, and heavy brown border; unify radii (`6px–10px`), tonal inputs, and semantic pills.
- Run grep check to prove zero `shadow-[var(--shadow` or `Warm Paper Atelier` remains in `web/src/`.

- [ ] **Step 4: Update `docs/standards/01-design-system.md` and write `ADR-0004`**

Document the Figma Studio UI3 token table, `@base-ui/react` + `lucide-react` + `react-resizable-panels` + `cmdk` + `sonner` UI stack decision, and zero-shadow flat discipline.

- [ ] **Step 5: Run `npm run gate` and commit**

Run: `npm run gate`
Expected: Biome 0 errors, `tsc --noEmit` 0 errors, Vitest 100% pass, `verify-render.mjs` `114/114 identical`.
Commit: `feat(pages): complete Figma UI3 flat redesign across all workspaces and standards docs`

---

### Task 8: Full Build Verification, Multi-Viewport Live Visual Audit & Whole-Branch Review

**Files:**
- Any small visual/polish fixes uncovered during live browser visual audit.

- [ ] **Step 1: Run production build & full gate**

Run: `npm run gate; npm run build`
Expected: Gate 100% green, clean Vite production build with `vendor-ui` split and healthy chunk sizes.

- [ ] **Step 2: Live Browser Multi-Viewport Visual Audit (Desktop `1440×900` Light & Dark + Mobile `390×844`)**

Start local preview server and dispatch parallel `browser` subagents to inspect:
- Landing (Light & Dark), Template Community, Editor Workbench (resizing panels, live right inspector controls, live AST outline click, `⌘K` command palette, Dark mode swatches/focus), Resume File Browser (List + Grid), Master Manager, Progress Tracker.
- Mobile `390×844` across Landing, Templates, Editor (3-tab switch + mobile formatting sheet), Resumes, Progress (assert zero horizontal overflow).
- Inspect returned host-verified screenshots directly via `read_file`; fix any real visual blemish before final gate.

- [ ] **Step 3: Whole-Branch Senior Review + Final Gate**

Dispatch a fresh `research` subagent to review the full git diff for accessibility, Base UI edge cases, zero-shadow compliance, and bundle regressions; resolve any findings, re-run `npm run gate && npm run build`, and report concise verified results ready for deploy.
