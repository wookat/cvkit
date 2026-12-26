# cvkit UI Design System v3 — Sunlit Pure-Flat Blue & Split Live Master Archive

**Status**: Approved by user (merged **方案 C · 明朗轻盈派** + **Stitch 大简历母库 · 方案二 纸墨双栏实时联动**)  
**Date**: 2026-12-26

## 1. Visual Principles (Locked)
1. **Pure White Page Canvas (`#FFFFFF`)** — Zero gray or beige page washes in Light mode; surfaces step softly (`#FFFFFF` → `#F7F9FC` → `#F4F8FF` → `#EFF4FA`) solely for flat grouping and A4 paper mats.
2. **100% Pure Flat** — Zero drop shadows (`--shadow-*: none`), zero 3D micro-bevels, zero purple/neon AI glows, zero `!important`.
3. **Warm Approachable Sunlit Blue Primary (`#126CE0`)** — WCAG 2.2 AA verified (`4.94:1` white-on-blue, `#0F5EC4` on `#EAF4FF` = `5.52:1`), paired with borderless cloud-blue `#EAF4FF` secondary buttons (`hover: #DCEBFF`) and sunlit `#F4F8FF` overview ribbons.
4. **Top-Navigation Architecture** — Airy `60px` pure-white header (`#FFFFFF` + `1px` `#E6EDF6` hairline), no left sidebar, calm rounded-full user identity pill (zero glaring solid-blue user block).
5. **CJK-Native Typography** — Zero negative tracking on Chinese headings/body, comfortable `1.6` line-height, crisp `400 / 500 / 600` weight scale, `tabular-nums` on all dates and metrics.

## 2. 3-Layer Token Upgrades (`shared/brand.ts`, `shared/designTokens.ts`, `web/src/design-system/tokens.css`)
- **Primary & Accent (Light)**:
  - `--action-primary-bg: #126CE0`, `--action-primary-hover: #0D5CC4`, `--action-primary-fg: #FFFFFF`
  - `--accent-fg: #0F5EC4`, `--accent-soft: #EAF4FF`, `--accent-soft-hover: #DCEBFF`, `--accent-border: #C5DFFB`, `--brand-ring: #126CE0`
  - `--surface-sky: #F4F8FF` (sunlit readiness ribbon & gentle capture containers)
- **Blue-Slate Neutrals (Light / Dark WCAG 2.2 AA)**:
  - Light: `--surface-card: #FFFFFF`, `--surface-subtle: #F7F9FC`, `--surface-hover: #EDF2F8`, `--surface-canvas: #EFF4FA`, `--border-default: #E6EDF6`, `--border-control: #D5E0EE`, `--border-floating: #C4D2E4`, `--border-strong: #7F8EA3`, `--ink-primary: #141B29`, `--ink-secondary: #4B586E`, `--ink-muted: #58667C`
  - Dark: `--surface-card: #161B26`, `--surface-canvas: #10141D`, `--surface-subtle: #1D2433`, `--surface-hover: #252E42`, `--surface-sky: #142238`, `--border-default: #263042`, `--border-control: #344158`, `--border-floating: #455570`, `--border-strong: #6B7A94`, `--ink-primary: #F1F5FA`, `--ink-secondary: #C5D0E0`, `--ink-muted: #97A5BC`, `--accent-fg: #7CC4FF`, `--accent-soft: #152A45`, `--accent-soft-hover: #1B3659`, `--accent-border: #254D7D`
- **Softened 5-Token Radius Scale**: `sm: 6px`, `md: 8px`, `lg: 12px`, `xl: 16px`, `full: 9999px`.
- **Harmonized Component Accent**: `--comp-fg: #4F46E5`, `--comp-soft: #EEF2FF`, `--comp-border: #C7D2FE` (dark: `#A5B4FC`, `#1E2140`, `#373A6E`).

## 3. Component & Page Implementation Plan
1. **Tokens, Brand & Tests (TDD)**: Update `shared/brand.ts`, `shared/designTokens.ts`, `public/favicon.svg`, `web/src/design-system/tokens.css`, plus `shared/brand.test.ts`, `shared/designTokens.test.ts`, `web/src/design-system/designSystem.test.ts`.
2. **Base Primitives**: Polish `Button.tsx` (borderless `#EAF4FF` `accent`, clean white-surface `secondary`, warmer spacing), `Card.tsx` (add `sky` variant), `Field.tsx` (soft `#F7F9FC` fill, pill `SearchInput`), `Tabs.tsx` (clean underline indicator & soft segmented track), `Badge.tsx` (soft pill geometry), `EmptyState.tsx` (sunlit `#F4F8FF` welcome box), `Layout.tsx` (CJK-clean `PageHeader`).
3. **App Shell (`web/src/App.tsx`)**: Upgrade to airy `60px` pure-white topbar, calm pill `⌘K` trigger, minimalist icon buttons, and soft rounded-full user pill with `#EAF4FF` avatar.
4. **Master Archive Signature Upgrade (`web/src/features/master/`)**:
   - Extend `MasterViewTab` in `web/src/core/router.ts` to `'blocks' | 'profile' | 'preview' | 'history'`.
   - New pure helper + component `MasterReadinessRibbon.tsx` (方案 C sunlit `#F4F8FF` readiness bar with circular SVG completion ring, truthful completion score, profile/items/branches/derived summary, and quick `按 JD 一键匹配派生` CTA) + unit test `masterReadiness.test.ts`.
   - Upgrade `MasterManagerPage.tsx`: clean airy header + 4 underline tabs (`分块与分支` / `个人名片头` / `完整预览` / `修改时间线`), desktop (`xl+`) defaults to **Stitch 方案二 Asymmetric Split View** (left archive + right sticky `MasterPreviewPane`), with live `activeItemId` & `selectedVariantByItem` syncing right into `composeMasterResumeMd`!
   - Upgrade `MasterSpokenCapture.tsx`: compact serene single-row input bar that smoothly expands on focus/input without crowding the viewport.
   - Upgrade `MasterItemCard.tsx`: crisp pure-white card with 6px semantic category dot, active blue linked border (`已在右侧联动`), **clickable inline branch switcher pills** that live-update the preview card AND the right-hand A4 sheet instantaneously, plus clean `AI 派生分支` / `编辑` actions.
   - Upgrade `MasterPreviewPane.tsx`: support `selectedVariantByItem` & `activeItemTitle` banner (`实时大简历预览 · A4` + live synced indicator) on serene `#EFF4FA` mat.
   - Support `defaultOpen` on `MasterProfileHeaderCard.tsx` when displayed in the dedicated `个人名片头` tab so users edit immediately without an extra expand click.
5. **Key Sibling Pages Polish**:
   - `TemplateGallery.tsx`: rounded-full pill filters, clean airy header, `variant="accent"` soft-blue `使用` button on template cards, softer framing on `#EFF4FA` pastel mats.
   - `ResumeList.tsx`: sunlit `#F4F8FF` Master Hub banner matching `/master` readiness ribbon, calm rounded-full badges.
   - `EditorToolbar.tsx` & `Landing.tsx`: airy `52px` editor toolbar with soft status pill, updated `#126CE0` landing default swatch & `56px` landing header.
6. **Verification & Ship**: Run `tsc --noEmit`, `biome lint .`, full Vitest suite (`--maxWorkers=2`), `verify-render.mjs`, `npm run build`, live visual screenshot QA via Vite preview + Chrome headless, commit, push `main`, deploy Cloudflare Pages, and verify live production HTTP + visual smoke check.
