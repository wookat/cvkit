// 四条验收门 = CI 硬门（每个阶段都必须通过）
//   门0a Biome 静态代码规范与无障碍检查（0 errors）
//   门0b TypeScript 全仓类型检查（noImplicitAny: true）
//   门1+3 Vitest 全套（序列化不变量 / 后端契约 / 设计系统 WCAG & 焦点陷阱 / 路由 / 分类）
//   门2 归一化渲染一致（mth(orig) == mth(canon) 114/114 零回归）
// 用法: node scripts/gate.mjs   —— 任一门不过 exit 1
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
mkdirSync(join(ROOT, '.cache'), { recursive: true })
const esbuild = join(ROOT, 'node_modules/.bin/esbuild' + (process.platform === 'win32' ? '.cmd' : ''))
const run = (cmd) => { console.log(`$ ${cmd}`); execSync(cmd, { stdio: 'inherit', cwd: ROOT }) }

// 渲染引擎打包
run(`"${esbuild}" "${join(ROOT, 'scripts/mth-entry.ts')}" --bundle --format=esm --outfile="${join(ROOT, '.cache/mth-bundle.mjs')}"`)
// serial 归一化器打包
run(`"${esbuild}" "${join(ROOT, 'web/src/core/serial/normalize.ts')}" --bundle --format=esm --outfile="${join(ROOT, '.cache/norm-bundle.mjs')}"`)

// 门0a: Biome 代码规范与无障碍检查
run('npm run lint')
// 门0b: 全仓库 TypeScript 静态类型检查
run('npm run typecheck')
// 门1+3: vitest 全套（不变量 + 编辑块 + 契约 + 设计系统）
run('npx vitest run --config vitest.config.ts')
// 门2: 渲染比对
run('node scripts/verify-render.mjs')
console.log('全部验收门通过')
