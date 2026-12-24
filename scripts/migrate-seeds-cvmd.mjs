// 一次性全量迁移 160 套模板种子 (public/seeds/tpl/*.json) 与范文 (public/seeds/ex/*.json) 至 CVMD 1.0
// 内置迁移前后 linkedom DOM 结构与纯文本 100% 守恒校验，任意偏差直接中止并报错。
// 用法: node scripts/migrate-seeds-cvmd.mjs [--dry-run]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { build } from 'esbuild'
import { parseHTML } from 'linkedom/worker'

const DRY_RUN = process.argv.includes('--dry-run')
const ROOT = fileURLToPath(new URL('..', import.meta.url))
const TPL_DIR = join(ROOT, 'public/seeds/tpl')
const EX_DIR = join(ROOT, 'public/seeds/ex')

const bundleOut = join(tmpdir(), 'cvkit-cvmd-migrate-bundle.mjs')
await build({
  stdin: {
    contents: `
      export { convertResumeDOM } from './shared/mth/render.ts'
      export { migrateLegacyCodeCvMd, hasLegacyCodeCvSyntax } from './shared/cvmdMigrate.ts'
    `,
    resolveDir: ROOT,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: bundleOut,
})

const { convertResumeDOM, migrateLegacyCodeCvMd, hasLegacyCodeCvSyntax } = await import(
  pathToFileURL(bundleOut).href
)

function snapshotDom(md) {
  const { document } = parseHTML('<!doctype html><html><body></body></html>')
  const dom = convertResumeDOM(md, document)
  const q = sel => dom.querySelectorAll(sel).length
  const imgs = Array.from(dom.querySelectorAll('img')).map(el => ({
    alt: el.getAttribute('alt') || '',
    src: el.getAttribute('src') || '',
  }))
  const flexStyles = Array.from(dom.querySelectorAll('.flex-layout-item')).map(
    el => el.getAttribute('style') || '',
  )
  return {
    h1: q('h1'),
    h2: q('h2'),
    h3: q('h3'),
    h4: q('h4'),
    modules: q('.resume-module'),
    head: q('.head-layout'),
    main: q('.main-layout'),
    flex: q('.flex-layout'),
    flexItems: q('.flex-layout-item'),
    ul: q('ul'),
    ol: q('ol'),
    li: q('li'),
    table: q('table'),
    svg: q('svg'),
    bg: q('span.font-bg'),
    imgs,
    flexStyles,
    text: (dom.textContent || '').replace(/[\s\u00a0]+/g, ' ').trim(),
  }
}

const targets = [
  ...readdirSync(TPL_DIR)
    .filter(f => f.endsWith('.json'))
    .sort()
    .map(f => ({ label: `tpl/${f}`, path: join(TPL_DIR, f) })),
  ...readdirSync(EX_DIR)
    .filter(f => f.endsWith('.json'))
    .sort()
    .map(f => ({ label: `ex/${f}`, path: join(EX_DIR, f) })),
]

let migratedCount = 0
let unchangedCount = 0
const diffs = []

for (const item of targets) {
  const rawJson = readFileSync(item.path, 'utf8')
  const data = JSON.parse(rawJson)
  const beforeMd = String(data.content || '')
  const afterMd = migrateLegacyCodeCvMd(beforeMd)

  // 1. 幂等性校验
  if (migrateLegacyCodeCvMd(afterMd) !== afterMd) {
    diffs.push({ label: item.label, reason: 'not idempotent' })
    continue
  }
  // 2. 不应残留旧语法（除非处于代码块或白名单外未知 icon）
  if (hasLegacyCodeCvSyntax(afterMd)) {
    diffs.push({ label: item.label, reason: 'still has legacy syntax' })
    continue
  }

  // 3. DOM 守恒校验
  const sBefore = snapshotDom(beforeMd)
  const sAfter = snapshotDom(afterMd)
  const keys = Object.keys(sBefore)
  const badKeys = keys.filter(k => JSON.stringify(sBefore[k]) !== JSON.stringify(sAfter[k]))
  if (badKeys.length > 0) {
    diffs.push({
      label: item.label,
      reason: `DOM mismatch on [${badKeys.join(', ')}]`,
      before: Object.fromEntries(badKeys.map(k => [k, sBefore[k]])),
      after: Object.fromEntries(badKeys.map(k => [k, sAfter[k]])),
    })
    continue
  }

  if (afterMd !== beforeMd) {
    migratedCount++
    if (!DRY_RUN) {
      data.content = afterMd
      const pretty = rawJson.includes('\n  ')
      writeFileSync(item.path, pretty ? `${JSON.stringify(data, null, 2)}\n` : JSON.stringify(data), 'utf8')
    }
  } else {
    unchangedCount++
  }
}

console.log(
  `CVMD 1.0 seed migration (${DRY_RUN ? 'DRY-RUN' : 'WRITE'}): total=${targets.length} migrated=${migratedCount} unchanged=${unchangedCount} diffs=${diffs.length}`,
)
if (diffs.length) {
  for (const d of diffs.slice(0, 10)) {
    console.error('DIFF:', d.label, d.reason)
    if (d.before) console.error('  before:', JSON.stringify(d.before).slice(0, 220))
    if (d.after) console.error('  after :', JSON.stringify(d.after).slice(0, 220))
  }
  process.exit(1)
}
