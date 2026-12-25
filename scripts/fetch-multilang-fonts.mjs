// 拉取自托管开源 OFL 多语种字体分片（Noto Sans JP / Noto Sans KR / Inter latin+latin-ext）
// 写入 public/fonts/slices/ 并安全追加至 public/fonts/resume-fonts.css（幂等可重跑）
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = process.cwd()
const SLICE_DIR = resolve(ROOT, 'public/fonts/slices')
const CSS_PATH = resolve(ROOT, 'public/fonts/resume-fonts.css')
const MARKER_START = '/* === MULTILANG_OFL_FONTS_START === */'
const MARKER_END = '/* === MULTILANG_OFL_FONTS_END === */'

const FONT_SPECS = [
  {
    name: 'Inter',
    cssUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap',
    prefix: 'inter',
    // Keep latin & latin-ext slices (covers en / de / fr diacritics cleanly)
    subsetFilter: comment => /\/\*\s*(?:latin|latin-ext)\s*\*\//i.test(comment),
  },
  {
    name: 'Noto Sans JP',
    cssUrl: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&display=swap',
    prefix: 'noto-jp',
    subsetFilter: () => true,
  },
  {
    name: 'Noto Sans KR',
    cssUrl: 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap',
    prefix: 'noto-kr',
    subsetFilter: () => true,
  },
]

const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': CHROME_UA } })
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
      return res
    } catch (err) {
      if (i === retries - 1) throw err
      await new Promise(r => setTimeout(r, 400 * (i + 1)))
    }
  }
}

async function run() {
  mkdirSync(SLICE_DIR, { recursive: true })
  const blocks = []
  let downloaded = 0
  let cached = 0

  for (const spec of FONT_SPECS) {
    console.log(`Fetching CSS for ${spec.name}...`)
    const cssText = await (await fetchWithRetry(spec.cssUrl)).text()
    const re = /(\/\*[^*]*\*\/\s*)?@font-face\s*\{[^}]+\}/g
    const matches = [...cssText.matchAll(re)]
    const tasks = []

    for (const m of matches) {
      const comment = m[1] || ''
      const block = m[0]
      if (!spec.subsetFilter(comment)) continue
      const urlMatch = block.match(/url\((https:\/\/[^)]+\.woff2)\)/)
      if (!urlMatch) continue
      const remoteUrl = urlMatch[1]
      const hash = createHash('sha1').update(remoteUrl).digest('hex').slice(0, 12)
      const fileName = `${spec.prefix}-${hash}.woff2`
      const localPath = resolve(SLICE_DIR, fileName)
      const localUrl = `/fonts/slices/${fileName}`
      tasks.push({ remoteUrl, localPath, localUrl, block })
    }

    // Download with concurrency = 12
    const CONC = 12
    for (let i = 0; i < tasks.length; i += CONC) {
      const batch = tasks.slice(i, i + CONC)
      await Promise.all(
        batch.map(async t => {
          if (existsSync(t.localPath)) {
            cached++
            return
          }
          const buf = Buffer.from(await (await fetchWithRetry(t.remoteUrl)).arrayBuffer())
          writeFileSync(t.localPath, buf)
          downloaded++
        }),
      )
    }

    for (const t of tasks) {
      blocks.push(t.block.replace(t.remoteUrl, t.localUrl))
    }
    console.log(`  ${spec.name}: ${tasks.length} slices ready`)
  }

  let baseCss = readFileSync(CSS_PATH, 'utf8')
  const startIdx = baseCss.indexOf(MARKER_START)
  if (startIdx >= 0) {
    const endIdx = baseCss.indexOf(MARKER_END, startIdx)
    baseCss =
      endIdx >= 0
        ? `${baseCss.slice(0, startIdx).trimEnd()}\n`
        : `${baseCss.slice(0, startIdx).trimEnd()}\n`
  }

  const appended = `${baseCss.trimEnd()}\n\n${MARKER_START}\n${blocks.join('\n')}\n${MARKER_END}\n`
  writeFileSync(CSS_PATH, appended, 'utf8')
  console.log(`Done! downloaded=${downloaded}, cached=${cached}, totalBlocks=${blocks.length}`)
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
