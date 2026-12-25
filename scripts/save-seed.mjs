// 供批量生产子智能体写入标准 Seed JSON（自动从 template-manifest.mjs 同步全部元数据，杜绝字段漂移）
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { TEMPLATE_MANIFEST } from './template-manifest.mjs'

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
const TPL_DIR = resolve(ROOT, 'public/seeds/tpl')
const BY_ID = new Map(TEMPLATE_MANIFEST.map(m => [m.id, m]))

export function writeFlagshipSeed(id, contentMd) {
  const sp = BY_ID.get(id)
  if (!sp) throw new Error(`Unknown template id in manifest: ${id}`)
  mkdirSync(TPL_DIR, { recursive: true })
  const seed = {
    name: sp.name,
    nameEn: sp.nameEn,
    slug: sp.slug,
    archetype: sp.archetype,
    tier: 'flagship',
    lang: sp.lang,
    region: sp.region,
    scenarioId: sp.scenarioId,
    scenarioGroup: sp.scenarioGroup,
    industry: sp.industry,
    style: sp.style,
    hasPhoto: sp.hasPhoto,
    pages: sp.pages,
    ats: sp.ats,
    defaultPaper: sp.defaultPaper,
    primaryColor: sp.primaryColor,
    primaryBgColor: sp.primaryBgColor,
    font: sp.font,
    lineHeight: sp.lineHeight,
    tags: sp.tags,
    description: sp.desc,
    content: `${String(contentMd || '').trim()}\n`,
  }
  const dest = join(TPL_DIR, `${id}.json`)
  writeFileSync(dest, `${JSON.stringify(seed, null, 2)}\n`, 'utf8')
  return dest
}
