// Native English Documentation for NoteCV (/docs & /docs/:slug)
// Used for EN and non-ZH developer locales (JA/KO/DE/FR add a localized quick-start banner on top)
import { SITE_METRICS } from '../../../../shared/siteMetrics'
import type { DocChapter } from './docsContent'

const TPL_N = SITE_METRICS.templateCount
const MCP_N = SITE_METRICS.mcpToolCount
const PUB_MCP_N = SITE_METRICS.publicMcpToolCount

export function getEnDocsChapters(rawOrigin: string): DocChapter[] {
  const origin = String(rawOrigin || 'https://notecv.com').replace(/\/+$/, '')
  const mcpUrl = `${origin}/api/mcp`
  const publicMcpUrl = `${origin}/api/mcp/public`

  return [
    {
      slug: 'quick-start',
      order: 1,
      category: '基础上手',
      title: 'Quick Start, Editing Modes & Dual-View PDF Export',
      shortTitle: 'Quick Start',
      summary: `Start with zero login across ${TPL_N} ATS-calibrated templates in ${SITE_METRICS.languageCount} languages. Switch seamlessly between Structured Form, Direct Canvas Editing, and CVMD 1.0 Markdown, then export selectable PDF, Dual-View ATS+Design PDFs, editable Word (.docx), or Markdown.`,
      readTime: '~3 min read',
      sections: [
        {
          id: 'zero-login-flow',
          heading: '1. Three Steps to a Recruiter-Ready Resume (Local-First · Zero Paywall)',
          paragraphs: [
            'NoteCV stores drafts locally in your browser so you can edit, audit ATS keywords, and export selectable PDF, PNG, Word (.docx), and Markdown completely free with zero sign-up. Signing in syncs your resumes, Master CV Archive, and application tracker to the cloud automatically.',
          ],
          bullets: [
            `Choose a template or import an existing file: Browse ${TPL_N} official templates across EN, ZH, JA, KO, DE, and FR (with region-adaptive ATS sorting for US/UK/CA/AU) or import PDF / DOCX / Markdown files directly.`,
            'Edit in your favorite mode: Toggle between Structured Form (zero syntax), Direct Canvas Click-to-Edit (drag images, Alt+↑/↓ to reorder), and CVMD 1.0 Markdown / Scoped CSS.',
            'Export without watermarks: Download vector selectable PDF, One-Source Dual-View PDF (Human-Designed + Strict ATS Single-Column in one click), editable Word (.docx), high-DPI PNG, or portable Markdown.',
          ],
        },
        {
          id: 'editor-modes',
          heading: '2. Synchronized Editing Views & One-Source Dual-View Export',
          table: {
            headers: ['View / Export', 'Best For', 'Highlights'],
            rows: [
              ['Structured Form', 'Fast drafting & zero syntax', 'Role-grouped blocks, 1–6 column toggles, spoken-note to STAR/XYZ conversion, inline/floating images.'],
              ['Direct Canvas', 'Visual fine-tuning & proofreading', 'Click directly on A4 / US Letter paper to edit text, Tab across columns, drag/resize photos, box-select for AI.'],
              ['CVMD 1.0 Markdown', 'Engineers, Git workflows & precision', 'Syntax highlighting, foldable sections, side-by-side Diff, and Scoped Custom CSS.'],
              ['Dual-View Export', 'Designers, PMs & international roles', 'From one Markdown source, export both your styled portfolio PDF and a strict single-column ATS PDF (Workday/Greenhouse safe).'],
            ],
          },
          codeBlocks: [
            {
              label: 'Interactive CVMD 1.0 Example (toggle Source / Preview / Rendered Resume)',
              lang: 'markdown',
              interactive: true,
              defaultView: 'resume',
              code: `## Experience
{48L 30C 22R} **Northstar Cloud** || Senior Backend Engineer || 2023.04 - Present
- Re-indexed 14 PostgreSQL hot tables and shipped Redis write-through caching, cutting checkout P99 latency from \`410ms\` to **74ms** (==-82%==) at [22k QPS]{#126CE0}.
- Automated multi-region Terraform rollouts across 6 clusters, shrinking deploy lead time from 48m to **9m**.`,
            },
          ],
        },
      ],
    },
    {
      slug: 'cvmd-syntax',
      order: 2,
      category: '语法与排版',
      title: 'CVMD 1.0 Multi-Column Markdown & Vector Icons',
      shortTitle: 'CVMD 1.0 Syntax',
      summary:
        'Master NoteCV’s clean Markdown extension: 1–6 dynamic columns with L/C/R/J alignment, inline pill tags, highlight markers, and 29 semantic vector icons (including ORCID, Google Scholar, arXiv, DOI, XING, Qiita, Zenn, and Velog).',
      readTime: '~4 min read',
      sections: [
        {
          id: 'single-line-columns',
          heading: '1. Single-Line 1–6 Dynamic Columns ({widths + L/C/R/J})',
          paragraphs: [
            'Use a width/alignment prefix like {48L 30C 22R} followed by || separators to align Company, Role, and Dates on a single perfectly crisp row—no fragile spaces or HTML tables required.',
          ],
          codeBlocks: [
            {
              label: 'Single-Line Column Patterns',
              lang: 'markdown',
              interactive: true,
              defaultView: 'resume',
              code: `## Education
{70L 30R} **University of Michigan** — B.S. in Computer Science (GPA 3.92/4.0) || 2019.09 - 2023.05
{46L 32C 22R} **Stripe** || Software Engineer, Payments Infra || 2023.06 - Present
{25J 25J 25J 25J} :phone: +1 415-555-0192 || :email: alex@example.com || :github: github.com/alex || :linkedin: linkedin.com/in/alex`,
            },
          ],
        },
        {
          id: 'icon-gallery',
          heading: '2. Built-in Vector Icon Shortcodes (Click Any Icon to Copy)',
          paragraphs: [
            'All icons render as crisp inline SVGs that never break PDF copy-paste and stay cleanly stripped in ATS Plain-Text X-Ray. Includes academic & regional platforms: :orcid:, :scholar:, :arxiv:, :doi:, :xing:, :qiita:, :zenn:, and :velog:.',
          ],
          showIconWall: true,
        },
      ],
    },
    {
      slug: 'layout-media',
      order: 3,
      category: '语法与排版',
      title: 'Page Fitting, US Letter / A4, Running Headers & Media',
      shortTitle: 'Layout & Media',
      summary:
        'Control exact page count (1-page US Letter or 2-page A4), enable optional multi-page running headers ("Name — Page X of Y") for Academic/Executive CVs, and place inline, floating, or subtle watermark images cleanly.',
      readTime: '~3 min read',
      sections: [
        {
          id: 'paper-and-headers',
          heading: '1. US Letter vs A4, Running Headers & ATS Hygiene',
          bullets: [
            'Instant US Letter / A4 switching: US & Canada default to US Letter (8.5 × 11 in); UK, EU (DACH/FR), APAC, and CN default to A4 (210 × 297 mm).',
            'Multi-Page Running Headers: Toggle optional runningHeader in Layout settings for 2+ page Senior, Staff, and Academic CVs ("Alex Morgan — Page 2 of 3") without leaking clutter onto 1-page resumes.',
            'Honest 3-Tier ATS Classification: Every template is explicitly tagged Strict ATS (single-column linear flow), Balanced Modern, or Visual Showcase so you never submit a risky layout to Workday or Taleo.',
            'Built-in Anti-AI-Slop & ATS Audit: Detect missing JD keywords, skill dot-bars, multi-column parser hazards, and ChatGPT clichés ("spearheaded", "delved", "synergized") locally before exporting.',
          ],
        },
      ],
    },
    {
      slug: 'mcp-setup',
      order: 4,
      category: 'AI 与 Agent',
      title: `MCP Setup: Zero-Auth Public MCP (${PUB_MCP_N}) + Private Agent MCP v3.4 (${MCP_N} Tools)`,
      shortTitle: 'MCP Setup (48+4)',
      summary: `Connect Claude Code, OpenAI Codex, Cursor, Windsurf, VS Code, or Antigravity to NoteCV in seconds. Use our zero-auth Public MCP (${publicMcpUrl}) for instant templates/rubrics/global rules, or connect your private ${MCP_N}-tool Workspace MCP (${mcpUrl}) with a cvk_* token.`,
      readTime: '~4 min read',
      sections: [
        {
          id: 'public-mcp-zero-auth',
          heading: `1. Zero-Auth Public Read-Only MCP (${PUB_MCP_N} Tools · Try Instantly, No Token!)`,
          paragraphs: [
            'Any coding agent or AI assistant can query NoteCV’s 275-template catalog, 33 native career rubrics, real interview debrief previews, and 9-country global resume compliance rules immediately—zero account or API key required.',
          ],
          codeBlocks: [
            {
              label: 'Claude Code / Cursor — Zero-Auth Public NoteCV MCP',
              lang: 'json',
              code: `{
  "mcpServers": {
    "notecv-public": {
      "type": "http",
      "url": "${publicMcpUrl}"
    }
  }
}`,
            },
          ],
          table: {
            headers: ['Public MCP Tool', 'Purpose'],
            rows: [
              ['public_template_list', `Filter ${TPL_N} templates by language (en/zh/ja/ko/de/fr), ATS tier (strict/balanced/visual), and scenario.`],
              ['public_rubric_get', 'Fetch structured 6-second recruiter checklists, Before/After rewrites, and track rubrics.'],
              ['public_mianjing_preview', 'Preview anonymized real interview questions & grilled resume claims by track/language.'],
              ['public_global_rules', 'Look up exact photo laws, US Letter vs A4 paper, page caps, and red flags for 9 regions.'],
            ],
          },
        },
        {
          id: 'private-mcp-auth',
          heading: `2. Full Private Workspace MCP v3.4 (${MCP_N} Tools · Master CV, Editor, BibTeX & Tracker)`,
          paragraphs: [
            'Mint a scoped cvk_* token in Account → Agent Hub (or click Quick Connect above) to let your local agent manage your Master CV Archive, import BibTeX publications, tailor JD-specific resumes, visually inspect rendered pages, read adopted peer red-pen PR pins, track job applications, and export PDF/PNG/Markdown.',
          ],
          codeBlocks: [
            {
              label: 'Claude Code CLI One-Liner (Private Workspace MCP)',
              lang: 'bash',
              code: `claude mcp add --transport http notecv ${mcpUrl} --header "Authorization: Bearer cvk_REPLACE_WITH_YOUR_TOKEN"`,
            },
            {
              label: 'Cursor / Windsurf / Antigravity mcp_config.json',
              lang: 'json',
              code: `{
  "mcpServers": {
    "notecv": {
      "type": "http",
      "url": "${mcpUrl}",
      "headers": {
        "Authorization": "Bearer cvk_REPLACE_WITH_YOUR_TOKEN"
      }
    }
  }
}`,
            },
            {
              label: 'OpenAI Codex (~/.codex/config.toml)',
              lang: 'toml',
              code: `[mcp_servers.notecv]
url = "${mcpUrl}"
bearer_token_env_var = "NOTECV_API_TOKEN"`,
            },
          ],
          callouts: [
            {
              tone: 'tip',
              title: 'Install the Official Agent Skill (SKILL.md)',
              body: `Point your agent at ${origin}/install.md or fetch ${origin}/skills/cvkit/SKILL.md so it automatically knows all ${MCP_N} private tools + ${PUB_MCP_N} public tools, CVMD 1.0 syntax, and the Master CV branching workflow.`,
            },
          ],
        },
      ],
    },
    {
      slug: 'agent-records',
      order: 5,
      category: 'AI 与 Agent',
      title: 'Master CV Archive, BibTeX Publications & Live Director Studio',
      shortTitle: 'Master CV & Live Watch',
      summary:
        'Record every career milestone once in your Master CV Archive, branch role-specific variants (e.g., Backend vs Full-Stack), import academic .bib BibTeX entries automatically, and watch local agents edit live via /live/:id.',
      readTime: '~3 min read',
      sections: [
        {
          id: 'master-and-bibtex',
          heading: '1. Master CV Role Branching & Progressive BibTeX Import',
          bullets: [
            'One Source of Truth, Infinite Tailored Resumes: Store full project details, spoken notes, and academic publications in Master CV (/master), then derive 1-page tailored resumes per JD without overwriting your history.',
            'Academic BibTeX (.bib) Importer: Upload or paste .bib entries in /master (or call master_import_bibtex via MCP) to auto-parse title, authors (bolding your name), venue, year, DOI, and arXiv links with Western & Chinese formatting.',
            'Automatic Privacy Redaction: Sensitive fields like ID numbers and full street addresses stay inside your private Master CV and are auto-stripped when deriving job resumes or public clinic snapshots.',
          ],
        },
        {
          id: 'live-watch-and-pr',
          heading: '2. Live Director Watch & Community Red-Pen PR Sync',
          paragraphs: [
            'Whenever an external agent edits your resume via MCP, NoteCV generates a zero-login live watch URL (/live/:id?t=...) with trajectory playback, canvas guidance pins, and single-step undo. Peer red-pen PR suggestions you Accept in the Resume Clinic (/review/:snapshotId) are automatically mirrored into resume_guidance_list so your AI agent can apply them cleanly.',
          ],
        },
      ],
    },
    {
      slug: 'agent-control',
      order: 6,
      category: 'AI 与 Agent',
      title: 'High-Impact Agent Prompts & Career Intelligence Tools (v3.4)',
      shortTitle: 'Agent Prompts & v3.4',
      summary:
        'Copy-paste battle-tested prompts for your local Claude Code / Codex / Cursor agent using NoteCV’s 4 new v3.4 Career Intelligence tools: career_rubric_get, mianjing_grill_check, resume_reverse_engineer, and master_import_bibtex.',
      readTime: '~4 min read',
      sections: [
        {
          id: 'v34-new-tools',
          heading: '1. New in MCP v3.4 (48 Private Tools Total)',
          table: {
            headers: ['Tool Name', 'Capability'],
            rows: [
              ['career_rubric_get', 'Pull verified track rubrics, 6-second recruiter checklists, and Before/After patterns before rewriting bullets.'],
              ['mianjing_grill_check', 'Scan resume claims against real interview debriefs to flag likely deep-dive grill questions (Give-to-Get aware).'],
              ['resume_reverse_engineer', 'Extract a content-free StructureRecipe (section proportions, typography, ATS tier) from any public snapshot or template.'],
              ['master_import_bibtex', 'Batch-parse raw .bib BibTeX into structured Master CV publication items with auto-bolded author name, DOI & arXiv.'],
            ],
          },
        },
        {
          id: 'prompt-playbook',
          heading: '2. Ready-to-Run Agent Prompts',
          prompts: [
            {
              id: 'en-p-jd-tailor',
              tag: 'Workflow 1 · Master CV → 1-Page ATS',
              title: 'Tailor a strict 1-page US Letter ATS resume from Master CV + JD',
              prompt: `Use my NoteCV Master CV to create a strict 1-page US Letter ATS resume tailored to the JD below:
1. Call master_get and career_rubric_get for the target role.
2. Call resume_select with template fg_266_en_jakes_latex_swe (Strict ATS Single-Column) and share the liveWatchUrl.
3. Run resume_ats_audit (with the JD) and mianjing_grill_check to catch weak claims or AI clichés.
4. Call resume_inspect until fits === true on 1 page, then export PDF via resume_export.

[Paste Target JD Here]`,
            },
            {
              id: 'en-p-bibtex',
              tag: 'Workflow 2 · Academic PhD / Postdoc CV',
              title: 'Import Google Scholar BibTeX into Master CV and build an Academic CV',
              prompt: `Please import my publications into NoteCV Master CV and build a clean multi-page Academic CV:
1. Call master_import_bibtex with my BibTeX block below and my author name so my name is auto-bolded.
2. Create or update an Academic CV using template fg_13_phd_fellowship with runningHeader enabled.
3. Inspect the rendered layout via resume_inspect and export vector PDF.

[Paste .bib BibTeX Entries Here]`,
            },
            {
              id: 'en-p-peer-pins',
              tag: 'Workflow 3 · Apply Accepted Clinic PR Pins',
              title: 'Read accepted community red-pen PR feedback and patch resume safely',
              prompt: `Check my resume's pending guidance pins (including accepted red-pen PR suggestions from the NoteCV Resume Clinic):
1. Call resume_guidance_list on my latest resume and summarize each pin's suggested rewrite.
2. Apply approved improvements via resume_patch while preserving 1-page fit (verify with resume_inspect).
3. Mark handled pins resolved via resume_guidance_resolve and report the updated ATS score.`,
            },
          ],
        },
      ],
    },
  ]
}
