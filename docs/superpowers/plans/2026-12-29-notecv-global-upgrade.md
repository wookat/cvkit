# NoteCV Global Quality, Community, Content & AI/MCP Upgrade Implementation Plan

> **For agentic workers:** Execute wave-by-wave with strictly disjoint file ownership inside each wave, verifying `npx tsc --noEmit`, `npx vitest run --maxWorkers=2`, and `npm run build` at every wave gate before advancing. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Execute all 4 phases from the 10-agent global audit & Round 2 roundtable consensus — fixing every P0 data/engine/brand/SEO defect, upgrading the visual typography & Dual-View export engine across 275 flagship templates, transforming Community into a Canvas PR Critique Clinic + Track Hub + Give-to-Get flywheel, and launching 4 zero-API free micro-tools, bilingual `/docs`, and Public Read-Only MCP (`/api/mcp/public`) + 48-tool private MCP v3.4.0.

**Architecture:** Strict single-source-of-truth modules (`shared/siteMetrics.ts`, `shared/hreflang.ts`, `shared/masterProfile.ts`, `shared/experienceGuides.ts`, `scripts/template-manifest.mjs`, `scripts/skin-engine.mjs`) drive SPA React 19 UI, Cloudflare Pages Functions SSR/API, D1 SQLite (`migrations/0032_community_v2_clinic.sql`), Puppeteer Renderer (`services/renderer`), and Streamable HTTP MCP v3.4.0.

**Tech Stack:** TypeScript, React 19, Vite 8, Cloudflare Pages Functions (Hono + Drizzle ORM + D1 + R2), Puppeteer Renderer, Vitest 3, MCP SDK 1.32.

**Spec:** `C:\Users\yotal\.gemini\antigravity\brain\b9a8e3c9-83b2-44dd-96ce-4f710e8a300d\notecv_global_10agent_audit_and_strategy.md`

## Global Constraints

- Windows PowerShell 5.1 shell only (`;` + `$LASTEXITCODE`, never `&&`/`||`). Vitest uses `--maxWorkers=2`.
- `.agents/skills/cvkit/SKILL.md` and `public/skills/cvkit/SKILL.md` MUST remain byte-identical.
- Zero `!important` and zero hardcoded `mm` units in template CSS (`public/css/style_*.css`).
- Every template in `catalog.json` MUST have 1:1 parity across `TPL_IDS`, `public/css/style_<id>.css`, `public/seeds/tpl/<id>.json`, and true RIFF/WEBP `public/covers/cv-<slug>.webp`.
- All D1 migrations MUST be idempotent and non-destructive; never touch existing user resumes/masters.
- Brand name is strictly `轻记简历` (zh) / `NoteCV` (en/intl); zero legacy `cvkit` user-facing copy leaks.

## Review Focus

1. **Non-ASCII German/French JD inputs in ATS Analyzer**: Words containing `äöüßéèêçàœ` must NOT be split mid-word, and DE/FR stop words must NOT be flagged as missing keywords.
2. **Non-ZH users viewing Master CV header / Community / `/docs` / `/t/:id`**: Must NEVER see hardcoded Chinese prefixes (`性别：`), `Chinese Editorial Guide` body walls, or Chinese JSON-LD tags.
3. **Peer Canvas PR Pin anti-abuse & ownership isolation**: External `cvk_*` MCP tokens MUST be blocked from creating community peer pins (web-only); rewards (`+3 ai_credits`) MUST settle ONLY when the resume owner accepts a pin, capped at 30 credits/month; snapshot anonymization must NEVER mutate the original `resume` row.
4. **Template ATS honesty & regional compliance**: US/UK templates and Japanese `職務経歴書` must NEVER default to `hasPhoto: true`; Western templates must NEVER declare `Noto Serif SC`; dual-column/table/dot-bar templates must NEVER claim `atsTier: 'strict'`.
5. **Backward-compatible URLs & SEO equity**: Existing `/community/guides|posts|mianjing|showcase`, `/t/:id`, `/r/:id`, and `/jianli/:slug` routes must remain 200 OK with zero broken links or 404 regressions.

---

## WAVE 0 — Phase 0: Emergency Stop-the-Bleeding, Single Truth Source & Regional Engines

### Task 0A: Core Shared Engines (`siteMetrics`, `templateCatalogMeta`, `localeRegion`, `masterProfile`, `icons`, `atsAnalyzer`)

**Files:**
- Create: `shared/siteMetrics.ts`
- Modify: `shared/templateCatalogMeta.ts`
- Modify: `shared/localeRegion.ts`
- Modify: `shared/masterProfile.ts`
- Modify: `shared/mth/icons.ts`
- Modify: `web/src/features/resume/atsAnalyzer.ts`
- Test: `shared/phase0Engines.test.ts`

**Interfaces:**
- Produces `SITE_METRICS` (`templateCount`, `mcpToolCount`, `publicMcpToolCount`, `langCounts`, `archetypeCount`, `formatTemplateCount(locale)`) in `shared/siteMetrics.ts`.
- Produces `AtsTier = 'strict' | 'compatible' | 'visual'`, `QualityTier = 'S' | 'A' | 'B'`, `licensed-pro` scenario group, and optional `nameLocal`, `tagsLocal`, `descEn`, `atsTier`, `qualityTier` in `shared/templateCatalogMeta.ts`.
- Produces `anonymizeResumeMarkdown(md: string, opts?: AnonymizeOptions): { contentMd: string; replacements: string[] }` and `projectProfileForScenario(profile: MasterProfile, scenarioId?: string, locale?: string): MasterProfile` in `shared/masterProfile.ts`.
- Produces upgraded `analyzeResumeAts` with Unicode `\p{L}` tokenization, DE/FR stop words, `aiSlopFlags`, `dotBarCount`, and `atsTier` awareness in `web/src/features/resume/atsAnalyzer.ts`.

- [ ] **Step 1:** Create `shared/siteMetrics.ts` dynamically derived from `TPL_IDS` & `catalog.json` / explicit constants (`mcpToolCount: 48`, `publicMcpToolCount: 4`).
- [ ] **Step 2:** Update `shared/templateCatalogMeta.ts` with `atsTier`, `qualityTier`, `nameLocal`, `tagsLocal`, `descEn`, and `licensed-pro` group.
- [ ] **Step 3:** Fix `shared/localeRegion.ts` (`CH`, `BE`, `LU`, non-DE EU EN routing, and `regionSortPolicy`).
- [ ] **Step 4:** Upgrade `shared/masterProfile.ts` (localized header serialization for EN/DE/FR/JA/KO/ZH, EU & civic fields, `projectProfileForScenario`, and `anonymizeResumeMarkdown`).
- [ ] **Step 5:** Add distinct SVG icons (`orcid`, `scholar`, `arxiv`, `doi`, `xing`, `qiita`, `zenn`, `velog`) to `shared/mth/icons.ts`.
- [ ] **Step 6:** Upgrade `web/src/features/resume/atsAnalyzer.ts` with Unicode `\p{L}`, DE/FR stop words, Anti-AI-Slop detection, and skill-dot (`●○★☆`) warnings.
- [ ] **Step 7:** Write and run `shared/phase0Engines.test.ts` confirming all 6 modules pass cleanly.

---

### Task 0B: Brand Unification, Playbooks, Legal/Compliance Pages & SEO/GEO Technical Fixes

**Files:**
- Create: `shared/hreflang.ts`
- Create: `functions/de/impressum.ts`, `functions/de/datenschutz.ts`, `functions/fr/mentions-legales.ts`, `functions/fr/confidentialite.ts`
- Modify: `shared/experienceGuides.ts`
- Modify: `.agents/skills/cvkit/references/playbooks/05-phd-academic-cv.md`
- Modify: `functions/_middleware.ts`
- Modify: `functions/_seo/render.ts`, `functions/_seo/enRender.ts`, `functions/_seo/intlRender.ts`, `functions/sitemap.xml.ts`
- Modify: `functions/t/[id].ts`, `functions/_i18nLanding.ts`, `functions/en/*.ts`, `functions/en/alternatives/*.ts`, `functions/ja/*.ts`, `functions/ko/*.ts`, `functions/de/*.ts`, `functions/fr/*.ts`, `functions/docs/index.ts`
- Modify: `functions/api/_routes/public.ts`, `functions/api/_routes/workspace.ts` (brand default `'cvkit 用户'` → `'轻记用户'`)
- Modify: `public/llms.txt`, `public/llms-full.txt`
- Test: `functions/seoGeo.test.ts`, `functions/enPages.test.ts`, `functions/_middleware.test.ts`

- [ ] **Step 1:** Create `shared/hreflang.ts` for 100% reciprocal 6-locale `hreflang` link groups and wire into `render.ts`, `enRender.ts`, `intlRender.ts`, `sitemap.xml.ts`.
- [ ] **Step 2:** Fix `functions/_middleware.ts` so public SSR SEO pages preserve edge caching (`s-maxage` / `Vary: Accept`) instead of downgrading to `private, no-cache`.
- [ ] **Step 3:** Clean all 31 `cvkit` brand leaks in `shared/experienceGuides.ts`, fix `hushi` example seed → `fg_118_cn_icu_nurse`, add `lang` tag + native EN (6), JA (2), KO (2), DE (2), FR (2) & missing CN (6: 金融CPA/芯片工科/UI设计/双非大专/海归/裁员空窗 + 医师/律师) concise high-density Playbooks; fix `05-phd-academic-cv.md` ghost ID `fg_03_academic_serif` → `fg_11_latex_academic`.
- [ ] **Step 4:** Create `/de/impressum`, `/de/datenschutz`, `/fr/mentions-legales`, `/fr/confidentialite` and link them in `_i18nLanding.ts` & `intlRender.ts`; localize `intlRender.ts` footer and remove `.slice(0, 8)` truncation.
- [ ] **Step 5:** Update `functions/t/[id].ts` to use `nameLocal`/`nameEn` and native `tagsLocal` (zero Chinese tag leakage into non-ZH pages/JSON-LD); replace all hardcoded `200`/`39` counts across SSR & `llms*.txt` with `SITE_METRICS`.
- [ ] **Step 6:** Run `npx vitest run functions/seoGeo.test.ts functions/enPages.test.ts functions/_middleware.test.ts --maxWorkers=2`.

---

## WAVE 1 — Phase 1: Visual Engine, Dual-View Export, CI Gate v2 & 275 Flagship Template Overhaul

### Task 1A: Typography, Skin Engine, Running Headers, Dual-View Export & `TemplateGallery` Upgrade

**Files:**
- Modify: `scripts/skin-engine.mjs`
- Modify: `scripts/template-factory.mjs`
- Modify: `web/src/features/resume/renderContract.ts`
- Modify: `web/src/features/resume/PreviewPane.tsx`
- Modify: `web/src/features/resume/useResumeExport.ts`
- Modify: `services/renderer/src/index.ts`
- Modify: `web/src/features/templates/taxonomy.ts`
- Modify: `web/src/features/templates/TemplateGallery.tsx`
- Test: `web/src/features/resume/renderContract.test.ts`, `web/src/features/resume/useResumeExport.test.ts`, `scripts/template-factory.test.ts`

- [ ] **Step 1:** Upgrade `scripts/skin-engine.mjs`: CJK vs Latin density tokens, global `tabular-nums`, `.flex-layout` non-wrapping date right-cell, fixed `halftone-sand-split` (no hardcoded `392px`), hardened Grid rules, refined `code.single-code` per archetype, academic hanging-indent citation style, plus 2 new archetypes (`readcv-editorial`, `cn-official-table`).
- [ ] **Step 2:** Upgrade `scripts/template-factory.mjs`: whitelist authentic English paper titles inside ZH academic/medical templates; add `gate-content-v2` rules (dot-bar ban on strict/Western, `Noto Serif SC` ban on non-CJK, US/UK/`ja_shokumu` photo guard, bullet length & bolding checks).
- [ ] **Step 3:** Add optional multi-page `runningHeader` & `pageNumbers` to `PaperOptions` (`renderContract.ts`) and wire into `PreviewPane.tsx`, `useResumeExport.ts` (`@page`), and `services/renderer/src/index.ts` (`displayHeaderFooter`).
- [ ] **Step 4:** Add **One-Source Dual-View Export (`一源双生导出`)** in `useResumeExport.ts` (exports both styled Visual PDF and linear photo-free ATS PDF from the same CVMD).
- [ ] **Step 5:** Upgrade `taxonomy.ts` & `TemplateGallery.tsx`: add `licensed-pro` group, region-adaptive default ranking (US/UK/CA/AU top 10 locked to `atsTier === 'strict'`), replace #1 quick preset with `ATS Single-Column`, honest 3-tier ATS badges, native `nameLocal` display, and integrated Community Skins tab.

---

### Task 1B: Top 20 Overhaul, Wave F Dot-Bar Purge, 10 New Tier-S Templates (`fg_266..275`) & Chrome CDP Build

**Files:**
- Modify: `scripts/template-manifest.mjs`
- Modify: Top 20 + Wave F + JP/KR/DE/FR/CN offender seeds in `public/seeds/tpl/fg_*.json`
- Create: `public/seeds/tpl/fg_266_en_jakes_latex_swe.json` .. `public/seeds/tpl/fg_275_cn_official_table.json`
- Regenerate: `public/css/style_fg_*.css`, `web/src/features/templates/catalog.json`, `functions/_catalog.ts`, `public/covers/cv-fg-*.webp`
- Modify: `web/src/features/resume/templateAssets.test.ts`

- [ ] **Step 1:** Fix `FONT_STACK` (`enSerif`/`euSerif` → real Latin serif, zero `Noto Serif SC`), compute honest `atsTier` & `ats` boolean, assign `qualityTier` (`S`/`A`/`B`), add native `nameLocal`/`tagsLocal`/`descEn`, move 13 `public-licensed` templates to `licensed-pro`, fix 13 mismatched avatars, remove photos from 6 JP `職務経歴書` (`fg_181..186`), `fg_222`, and KO IT (`fg_189/232/265`), and register 10 new flagship templates (`fg_266..fg_275`).
- [ ] **Step 2:** Purge all `●●●●○` dot bars across 16 Wave F seeds; rewrite/fix Top 20 offenders (`fg_117`, `fg_45`, `fg_249`, `fg_67`, `fg_161/162/164/165/166`, `fg_13/14/15`, `fg_01`, `fg_256`, `fg_257`, `fg_04`, `fg_05`, `fg_06`, `fg_220`, `fg_222`, `fg_259`, `fg_261`, `fg_240`, `fg_141`, `fg_136`, `fg_94`, `fg_137`, `fg_181..187`, `fg_223..225`, `fg_189/231/232/264/265`) and author the 10 new Tier-S seeds (`fg_266..fg_275`).
- [ ] **Step 3:** Run `node scripts/template-factory.mjs build-skins`, `audit-content`, and Chrome CDP `audit-layout` + `render-covers` for all changed & newly added templates; verify `templateAssets.test.ts` passes 275/275!

---

## WAVE 2 — Phase 2: Community Transformation (Canvas PR Clinic, Track Hub, Give-to-Get & Notifications)

### Task 2A: D1 Migration `0032`, Snapshot/PR-Pin/Notification APIs & Share Candidate JSON

**Files:**
- Create: `migrations/0032_community_v2_clinic.sql`
- Modify: `functions/schema.ts`
- Modify: `functions/api/_routes/public.ts`, `functions/api/_routes/resumes.ts`, `functions/api/_routes/workspace.ts`
- Create: `functions/r/[id]/profile.json.ts`
- Test: `functions/api/communityV2.test.ts`

- [ ] **Step 1:** Author idempotent `migrations/0032_community_v2_clinic.sql` (new columns on `posts`, `mianjing_entries`, `resume_live_guidance`; new tables `resume_public_snapshots`, `user_notifications`; brand cleanup on `0031` posts; 12 realistic cold-start `mianjing_entries` [8 CN + 4 EN] + 3 anonymized clinic snapshots).
- [ ] **Step 2:** Update `functions/schema.ts` to match `0032`.
- [ ] **Step 3:** Implement `/api/resumes/:id/snapshot`, `/api/snapshots/:id`, `/api/snapshots/:id/pins` (web-session-only anti-Slop guard!), `/api/snapshots/:id/pins/:pinId/adopt` (auto-mirrors to owner `resume_live_guidance` + monthly-capped `+3 ai_credits` + notification), `/api/notifications`, `/api/notifications/read`, `/api/community/outcomes` (with Give-to-Get unlock status), and `?lang=` filtering on posts & mianjing.
- [ ] **Step 4:** Add `functions/r/[id]/profile.json.ts` exposing PII-stripped structured candidate JSON for public `share_on = 1` resumes.
- [ ] **Step 5:** Write & run `functions/api/communityV2.test.ts` verifying snapshot immutability, MCP pin block, Accept-only credit settlement & cap, notifications, and language filtering.

---

### Task 2B: Canvas PR Clinic UI, Track Hub Refactor, EditorToolbar Critique/Roast Modal, Progress 15s Hook & Notification Bell

**Files:**
- Create: `web/src/features/community/ClinicReviewView.tsx`
- Create: `web/src/features/resume/CritiqueShareModal.tsx` (One-Click Anonymize Snapshot + Private Review Link + 3:4 Xiaohongshu Roast Card & Reddit PNG Canvas Generator)
- Modify: `web/src/features/community/CommunityPage.tsx`, `ExperienceGuidesView.tsx`, `CommunityPostsView.tsx`, `MianjingView.tsx`, `CommunityShowcaseView.tsx`, `communityShared.tsx`
- Modify: `web/src/features/resume/EditorToolbar.tsx`, `EditorPage.tsx`
- Modify: `web/src/features/progress/ProgressPage.tsx`
- Modify: `web/src/core/router.ts`, `web/src/App.tsx`, `web/src/core/api/client.ts`
- Modify: `web/src/components/Navbar.tsx` (or main header with Notification Bell)
- Test: `web/src/features/community/CommunityPage.test.ts`

- [ ] **Step 1:** Wire `/review/:snapshotId` route in `router.ts` & `App.tsx`, plus snapshot/pin/notification client methods in `web/src/core/api/client.ts`.
- [ ] **Step 2:** Build `CritiqueShareModal.tsx` & add the **「求诊 / 分享」** button to `EditorToolbar.tsx` (supports Private Review Link, Public Clinic Post, and browser-rendered 3:4 Xiaohongshu blurred-PII Roast Card / Reddit PNG download!).
- [ ] **Step 3:** Build `ClinicReviewView.tsx` (split-screen live anonymized resume canvas with clickable red-pen PR Pins + Before/After Bullet Diff suggestions + Owner 1-Click Accept button + collapsed ATS pre-check).
- [ ] **Step 4:** Refactor `CommunityPage.tsx` into 2 focused hubs (`clinic` + `hub` Track Hub; native-only playbooks+showcase for JA/KO/DE/FR; zero Chinese leakage into non-ZH UI; real cover thumbnails + direct `?prefill=` handoff into `/master`).
- [ ] **Step 5:** Add 15-second Post-Interview Mianjing prompt card to `ProgressPage.tsx` when advancing to Interview/Offer/Closed, and add Notification Bell to site header.

---

## WAVE 3 — Phase 3: 4 Free Zero-API Micro-Tools, Bilingual `/docs`, Public MCP (`/api/mcp/public`), 48-Tool MCP v3.4 & Vertical BibTeX

### Task 3A: 4 Free Micro-Tools, Bilingual `/docs` & High-Intent Global SSR Pages

**Files:**
- Create: `shared/actionVerbsData.ts` (structured 16-industry KPI + EN/ZH action verbs & anti-fluff dictionary)
- Create: `shared/globalResumeRules.ts` (9-country compliance matrix)
- Create: `web/src/features/tools/ToolsHubPage.tsx`, `AtsCheckerTool.tsx`, `ActionVerbsTool.tsx`, `BulletRewriterTool.tsx`, `GlobalRulesTool.tsx`
- Create: `functions/tools/[[path]].ts`
- Create: `functions/en/alternatives/overleaf-jakes-resume.ts`, `functions/en/alternatives/teal.ts`, `functions/en/ats-benchmark-2026.ts`, `functions/ja/shokumu-keirekisho.ts`, `functions/ko/career-description.ts`, `functions/fr/cv-alternance.ts`
- Modify: `web/src/features/docs/docsContent.ts`, `DocsPage.tsx` (full native EN docs + JA/KO/DE/FR MCP quick-start banners)
- Modify: `web/src/core/router.ts`, `web/src/App.tsx`, `functions/sitemap.xml.ts`
- Test: `web/src/features/tools/tools.test.ts`

- [ ] **Step 1:** Create `shared/actionVerbsData.ts` and `shared/globalResumeRules.ts`.
- [ ] **Step 2:** Build the 4 zero-API free micro-tools under `web/src/features/tools/` (`/tools`, `/tools/ats-resume-checker`, `/tools/action-verbs`, `/tools/bullet-rewriter`, `/tools/global-resume-rules`) + SSR wrapper `functions/tools/[[path]].ts`.
- [ ] **Step 3:** Add full native English docs in `docsContent.ts` & `DocsPage.tsx` (covering `quick-start`, `mcp-setup`, `cvmd-syntax`, `master-cv`, `layout-media`, `ats-guide`) and localized JA/KO/DE/FR quick-start MCP headers.
- [ ] **Step 4:** Create the 6 high-intent SSR landing & GEO benchmark pages and register all new routes in `functions/sitemap.xml.ts`.

---

### Task 3B: Public Read-Only MCP (`/api/mcp/public`), Private MCP v3.4 (48 Tools), Dual `SKILL.md` Sync & Master BibTeX Progressive Disclosure

**Files:**
- Create: `functions/api/_mcpPublic.ts`, `functions/api/_careerIntelService.ts`
- Modify: `functions/api/[[route]].ts`, `functions/api/_mcp.ts`
- Modify: `web/src/features/master/MasterManagerPage.tsx` (progressive-disclosure `.bib` BibTeX importer + `meta_json` vertical badges)
- Modify: `.agents/skills/cvkit/SKILL.md`, `public/skills/cvkit/SKILL.md`, `public/install.md`, `web/src/features/account/AgentIntegrationHub.tsx`, `web/src/features/account/AccountPage.tsx`, `web/src/features/account/agentOneClick.ts`
- Test: `functions/api/mcp_v3.test.ts`, `functions/api/_mcpPublic.test.ts`

- [ ] **Step 1:** Create `functions/api/_careerIntelService.ts` (`getCareerRubric`, `checkMianjingGrill`, `reverseEngineerResume`, `parseBibtexToMasterItems`, `checkGiveToGetAccess`).
- [ ] **Step 2:** Create `functions/api/_mcpPublic.ts` (zero-auth public read-only MCP at `/api/mcp/public` exposing `public_template_list`, `public_rubric_get`, `public_mianjing_preview`, `public_global_rules`) and mount in `functions/api/[[route]].ts`.
- [ ] **Step 3:** Add 4 high-cohesion intelligence tools to `functions/api/_mcp.ts` (`career_rubric_get`, `mianjing_grill_check`, `resume_reverse_engineer`, `master_import_bibtex` — 48 tools total, MCP v3.4.0) and surface adopted peer PR pins in `resume_guidance_list`.
- [ ] **Step 4:** Add progressive-disclosure `.bib` BibTeX import button & structured `meta_json` publication/civic/deal display in `MasterManagerPage.tsx`.
- [ ] **Step 5:** Sync `.agents/skills/cvkit/SKILL.md` === `public/skills/cvkit/SKILL.md` (byte-identical!), `public/install.md`, `AgentIntegrationHub.tsx`, `AccountPage.tsx`, `agentOneClick.ts`, `public/llms.txt`, `public/llms-full.txt`.
- [ ] **Step 6:** Run full tests verifying `/api/mcp/public`, all 48 private MCP tools, BibTeX import, and dual `SKILL.md` identity!

---

## WAVE 4 — Verification Gate, Remote D1 Migration, Commit & Production Deploy

- [ ] **Step 1:** Run `npx tsc --noEmit` (0 errors).
- [ ] **Step 2:** Run `npx vitest run --maxWorkers=2` (100% pass across all test files).
- [ ] **Step 3:** Run `npm run build` (0 errors) + verify `SKILL.md` byte-equality.
- [ ] **Step 4:** Apply `migrations/0032_community_v2_clinic.sql` to remote D1 `codecv-db` via Wrangler.
- [ ] **Step 5:** Commit on `main` and deploy live via `npx wrangler pages deploy dist --project-name=cvkit --branch=main` (plus `services/renderer` if modified).
