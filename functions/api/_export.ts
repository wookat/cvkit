// POST /api/export — 服务端导出入口（旧 VPS cvrender 隧道已下线清理，待按 docs/RENDER_REDESIGN.md 接入新渲染服务）
// 共用接口签名保持稳定，供 /api/export、/api/thumb/:tpl 与 MCP (_mcp.ts) 调用。

export interface RenderResult {
  bytes: Uint8Array
  pageCount?: number
  contentHeightPx?: number
}

// 统一渲染出口（新渲染引擎接入前返回 null 并写入 __render_err = 'renderer_unconfigured'）
export async function renderSelfContained(
  c: any,
  _contentHtml: string,
  _style: string,
  _type: 'pdf' | 'png' | 'docx',
  _brand = false,
  _fullPaper = false
): Promise<Uint8Array | null> {
  ;(c as any).__render_err = 'renderer_unconfigured'
  return null
}

export default function exportRoute() {
  return async (c: any) => {
    const k = `rl:exp:${c.get('userId') || c.req.header('cf-connecting-ip') || 'anon'}`
    const n = Number(await c.env.UPSTASH_KV.get(k) || 0) + 1
    await c.env.UPSTASH_KV.put(k, String(n), { expirationTtl: 60 })
    if (n > 10) return c.json({ error: '操作太频繁，请稍后再试', code: 'rate' }, 429)

    return c.json({
      error: '新渲染服务重构中（见 docs/RENDER_REDESIGN.md），请先使用前端「打印 PDF」',
      code: 'renderer_unconfigured',
    }, 501)
  }
}
