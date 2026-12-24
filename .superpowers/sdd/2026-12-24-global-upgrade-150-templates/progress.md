# SDD ledger — plan: docs/superpowers/plans/2026-12-24-global-upgrade-150-templates.md

Pre-flight: shared interfaces checked across Tasks 1–12:
- Task 1 (`shared/brand.ts`: `BRAND`, `resolveBrandOrigin`, `ssrBrandMarkHtml`) -> consumed by Task 2, Task 7, Task 8, SSR routes. OK.
- Task 3 (`shared/mth/icons.ts`: `renderInlineSvgIcon`) -> consumed by `shared/mth/lib/core/parseText.ts` & Task 4/5 templates. OK.
- Task 5 (`public/css/flagship-engine.css`, `catalog.json`, `functions/_catalog.ts`, 150 covers) -> consumed by Task 6 (`TemplateGallery.tsx`, `taxonomy.ts`) & Task 12 (`ssr.test.ts`, `verify-render.mjs`). OK.
- Task 7 (`PaperSize`, `PAPER_DIMENSIONS`, `PaperOptions.paperSize`, `PaperOptions.atsBlind`) -> consumed by Task 8, Task 10, Task 11, `_export.ts`, `_mcp.ts`, `services/renderer`. OK.
- Task 8 (`web/src/core/i18n.tsx`: `useI18n`, `I18nProvider`) -> consumed by `App.tsx`, `Landing.tsx`, `TemplateGallery.tsx`, `EditorToolbar.tsx`, `InspectorPanel.tsx`, `ResumeList.tsx`. OK.
- Task 9 (`shared/resumeParse.ts`: `structureRawResumeText`) -> consumed by `POST /api/import-draft` & `QuickImportButton.tsx`. OK.
- Task 10 (`web/src/features/resume/atsAnalyzer.ts`: `analyzeResumeAts`) -> consumed by `AtsCheckPanel.tsx` & `InspectorPanel.tsx`. OK.
- Task 11 (`web/src/features/resume/docxExport.ts`: `buildResumeDocxBytes`) -> consumed by `useResumeExport.ts` & Editor export menus. OK.

Task 1: complete (tests: shared/brand.test.ts + functions/ssr.test.ts + designSystem.test.ts → 15/15 PASS)
Task 2: complete (tests: lint + typecheck + designSystem.test.ts + useResumeExport.test.ts → 9/9 PASS)
Task 3: complete (tests: npm run gate 29/29 files 232/232 tests + verify-render identical=114 + cssCache/icons/useResumeExport PASS)
Task 4: complete (upgraded css=40, scrubbed seeds=10, deleted legacy third-party media; npm run gate 30/30 files 234/234 tests, identical=114 regression=0)
Task 5: complete (Ruling: compiled self-contained flagship archetype CSS per skin instead of extra @import to preserve zero-FOUC 1-file BASE_CSS_HREFS and zero leakage onto classic 114; tests: npm run gate 30/30 files 270/270 tests, 150/150 covers + verify-render identical=150)
Task 6: complete (tests: typecheck + taxonomy.test.ts 4/4 PASS)
Task 7: complete (tests: typecheck + paperOpts/renderContract/useResumeExport/mcp_v3 ALL PASS)
