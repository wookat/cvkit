// 批量现代化与去开源化升级全部 114 套存量模板（清零 !important、将 mm 物理单位转为自适应 px/Token、清除历史开源品牌词）
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const CSS_DIR = resolve(process.cwd(), 'public/css')
const TPL_DIR = resolve(process.cwd(), 'public/seeds/tpl')
const MM_TO_PX = 96 / 25.4

let cssUpdated = 0
for (const file of readdirSync(CSS_DIR).filter(f => f.startsWith('style_') && f.endsWith('.css'))) {
  const full = join(CSS_DIR, file)
  const orig = readFileSync(full, 'utf8')
  let next = orig
    // 1. 移除全部 !important（皮肤样式位于 common.css 之后加载，保持正常层叠优先级）
    .replace(/\s*!important\b/gi, '')
    // 2. 将 A4 硬编码尺寸转为支持 A4 / US Letter 的纸幅变量，其余 mm 按 96dpi 精确换算为 px
    .replace(/(-?\d+(?:\.\d+)?)mm\b/gi, (_m, rawNum) => {
      const n = Number(rawNum)
      if (n === 210) return 'var(--paper-width, 794px)'
      if (n === 297) return 'var(--paper-height, 1123px)'
      if (n === 220) return '106%'
      return `${Math.round(n * MM_TO_PX)}px`
    })
  if (next !== orig) {
    writeFileSync(full, next, 'utf8')
    cssUpdated++
  }
}

let seedUpdated = 0
for (const file of readdirSync(TPL_DIR).filter(f => f.endsWith('.json'))) {
  const full = join(TPL_DIR, file)
  const orig = readFileSync(full, 'utf8')
  const next = orig
    .replace(/https?:\/\/(?:www\.)?codecv\.top[^\s)"']*/gi, 'https://example.dev/portfolio')
    .replace(/https?:\/\/github\.com\/acmenlei[^\s)"']*/gi, 'https://github.com/lin-dev')
    .replace(/acmenlei/gi, 'lin-dev')
    .replace(/CodeCV/gi, '个人作品集')
    .replace(/小C/g, '林见微')
    .replace(/掘金签约作者/g, '技术专栏作者')
    .replace(/掘金/g, '技术社区')
  if (next !== orig) {
    // 校验仍为合法 JSON
    JSON.parse(next)
    writeFileSync(full, next, 'utf8')
    seedUpdated++
  }
}

console.log(`upgraded css=${cssUpdated}, scrubbed seeds=${seedUpdated}`)
