// Public Zero-Auth Read-Only Agent-SEO MCP endpoint: /api/mcp/public
// Lets ANY Claude Code / Codex / Cursor / Antigravity agent discover NoteCV's 275 templates, 33 rubrics, anonymized interview previews, and 9-country rules with zero API key!
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { z } from 'zod'
import { GLOBAL_RESUME_RULES, getGlobalResumeRule } from '../../shared/globalResumeRules'
import { SITE_METRICS } from '../../shared/siteMetrics'
import { getTemplateAtsTier, type CatalogEntry } from '../../shared/templateCatalogMeta'
import catalogJson from '../../web/src/features/templates/catalog.json'
import { checkMianjingGrill, getCareerRubric } from './_careerIntelService'
import { rateLimit, rl429, type ApiContext } from './_ctx'

const CATALOG = catalogJson as unknown as Record<string, CatalogEntry>
const CATALOG_LIST = Object.entries(CATALOG)
  .map(([id, meta]) => ({ id, ...meta, atsTier: getTemplateAtsTier(meta) }))
  .sort((a, b) => (b.recommendWeight ?? 80) - (a.recommendWeight ?? 80))

const jsonText = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data) }] })

export default function publicMcpRoute() {
  return async (c: ApiContext) => {
    if (!(await rateLimit(c, 'mcp-pub', 60, 60))) {
      return rl429(c, 'Public MCP rate limit exceeded (60 req/min). Please retry shortly.')
    }

    const origin = new URL(c.req.url).origin
    const server = new McpServer({
      name: 'notecv-public',
      version: '1.0.0',
    })

    server.tool(
      'public_template_list',
      `Browse NoteCV's ${SITE_METRICS.templateCount} official resume templates across 6 languages (en, zh, ja, ko, de, fr) with honest 3-tier ATS ratings (strict, balanced, visual). Zero authentication required.`,
      {
        lang: z.enum(['en', 'zh', 'ja', 'ko', 'de', 'fr']).optional().describe('Filter by template language'),
        atsTier: z.enum(['strict', 'balanced', 'visual']).optional().describe('Filter by honest ATS compatibility tier'),
        query: z.string().max(80).optional().describe('Keyword filter across name, tags, and scenario'),
        limit: z.number().int().min(1).max(30).optional().default(12),
      },
      async ({ lang, atsTier, query, limit }) => {
        const q = (query || '').trim().toLowerCase()
        const filtered = CATALOG_LIST.filter(t => {
          if (lang && t.lang !== lang) return false
          if (atsTier && t.atsTier !== atsTier) return false
          if (q) {
            const hay = `${t.id} ${t.name} ${t.nameLocal || ''} ${(t.tags || []).join(' ')} ${(t.tagsLocal || []).join(' ')} ${t.descEn || ''}`.toLowerCase()
            if (!hay.includes(q)) return false
          }
          return true
        })
        return jsonText({
          totalCatalog: SITE_METRICS.templateCount,
          matchedCount: filtered.length,
          templates: filtered.slice(0, limit).map(t => ({
            id: t.id,
            name: t.name,
            nameLocal: t.nameLocal || t.name,
            lang: t.lang,
            paper: t.defaultPaper || 'a4',
            atsTier: t.atsTier,
            archetype: t.archetype,
            editorUrl: `${origin}/editor?tpl=${encodeURIComponent(t.id)}`,
            detailUrl: `${origin}/t/${encodeURIComponent(t.id)}`,
          })),
          privateMcpSetupUrl: `${origin}/docs/mcp-setup`,
        })
      },
    )

    server.tool(
      'public_rubric_get',
      'Retrieve NoteCV recruiter 6-second review checklists, quantitative KPI criteria, and Before/After bullet rewrites across 33 native career playbooks (EN/ZH/JA/KO/DE/FR).',
      {
        slug: z.string().max(80).optional().describe('Exact playbook slug (e.g., qianduan, houduan, us-swe-ats, ja-shokumu)'),
        track: z.string().max(40).optional().describe('Track filter (tech, product, finance, design, academic, public, etc.)'),
        lang: z.enum(['zh', 'en', 'ja', 'ko', 'de', 'fr']).optional().describe('Preferred language'),
        keyword: z.string().max(80).optional().describe('Role/domain keyword search'),
      },
      async args => {
        const res = getCareerRubric(args)
        return jsonText({
          count: res.matched.length,
          rubrics: res.matched,
          availableSlugs: res.availableSlugs.slice(0, 35),
          communityHubUrl: `${origin}/community`,
        })
      },
    )

    server.tool(
      'public_mianjing_preview',
      'Preview anonymized real-world interview questions and grilled resume claims from NoteCV’s career community (read-only preview; connect private MCP /api/mcp with a cvk_* token for full Give-to-Get audit).',
      {
        track: z.string().max(40).optional().describe('Track filter (tech, product, finance, etc.)'),
        lang: z.enum(['zh', 'en']).optional().describe('Language filter'),
        claim: z.string().max(300).optional().describe('Optional resume bullet or skill claim to match against'),
      },
      async ({ track, lang, claim }) => {
        const res = await checkMianjingGrill(c.env.DB, null, { track, lang, claim, limit: 2 })
        return jsonText({
          mode: 'public_preview',
          hits: res.hits,
          note: 'Connect NoteCV private MCP (/api/mcp) with a personal cvk_* token to run full Give-to-Get mianjing_grill_check against your resumes.',
          setupUrl: `${origin}/docs/mcp-setup`,
        })
      },
    )

    server.tool(
      'public_global_rules',
      'Look up authoritative resume compliance rules across 9 hiring regions (US, UK, CA, AU, CN, JP, KR, DACH, FR): photo legality (EEOC/AGG/RGPD), US Letter vs A4 paper, page limits, red flags, and compliant templates.',
      {
        country: z
          .string()
          .max(16)
          .optional()
          .describe('Country/region code: US, UK, CA, AU, CN, JP, KR, DACH (or DE/AT/CH), FR. Omit to return all 9 regions.'),
      },
      async ({ country }) => {
        if (country?.trim()) {
          const hit = getGlobalResumeRule(country)
          if (!hit) {
            return jsonText({
              found: false,
              supportedCodes: GLOBAL_RESUME_RULES.map(r => r.code),
            })
          }
          return jsonText({
            found: true,
            rule: hit,
            interactiveToolUrl: `${origin}/tools/global-resume-rules`,
          })
        }
        return jsonText({
          count: GLOBAL_RESUME_RULES.length,
          rules: GLOBAL_RESUME_RULES,
          interactiveToolUrl: `${origin}/tools/global-resume-rules`,
        })
      },
    )

    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined })
    await server.connect(transport)
    return transport.handleRequest(c.req.raw)
  }
}
