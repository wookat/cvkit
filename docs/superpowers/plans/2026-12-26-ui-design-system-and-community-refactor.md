# cvkit Design System v2 & Community / Resume Experience Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native execution selected by user) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish cvkit's Studio Flat Design System v2 (100% `@base-ui/react@1.10` headless controls with zero OS-native `<select>`/checkbox/range/color inputs, shared SPA/SSR tokens, 4px grid & 5 radii, `MediaFrame` image framing, and automated compliance gates), migrate every existing SPA & SSR page to conform, and rebuild the Community + 13-guide Resume Experience Hub cleanly on top of Design System v2.

**Architecture:** Three sequential milestones: (1) shared tokens (`shared/designTokens.ts` + `tokens.css`) and full `@base-ui/react` primitive suite in `web/src/design-system/`; (2) full-site migration across all existing pages (31 `<select>`s, 9 native checkbox/range/color controls, 195 arbitrary radii, `PageShell`/`MediaFrame`/`DataTable`, `/r/:id` & `/t/:id` SSR alignment, plus `/editor?ctpl=` and `templates.ts` bugfixes) locked down by `compliance.test.ts`; (3) unified single-source `shared/experienceGuides.ts` (6 tracks × 13 guides), D1 migration `0031_community_refactor.sql`, legacy seed cleanup, full UGC/mianjing/moderation APIs, 4-tab deep-linked `/community/*` SPA + unified `/jianli/*` & `/p/:id` & `/gallery` SSR, and `AdminPage` community moderation.

**Tech Stack:** React 19, TypeScript 5.6 (strict, zero `any`), Tailwind CSS v4, `@base-ui/react@1.10.0`, `lucide-react`, `cmdk`, `sonner`, Cloudflare Pages Functions (Hono + Drizzle + D1), Zod, Vitest (`--maxWorkers=2`), Biome.

**Specs:**
- `docs/superpowers/specs/2026-12-26-frontend-ui-design-system.md`
- `docs/superpowers/specs/2026-12-26-community-experience-refactor-design.md`

## Global Constraints

- Zero OS-native `<select>` across all `web/src/**/*.tsx`; zero raw `type="(checkbox|radio|range|color)"` outside `web/src/design-system/primitives/`.
- Zero `shadow-*` / `box-shadow` on application chrome; zero `!important`; zero TypeScript `any`; explicit `type="button"` on non-submit buttons; ES2022 only.
- Strict 5-radius scale (`--radius-sm/md/lg/xl/full`), exempting only `rounded-[2px]`/`rounded-[3px]` for miniature A4 wireframe preview bars and canvas micro-handles.
- Never delete `wookat`'s 3 preserved browser-test resumes (`d8e0d7da-2dcb-4da3-b1fd-c900291064a6`, `c28558f5-4850-4a6b-9239-f4c282313df5`, `890c7e5d-ae81-4b95-8acc-65fc6330f8be`).
- Preserve `public/setup.ps1` UTF-8 WITHOUT BOM, dual-copy parity (`SKILL.md`, `syntax.md`, `cvkit-bridge.mjs`), and `public/_headers` `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- Windows PowerShell 5.1 shell (`;` + `$LASTEXITCODE`, never `&&`/`||`); Vitest runs with `--maxWorkers=2`; Wrangler commands require `$env:CLOUDFLARE_ACCOUNT_ID = '583090ace6fb9a02db3f2625487ed865'`.

## Review Focus

- **Portal z-index inside Dialog/Drawer**: Base UI `Select`/`Combobox`/`ColorField` opened inside `Dialog` (`z-65`) or `Drawer` (`z-55`) must render above the modal at `--z-popover` (`70`) without clipping or scroll-lock deadlock — covered in Task 2 jsdom tests.
- **Controlled `Select` / `Combobox` edge values**: empty-string placeholder options (`value=""`), grouped options, non-hex semantic sentinel (`'accent'`) in `ColorField`, and arbitrary free-text model IDs in `Combobox(allowCustomValue)` — covered in Task 2 & Task 3 tests.
- **Attached private resume leak on community posts**: attaching a `resumeId` to a post must verify ownership AND `share_on='1'` on write, and `GET /api/posts/:id` must omit resume details if the author later turns `share_on='0'` — covered in Task 9 API tests.
- **Edit-after-publish spam bypass**: `checkCommunityContentPolicy` must run on `PATCH /api/posts/:id` as well as `POST /api/posts`, `POST /api/mianjing`, and `POST /api/posts/:id/comments`, while allowing normal GitHub/Notion/arXiv URLs — covered in Task 9 API tests.
- **SEO URL backward compatibility & zero legacy domains**: all 5 original `/jianli/:slug` URLs (`qianduan`, `java-houduan`, `shuju-fenxi`, `xinmeiti-yunying`, `hushi`) keep working, all 13 guides reference valid IDs in `catalog.json`, and zero `codecvcv.com`/`tcb.qcloud.la` remain anywhere — covered in Task 6 & Task 8 tests.

---

### Task 1: Shared Design Tokens (`shared/designTokens.ts`) & `tokens.css` v2 Upgrade

**Files:**
- Create: `shared/designTokens.ts`
- Modify: `web/src/design-system/tokens.css`
- Modify: `web/src/components/Feedback.tsx`
- Test: `shared/designTokens.test.ts`

**Interfaces:**
- Produces: `DESIGN_TOKENS` (`colors`, `radii`, `spaces`, `containers`, `stages`, `fonts`), `ssrBaseCss()` in `shared/designTokens.ts`; `--space-*`, `--z-base`, `--z-tooltip` CSS vars in `tokens.css`.

- [ ] **Step 1: Write failing test `shared/designTokens.test.ts`** verifying canonical light hexes (`#FFFFFF`, `#18181B`, `#0072E5`, `#7B2CBF`), 5 radii (`4/6/8/10/9999px`), 6 tonal stages, and `ssrBaseCss()` contains zero `box-shadow:`.
- [ ] **Step 2: Run test to verify it fails** (`npx vitest run shared/designTokens.test.ts --maxWorkers=2`).
- [ ] **Step 3: Create `shared/designTokens.ts`**, update `web/src/design-system/tokens.css` with `--space-1`..`--space-12`, `--z-base`, `--z-tooltip`, and update `web/src/components/Feedback.tsx` `<Toaster style={{ zIndex: 'var(--z-toast)' }}>`.
- [ ] **Step 4: Run test to verify pass** (`npx vitest run shared/designTokens.test.ts --maxWorkers=2`).
- [ ] **Step 5: Commit** (`feat(design-system): add shared SPA/SSR design tokens and v2 spacing/z-index tokens`).

---

### Task 2: Core `@base-ui/react` Form & Overlay Primitives (`Select`, `Combobox`, `Checkbox`, `RadioGroup`, `Slider`, `ColorField`, `Tooltip`)

**Files:**
- Create: `web/src/design-system/primitives/Select.tsx`
- Create: `web/src/design-system/primitives/Combobox.tsx`
- Create: `web/src/design-system/primitives/Checkbox.tsx`
- Create: `web/src/design-system/primitives/RadioGroup.tsx`
- Create: `web/src/design-system/primitives/ColorField.tsx`
- Create: `web/src/design-system/primitives/Tooltip.tsx`
- Modify: `web/src/design-system/primitives/Field.tsx` (remove native `<Select>`, add `xs` size)
- Modify: `web/src/design-system/primitives/Button.tsx` (add `xs` size, wrap `IconButton` with optional Base UI `Tooltip`)
- Modify: `web/src/design-system/primitives/StudioControls.tsx` (upgrade `Slider` with optional readout)
- Modify: `web/src/design-system/index.ts`
- Test: `web/src/design-system/primitives.v2.test.ts`

**Interfaces:**
- Produces:
  - `Select({ value, onValueChange, options, placeholder?, label?, hint?, error?, controlSize?: 'xs'|'sm'|'md'|'lg', disabled?, ariaLabel?, wrapperClassName?, className? })` with `SelectOption = { value: string; label: string; description?: string; group?: string; disabled?: boolean }`
  - `Combobox({ value, onValueChange, options, allowCustomValue?, placeholder?, emptyText?, label?, hint?, error?, controlSize?: 'xs'|'sm'|'md'|'lg', disabled?, ariaLabel?, wrapperClassName?, className? })`
  - `Checkbox({ checked, indeterminate?, onCheckedChange, label?, ariaLabel?, disabled?, className? })`
  - `RadioGroup({ value, onValueChange, options, orientation?: 'horizontal'|'vertical', variant?: 'default'|'card', ariaLabel?, className? })`
  - `ColorField({ value, onChange, swatches?, specialOptions?, label?, ariaLabel?, controlSize?: 'xs'|'sm'|'md', className? })` (pure React 2D HSV canvas + Hue bar + hex input + swatches, zero `<input type="color">`)
  - `TooltipProvider`, `Tooltip({ content, side?, children })`

- [ ] **Step 1: Write failing test `web/src/design-system/primitives.v2.test.ts`** testing: `Select` renders zero `<select>` elements, opens portal at `z-[var(--z-popover)]`, supports grouped options & empty-string value, selects via click; `Combobox` filters options & accepts custom value when `allowCustomValue=true`; `Checkbox` toggles & supports `indeterminate`; `RadioGroup` switches value; `ColorField` opens 2D picker popover, validates `#RRGGBB`, supports `'accent'` special option, renders zero `<input type="color">`; `Tooltip` renders under `TooltipProvider`.
- [ ] **Step 2: Run test to verify it fails** (`npx vitest run web/src/design-system/primitives.v2.test.ts --maxWorkers=2`).
- [ ] **Step 3: Implement all 6 new primitive files + update `Field.tsx`, `Button.tsx`, `StudioControls.tsx`, `index.ts`**.
- [ ] **Step 4: Run tests** (`npx vitest run web/src/design-system/primitives.v2.test.ts web/src/design-system/designSystem.test.ts --maxWorkers=2`).
- [ ] **Step 5: Commit** (`feat(design-system): add Base UI Select, Combobox, Checkbox, RadioGroup, ColorField & Tooltip primitives`).

---

### Task 3: Layout, Data & Media Primitives (`Accordion`, `Divider`, `Avatar`, `MediaFrame`, `SectionHeader`, `DataTable`, Upgraded `Card` & `PageShell`)

**Files:**
- Create: `web/src/design-system/primitives/Accordion.tsx`
- Create: `web/src/design-system/primitives/Divider.tsx`
- Create: `web/src/design-system/primitives/Avatar.tsx`
- Create: `web/src/design-system/primitives/MediaFrame.tsx`
- Create: `web/src/design-system/primitives/DataTable.tsx`
- Modify: `web/src/design-system/primitives/Card.tsx` (`variant?: 'default'|'tonal'|'accent'|'component'|'danger'`)
- Modify: `web/src/design-system/primitives/Layout.tsx` (`PageShell` adds `'studio'` tier + exports `SectionHeader`)
- Modify: `web/src/design-system/index.ts`
- Test: `web/src/design-system/primitives.v2.test.ts` (append tests for new layout/media primitives)

**Interfaces:**
- Produces:
  - `Accordion({ items: { id, title, badge?, content }[], multiple?, defaultOpenIds?, className? })`
  - `Divider({ orientation?: 'horizontal'|'vertical', label?, className? })`
  - `Avatar({ src?, name, size?: 'xs'|'sm'|'md'|'lg', shape?: 'circle'|'portrait', className? })`
  - `MediaFrame({ ratio: 'a4'|'letter'|'portrait'|'landscape'|'square', stage?: 'blue'|'purple'|'green'|'neutral'|'coral'|'amber'|'none', interactive?, className?, children })`
  - `SectionHeader({ title, icon?, badge?, description?, actions?, className? })`
  - `DataTable({ loading?, empty?, mobileCards?, className?, children })`

- [ ] **Step 1: Append failing tests to `web/src/design-system/primitives.v2.test.ts`** for `Accordion` expand/collapse, `Avatar` fallback initials, `MediaFrame` aspect-ratio & tonal stage classes, `SectionHeader`, `DataTable` mobile/desktop slots, and `Card` variants.
- [ ] **Step 2: Run test to verify failures**.
- [ ] **Step 3: Implement `Accordion.tsx`, `Divider.tsx`, `Avatar.tsx`, `MediaFrame.tsx`, `DataTable.tsx` and update `Card.tsx`, `Layout.tsx`, `index.ts`**.
- [ ] **Step 4: Run tests to verify pass**.
- [ ] **Step 5: Commit** (`feat(design-system): add Accordion, Divider, Avatar, MediaFrame, SectionHeader & DataTable`).

---

### Task 4: Step 2A — Global Chrome + Master Workbench + Resume/Progress/Account/Admin Migration (Zero Native Controls)

**Files:**
- Modify: `web/src/App.tsx` (wrap root with `<TooltipProvider>`, fix `EditorPage` render guard to include `route.communityTemplateId`!)
- Modify: `functions/api/_routes/templates.ts` (add `region`, `scenario_group`, `style` to `SELECT_COLS` & `INSERT`)
- Modify: `web/src/features/resume/ResumeList.tsx` (`PageShell`, `PageHeader`, `Select`, `Checkbox`, `MediaFrame`)
- Modify: `web/src/features/progress/ProgressPage.tsx` (5× `Select`, `DataTable` with `mobileCards`)
- Modify: `web/src/features/master/MasterManagerPage.tsx`, `MasterProfileHeaderCard.tsx`, `MasterPreviewPane.tsx`, `MasterItemCard.tsx`, `MasterAgentDock.tsx`, `MasterSpokenCapture.tsx`, `SaveToMasterDialog.tsx`, `MasterLibrary.tsx` (12× `Select`, 1× `Checkbox`, 2× `Slider`, `MediaFrame` portrait)
- Modify: `web/src/features/account/AccountPage.tsx`, `web/src/components/ByokSettingsCard.tsx` (`DataTable`, `Combobox` with `allowCustomValue`)
- Modify: `web/src/features/admin/AdminPage.tsx`, `web/src/features/docs/DocsPage.tsx`, `web/src/features/templates/TemplateGallery.tsx`, `TemplateSubmitDialog.tsx`, `web/src/features/landing/Landing.tsx`

- [ ] **Step 1: Apply all migrations in `App.tsx`, `templates.ts`, `ResumeList.tsx`, `ProgressPage.tsx`, `Master*`, `AccountPage`, `ByokSettingsCard`, `AdminPage`, `DocsPage`, `Template*`, `Landing`**.
- [ ] **Step 2: Run `npx tsc --noEmit` + existing Vitest tests for affected modules** (`npx vitest run web/src/core/ web/src/features/account/ web/src/features/docs/ --maxWorkers=2`).
- [ ] **Step 3: Commit** (`refactor(ui): migrate global chrome, master workbench, resumes, progress & templates to Design System v2`).

---

### Task 5: Step 2B — Editor, Inspector, Structured Form, Live Director, Radius Normalization & SSR `/r/:id` + `/t/:id` Alignment + Compliance Gate

**Files:**
- Modify: `web/src/features/resume/InspectorPanel.tsx` (2× `Select`/`Combobox`, 2× `ColorField` replacing native `type="color"`)
- Modify: `web/src/features/resume/StructuredFormEditor.tsx` (3× `Select`/`Combobox`)
- Modify: `web/src/features/resume/AiAgentPanel.tsx` (2× `Combobox`/`Select` with `xs`)
- Modify: `web/src/features/resume/LiveWatchPage.tsx` & `LiveVisualCompare.tsx` (2× `Select`, 1× `Slider` replacing native `type="range"`)
- Modify: `web/src/features/community/CommunityPage.tsx` (replace native checkbox before Step 3 full rewrite)
- Modify: radius normalization pass across remaining `web/src/**/*.tsx` (`rounded-[4px]`→`rounded-[var(--radius-sm)]`, `rounded-[6px]`→`rounded-[var(--radius-md)]`, `rounded-[8px]`→`rounded-[var(--radius-lg)]`, `rounded-[10px]`→`rounded-[var(--radius-xl)]`)
- Modify: `functions/_seo/render.ts`, `functions/r/[id].ts`, `functions/t/[id].ts` (import `DESIGN_TOKENS` / `ssrBaseCss()` from `shared/designTokens.ts`)
- Create: `web/src/design-system/compliance.test.ts` (enforcing 0 `<select>`, 0 native `checkbox/radio/range/color`, 0 `shadow-*`, 0 rogue `rounded-[Npx]` except `2px`/`3px` wireframes)

- [ ] **Step 1: Write `web/src/design-system/compliance.test.ts` FIRST and run it to confirm current violations fail RED**.
- [ ] **Step 2: Migrate Editor / Inspector / StructuredForm / AiAgentPanel / LiveWatch / LiveVisualCompare + normalize rogue radii + align `/r/:id` & `/t/:id` SSR CSS**.
- [ ] **Step 3: Run `compliance.test.ts` + `functions/ssr.test.ts` + `npx tsc --noEmit` + `npx biome lint .`** — verify GREEN!
- [ ] **Step 4: Commit** (`refactor(ui): complete Design System v2 migration, SSR token alignment & compliance gate`).

---

### Task 6: Step 3A — Unified Single Source of Truth (`shared/experienceGuides.ts`), Content Policy (`shared/communityPolicy.ts`) & Legacy Seed Cleanup

**Files:**
- Create: `shared/experienceGuides.ts` (6 tracks × 13 flagship guides with `sixSecondChecklist`, `mandatoryFields`, `bannedFields`, `rewrites { bad, good, why, formula }`, `sections`, `example`, `templates`, `FAQs`, `nameEn`, `introEn`, 100% verified template IDs)
- Create: `shared/communityPolicy.ts` (`checkCommunityContentPolicy(text)` rejecting `codecvcv.com`, `tcb.qcloud.la`, cheating/proxy-writing spam while allowing GitHub/Notion/arXiv URLs)
- Modify: `functions/_seo/data.ts` (thin adapter over `shared/experienceGuides.ts`)
- Modify: `functions/jianli/index.ts`, `functions/jianli/[slug]/index.ts`, `functions/jianli/[slug]/zenmexie.ts`, `functions/jianli/[slug]/fanwen.ts`, `functions/sitemap.xml.ts` (dynamic `TPL_IDS.length` 200 templates, 13 guides, `shared/designTokens.ts` CSS)
- Delete: unreferenced legacy CodeCV seed files in `public/seeds/` (`jobs.json`, `posts.json`, `post-detail.json`, `mianjing-detail.json`, `mianjing-list.json`, `mianjing-meta.json`, `feedbacks.json`, `categories.json`, `category-cards.json`, `schools.json`, `template-names.json`, `tpl-index.json`)
- Test: `shared/experienceGuides.test.ts` & update `functions/ssr.test.ts` & add zero-legacy-domain assertion in `compliance.test.ts`

- [ ] **Step 1: Write failing tests in `shared/experienceGuides.test.ts`** asserting: 6 tracks, 13 guides including all 5 legacy slugs (`qianduan`, `java-houduan`, `shuju-fenxi`, `xinmeiti-yunying`, `hushi`), every `templateId` & `example.tpl` exists in `catalog.json`, every guide has `sixSecondChecklist`, `mandatoryFields`, `bannedFields`, and `rewrites` with `why` & `formula`; plus `checkCommunityContentPolicy` blocks `codecvcv.com` & `OfferStar` / `代考` while allowing `https://github.com/user/repo`.
- [ ] **Step 2: Run test to verify failure**.
- [ ] **Step 3: Implement `shared/experienceGuides.ts`, `shared/communityPolicy.ts`, update `functions/_seo/data.ts`, `functions/jianli/*`, `functions/sitemap.xml.ts`, delete unused `public/seeds/*.json` legacy files, and add legacy-domain scan to `compliance.test.ts`**.
- [ ] **Step 4: Run `npx vitest run shared/experienceGuides.test.ts functions/ssr.test.ts web/src/design-system/compliance.test.ts --maxWorkers=2`** — verify PASS.
- [ ] **Step 5: Commit** (`feat(guides): unify 13 flagship experience guides, SEO /jianli & purge legacy seeds`).

---

### Task 7: Step 3B — D1 Migration `0031_community_refactor.sql`, Schema, Zod Schemas & Community / Admin APIs

**Files:**
- Create: `migrations/0031_community_refactor.sql` (extend `posts`, extend `mianjing_entries`, create `content_reports`, archive pre-0031 `posts WHERE user_id = ''`, `INSERT OR IGNORE` 3 native cvkit starter posts)
- Modify: `functions/schema.ts`, `shared/types.ts`, `shared/schemas.ts`
- Modify: `functions/api/_routes/public.ts` (`GET /posts` filters+counts+likedByMe, `GET /posts/:id` view bump+shared-only attached resume, `GET /guides/:slug/engagement`, `GET /mianjing` filters+summary, `GET /mianjing/:id`)
- Modify: `functions/api/_routes/workspace.ts` (`POST/PATCH/DELETE /posts`, polymorphic `POST /posts/:id/like` & `/comments` supporting `guide:<slug>` & `mj:<id>`, `DELETE /comments/:cid`, upgraded `POST/DELETE /mianjing`, `POST /community/report`, unified `checkCommunityContentPolicy`)
- Modify: `functions/api/_routes/admin.ts` (`GET /admin/community`, `PATCH /admin/posts/:id`, `PATCH /admin/mianjing/:id`, `DELETE /admin/comments/:id`, `PATCH /admin/reports/:id`, `openReports` in `/admin/stats`)
- Modify: `functions/p/[id].ts` & `functions/gallery.ts` (upgrade SSR Markdown + CTA to `/community/posts/:id` + `shared/designTokens.ts`)
- Modify: `web/src/core/api/client.ts` (typed client methods for all new endpoints)
- Test: `functions/api/community.test.ts`

- [ ] **Step 1: Write failing tests in `functions/api/community.test.ts`** covering: post creation with policy enforcement (rejects spam on POST & PATCH, allows GitHub link), attached resume privacy check (rejects unshared resume on POST; hides resume summary on GET after `share_on='0'`), author vs non-author edit/delete, guide/mianjing polymorphic comments & likes, `GET /api/mianjing/:id`, report submission, and Admin moderation endpoints (RBAC enforced).
- [ ] **Step 2: Run test to verify failure**.
- [ ] **Step 3: Implement migration SQL, schema/types/Zod updates, public/workspace/admin routes, SSR `/p/:id` + `/gallery`, and `api/client.ts`**.
- [ ] **Step 4: Run `npx vitest run functions/api/community.test.ts functions/ssr.test.ts --maxWorkers=2`** — verify PASS.
- [ ] **Step 5: Commit** (`feat(api): add full community UGC, mianjing detail, guide engagement & moderation APIs`).

---

### Task 8: Step 3C — New `/community/*` SPA Hub (4 Channels + Deep Links) & `AdminPage` Moderation Tab

**Files:**
- Modify: `web/src/core/router.ts`, `web/src/core/router.test.ts`, `web/src/core/i18n.tsx`, `web/src/App.tsx`
- Create: `web/src/features/community/ExperienceGuidesView.tsx`
- Create: `web/src/features/community/CommunityPostsView.tsx`
- Create: `web/src/features/community/MianjingView.tsx`
- Create: `web/src/features/community/CommunityShowcaseView.tsx`
- Rewrite: `web/src/features/community/CommunityPage.tsx` (100% Design System v2, 4 channels, ZH/EN)
- Modify: `web/src/features/admin/AdminPage.tsx` (add 5th tab `社区治理`)
- Test: `web/src/core/router.test.ts`, `web/src/features/community/CommunityPage.test.ts`

- [ ] **Step 1: Write failing tests in `router.test.ts` & `CommunityPage.test.ts`** testing `/community`, `/community/guides/:slug`, `/community/posts/:id`, `/community/mianjing/:id`, `/community/showcase`, rendering 13 Experience Guides on default tab, opening guide detail with Before/After diff cards & template CTA, and zero native `<select>`.
- [ ] **Step 2: Run test to verify failure**.
- [ ] **Step 3: Implement router deep-links, i18n keys, `ExperienceGuidesView`, `CommunityPostsView`, `MianjingView`, `CommunityShowcaseView`, `CommunityPage`, and `AdminPage` moderation tab**.
- [ ] **Step 4: Run tests** (`npx vitest run web/src/core/router.test.ts web/src/features/community/CommunityPage.test.ts web/src/design-system/compliance.test.ts --maxWorkers=2`).
- [ ] **Step 5: Commit** (`feat(community): launch Design System v2 Community & Resume Experience Hub with admin moderation`).

---

### Task 9: Final Whole-Branch Review, Full Gate, Remote D1 Migration `0031`, Production Deploy & Live Smoke Verification

- [ ] **Step 1: Run full local verification gate** (`npx tsc --noEmit`, `npx biome lint .`, `npx vitest run --maxWorkers=2`, `node scripts/verify-render.mjs`, `npm run build`, verify `dist/setup.ps1` BOM=False & dual-copy parity).
- [ ] **Step 2: Dispatch fresh whole-branch code reviewer (`research`)** against `git diff e2f3c6d..HEAD` and our Review Focus items; fix any Critical/Important findings via TDD.
- [ ] **Step 3: Push `main` & apply remote D1 migration `0031_community_refactor.sql`** (`$env:CLOUDFLARE_ACCOUNT_ID = '583090ace6fb9a02db3f2625487ed865'; npx wrangler d1 migrations apply codecv-db --remote`), verifying `wookat`'s 3 test resumes are untouched and the 3 new cvkit starter posts are live with 0 legacy `codecvcv.com` rows.
- [ ] **Step 4: Deploy Cloudflare Pages (`cvkit`)** and run live HTTP smoke verification on `/`, `/community`, `/jianli`, `/jianli/xiaozhao-shixi`, `/jianli/qianduan/zenmexie`, `/api/posts`, `/api/guides/qianduan/engagement`, `/api/mianjing`, `/gallery`, `/setup.ps1`, `/skills/cvkit/cvkit-bridge.mjs`.
