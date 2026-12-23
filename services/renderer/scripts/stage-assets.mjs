// 为 cvkit-render 整理仅包含排版渲染必需的静态资源（CSS / 字体 / 头像占位图片），排除 _headers/_redirects/covers/seeds
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const serviceDir = resolve(here, '..')
const publicDir = resolve(serviceDir, '../../public')
const outDir = resolve(serviceDir, '.assets')

const ENTRIES = ['common.css', 'iconfont.colors.css', 'css', 'fonts', 'images']

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

for (const name of ENTRIES) {
  const src = resolve(publicDir, name)
  if (!existsSync(src)) {
    throw new Error(`Missing required render asset: ${src}`)
  }
  cpSync(src, resolve(outDir, name), { recursive: true })
}

console.log(`Staged render assets into ${outDir}`)
