// AI 建库访谈、按 JD 智能选取/成稿/批量海投/差距分析、AI 改稿与超页精简（condense）
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { composeResumeMd } from '../../../shared/compose'
import { resolveEffectiveEntitlements } from '../../_auth'
import { callLlm, extractJsonObject } from '../../_llm'
import { enforceResumeQuota, refundAiCredit } from '../../_quota'
import * as s from '../../schema'
import {
  dbOf,
  forbid,
  guardAi,
  isValidTemplateId,
  loadMasterBundle,
  now,
  ownMaster,
  safeWaitUntil,
  uid,
  type ApiEnv,
} from '../_ctx'

const CHAT_SYS = `你是 cvkit 简历建库访谈官。目标：通过对话收集用户的教育背景、实习/工作经历、项目、奖项、技能，建大简历条目库。
规则：
1. 每轮只问一个问题，简短友好；基于已答信息追问关键细节（时间/职责/成果数据/技术栈）；3-6 轮内完成。
2. 信息足够（教育+至少2段经历+技能）时输出：先一行 "DONE"，再输出 JSON：
{"items":[{"section":"education|internship|project|award|skill|selfeval","title":"条目标题","variants":[{"label":"版本名","contentMd":"- 要点（markdown，加粗 ** 强调）"}]}]}
3. 同一经历若可区分侧重（偏前端/偏后端/偏算法/偏管理），给 2 个 variant，label 写明侧重。
4. 信息不足时只输出下一个问题，不要输出 DONE。`

async function genResume(
  c: any,
  masterId: string,
  jd: string,
  templateId: string,
  title: string | undefined,
  targetPages: number | null,
  preloaded?: { bundle: Awaited<ReturnType<typeof loadMasterBundle>>; checkQuota: boolean },
) {
  if (preloaded?.checkQuota !== false) {
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) throw Object.assign(new Error('quota'), { quota: true })
  }
  const bundle = preloaded?.bundle ?? await loadMasterBundle(dbOf(c), masterId)
  const { items, variantsByItem } = bundle
  if (!items.length) throw Object.assign(new Error('empty'), { empty: true })

  const vMap = new Map<string, any>()
  for (const vs of Object.values(variantsByItem)) {
    for (const v of vs) vMap.set(v.id, v)
  }
  const pool = items.map(it => ({
    itemId: it.id,
    section: it.section,
    title: it.title,
    variants: (variantsByItem[it.id] ?? []).map(v => ({ variantId: v.id, label: v.label, contentMd: v.contentMd.slice(0, 500) })),
  }))

  const pageConstraint = typeof targetPages === 'number' && targetPages >= 1
    ? targetPages === 1
      ? '目标篇幅严格控制在 1 页 A4：精选 4-6 条最相关经历，每段正文精炼至 2-4 条要点，严禁啰嗦超页。'
      : `目标篇幅为 ${targetPages} 页 A4：精选约 ${Math.min(10, targetPages * 5)} 条高相关经历，合理展开量化细节以充实 ${targetPages} 页版面。`
    : '典型 4-8 条，最多 9 条。'

  const prompt = `你是顶级简历写手。下面候选人的「大简历条目池」（每条含多版本写法）和目标「岗位 JD」。
请完成：1) 选最合适的条目与版本（覆盖池中存在的每一种 section，按简历顺序）；2) ${pageConstraint} 3) 把每段内容按 JD 改写成最终简历文本（突出 JD 关键词、量化成果、删无关）；4) 起简历标题。
输出严格 JSON：{"title":"...","selections":[{"itemId":"...","variantId":"...","section":"...","contentMd":"改写后的 markdown（列表用 -，加粗 **）","reason":"一句"}]}。itemId/variantId 只能取自给定 id；contentMd 是给模板的正文，不要再写 ## 小节标题。
JD：${jd.slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`

  const llm = await callLlm(c.env, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    tag: 'jdgen',
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) throw Object.assign(new Error(llm.error), { llm: true, status: llm.status })

  const j = extractJsonObject<{ title?: string; selections?: any[] }>(llm.text)
  if (!j) throw Object.assign(new Error('AI JSON 解析失败'), { llm: true })

  const byItem = new Map(items.map(x => [x.id, x]))
  const firstVar = new Map<string, any>()
  for (const p of pool) if (p.variants.length) firstVar.set(p.itemId, p.variants[0])

  const rawPicks = (j.selections || []).map((p: any) => {
    if (vMap.get(p.variantId)?.itemId === p.itemId) return p
    if (byItem.has(p.itemId)) {
      const v = firstVar.get(p.itemId)
      return v ? { ...p, variantId: v.variantId } : null
    }
    return null
  }).filter(Boolean)
  // 按 itemId 去重，避免 LLM 返回重复项触发 resume_selection 主键冲突留下孤儿行
  const seenItemIds = new Set<string>()
  const picks = rawPicks.filter((p: any) => {
    if (seenItemIds.has(p.itemId)) return false
    seenItemIds.add(p.itemId)
    return true
  })
  if (!picks.length) throw new Error('AI 未产出有效选取')

  const rid = uid()
  const ts = now()
  const resumeTitle = title || j.title || `定制简历-${jd.slice(0, 12)}`
  await dbOf(c).insert(s.resume).values({
    id: rid, userId: c.get('userId'), masterId, templateId, title: resumeTitle,
    targetJd: jd.slice(0, 500), targetPages: targetPages ?? null, contentMd: '', createdAt: ts, updatedAt: ts,
  })
  const composeItems: any[] = []
  for (const [i, p] of picks.entries()) {
    const it = byItem.get(p.itemId)!
    const v = vMap.get(p.variantId)
    await dbOf(c).insert(s.resumeSelection).values({ resumeId: rid, itemId: p.itemId, variantId: p.variantId, ord: i, overridesJson: '{}' })
    composeItems.push({ section: p.section || it.section, title: it.title, contentMd: p.contentMd || v?.contentMd || '', ord: i })
  }
  const contentMd = composeResumeMd({ title: resumeTitle, items: composeItems })
  await dbOf(c).update(s.resume).set({ contentMd }).where(eq(s.resume.id, rid))
  return { id: rid, title: resumeTitle, count: picks.length }
}

export function registerAiRoutes(app: Hono<ApiEnv>) {
  app.post('/master/chat', async c => {
    const { messages } = await c.req.json().catch(() => ({})) as any
    if (!Array.isArray(messages)) return c.json({ error: 'missing messages' }, 400)
    const g = await guardAi(c, 'chat', 15)
    if (!g.ok) return g.res
    const llm = await callLlm(c.env, {
      messages: [
        { role: 'system', content: CHAT_SYS },
        ...messages.slice(-20).map((m: any) => ({ role: (m.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user', content: String(m.content).slice(0, 3000) })),
      ],
      temperature: 0.4,
      tag: 'chat',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return c.json({ error: llm.error, code: llm.code }, llm.status as any)
    }
    let items: any[] | null = null
    if (llm.text.includes('DONE')) {
      const parsed = extractJsonObject<{ items?: any[] }>(llm.text)
      if (Array.isArray(parsed?.items)) items = parsed.items
    }
    const reply = llm.text.split('DONE')[0].trim() || (items ? '已整理完成，可一键入库。' : llm.text)
    return c.json({ reply, items })
  })

  app.post('/jd/select', async c => {
    const { masterId, jd, targetPages } = await c.req.json().catch(() => ({})) as any
    if (!masterId || !jd) return c.json({ error: 'missing masterId/jd' }, 400)
    if (!await ownMaster(c, masterId)) return forbid(c)
    const { items, variantsByItem } = await loadMasterBundle(dbOf(c), masterId)
    if (!items.length) return c.json({ error: '大简历为空，先建条目' }, 400)
    const g = await guardAi(c, 'jdselect', 10)
    if (!g.ok) return g.res
    const pool = items.map(it => ({
      itemId: it.id, section: it.section, title: it.title,
      variants: (variantsByItem[it.id] ?? []).map(v => ({ variantId: v.id, label: v.label, preview: v.contentMd.slice(0, 200) })),
    }))
    const pageHint = typeof targetPages === 'number' && targetPages >= 1
      ? `目标篇幅为 ${targetPages} 页 A4：${targetPages === 1 ? '严格精选 4-6 条最相关经历与精简版本，确保一页装下' : `精选约 ${Math.min(10, targetPages * 5)} 条高相关条目，充分利用 ${targetPages} 页篇幅`}。`
      : '典型 4-8 条。'
    const prompt = `你是求职简历顾问。下面是一个候选人的大简历条目池（每条含多个版本写法）和目标岗位 JD。
请为该岗位挑选最合适的条目与版本。要求：覆盖池中存在的每一种 section（education/internship/project/award/skill/selfeval 有几类就至少各选一条），${pageHint}输出严格 JSON：{"selections":[{"itemId":"...","variantId":"...","reason":"一句话理由"}]}，按简历出现顺序排列，只从给出的 id 中选，最多 10 条。
JD：${String(jd).slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      tag: 'jdselect',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return c.json({ error: llm.error, code: llm.code }, llm.status as any)
    }
    const parsed = extractJsonObject<{ selections?: any[] }>(llm.text)
    if (!parsed || !Array.isArray(parsed.selections)) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return c.json({ error: 'AI JSON 解析失败' }, 502)
    }
    const vIds = new Map(pool.flatMap(p => p.variants.map((v: any) => [v.variantId, p.itemId])))
    const selections = parsed.selections
      .filter((p: any) => vIds.get(p.variantId) === p.itemId)
      .map((p: any, i: number) => ({ itemId: p.itemId, variantId: p.variantId, ord: i, reason: String(p.reason || '') }))
    return c.json({ selections })
  })

  app.post('/jd/generate', async c => {
    const { masterId, jd, templateId, title, targetPages } = await c.req.json().catch(() => ({})) as any
    if (!masterId || !jd || !templateId) return c.json({ error: 'missing masterId/jd/templateId' }, 400)
    if (!isValidTemplateId(String(templateId))) return c.json({ error: 'invalid templateId' }, 400)
    if (!await ownMaster(c, masterId)) return forbid(c)
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) return c.json({ error: '云端简历份数已达上限，升级会员可建更多', code: 'quota' }, 403)
    const bundle = await loadMasterBundle(dbOf(c), masterId)
    if (!bundle.items.length) return c.json({ error: '大简历为空，先用 AI 建库或导入简历' }, 400)
    const g = await guardAi(c, 'gen', 5)
    if (!g.ok) return g.res
    const tp = typeof targetPages === 'number' && targetPages >= 1 && targetPages <= 10 ? Math.round(targetPages) : null
    try {
      return c.json(await genResume(c, masterId, String(jd), String(templateId), title, tp, { bundle, checkQuota: false }), 201)
    } catch (e: any) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      if (e?.quota) return c.json({ error: '云端简历份数已达上限，升级会员可建更多', code: 'quota' }, 403)
      if (e?.empty) return c.json({ error: '大简历为空，先用 AI 建库或导入简历' }, 400)
      if (e?.forbid) return forbid(c)
      return c.json({ error: String(e?.message || e) }, (e?.status || 502) as any)
    }
  })

  app.post('/jd/batch', async c => {
    const { masterId, templateId, jds, targetPages } = await c.req.json().catch(() => ({})) as any
    if (!masterId || !templateId || !Array.isArray(jds) || !jds.length) return c.json({ error: 'missing params' }, 400)
    if (!isValidTemplateId(String(templateId))) return c.json({ error: 'invalid templateId' }, 400)
    if (!await ownMaster(c, masterId)) return forbid(c)
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) return c.json({ error: '云端简历份数已达上限，升级会员可建更多', code: 'quota' }, 403)
    const bundle = await loadMasterBundle(dbOf(c), masterId)
    if (!bundle.items.length) return c.json({ error: '大简历为空，先用 AI 建库或导入简历' }, 400)
    const list = jds.slice(0, 5).map(x => String(x).trim()).filter(Boolean)
    if (!list.length) return c.json({ error: 'missing params' }, 400)
    const g = await guardAi(c, 'gen', 5)
    if (!g.ok) return g.res
    const tp = typeof targetPages === 'number' && targetPages >= 1 && targetPages <= 10 ? Math.round(targetPages) : null
    const results: any[] = []
    for (const jd of list) {
      try { results.push({ jd: jd.slice(0, 40), ok: true, ...(await genResume(c, masterId, jd, templateId, undefined, tp, { bundle, checkQuota: true })) }) }
      catch (e: any) { results.push({ jd: jd.slice(0, 40), ok: false, error: e?.quota ? '份数达上限' : String(e?.message || e).slice(0, 80) }) }
    }
    if (results.length && results.every(r => !r.ok)) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    }
    return c.json({ results })
  })

  app.post('/jd/gap', async c => {
    const { masterId, jd } = await c.req.json().catch(() => ({})) as any
    if (!masterId || !jd) return c.json({ error: 'missing masterId/jd' }, 400)
    if (!await ownMaster(c, masterId)) return forbid(c)
    const g = await guardAi(c, 'jdgap', 10)
    if (!g.ok) return g.res
    const { items, variantsByItem } = await loadMasterBundle(dbOf(c), masterId)
    const pool = items.map(it => ({ section: it.section, title: it.title, previews: (variantsByItem[it.id] ?? []).map(v => v.contentMd.slice(0, 120)) }))
    const prompt = `你是求职顾问。对照候选人「大简历素材库」和目标「岗位 JD」，输出差距分析报告，markdown 格式：
## 匹配现状
- 已覆盖的 JD 要点（最多5条，各一行）
## 关键缺口
- JD 要求但素材库没有的（每条注明：缺口 + 建议补法）
## 改写建议
- 现有素材如何向该 JD 靠拢表达（最多3条）
大简历素材库：${JSON.stringify(pool).slice(0, 10000) || '（空）'}
岗位 JD：${String(jd).slice(0, 2000)}`
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      tag: 'jdgap',
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return c.json({ error: llm.error, code: llm.code }, llm.status as any)
    }
    return c.json({ report: llm.text })
  })

  app.post('/ai', async c => {
    const { action, text, jd } = await c.req.json().catch(() => ({})) as any
    const safeText = String(text ?? '').slice(0, 20_000)
    const safeJd = String(jd ?? '').slice(0, 3_000)
    const prompts: Record<string, string> = {
      perf: `润色下面这段简历内容，使其更专业、有结果导向（保留 markdown 格式，只返回润色后文本）：\n${safeText}`,
      gen: `根据下面信息写一段简历 markdown（小节 ##、要点 -、加粗 **）：\n${safeText}${safeJd ? `\n目标岗位：${safeJd}` : ''}`,
      proof: `校对下面简历文本的错别字与语病，返回修正后的文本（保留 markdown 格式）：\n${safeText}`,
      score: `你是简历评估专家。给下面这份简历打分并输出：
总分：X/100
分项：内容完整度 X/30、岗位匹配 X/25、表达质量 X/25、格式规范 X/20
Top3 问题（各一行，指出具体位置）：
简历文本：
${safeText}`,
      translate: `把下面简历内容翻译成${safeJd || '英文'}（保留 markdown 格式）：\n${safeText}`,
      fill: `你是中文简历专家。检查下面这份简历缺了哪些中文简历常见必备小节（自我评价、荣誉奖项、技能特长、求职意向等），只为缺失的小节生成 markdown 内容（## 小节标题 + - 要点），已有的小节不要重复生成。如果都不缺，返回"无需补充"。简历文本：\n${safeText}`,
      edit: `你是简历改写助手。按「修改指令」直接改写下面这份完整简历，返回改写后的完整 markdown（保留 ## 小节/- 列表/**加粗** 与 ::: 布局指令行原样不动）：
修改指令：${safeJd || '整体优化'}
简历文本：
${safeText}`,
      fix: `你是简历修改专家。下面「评分意见」和「简历文本」，请按意见逐项修复，返回修复后的完整简历 markdown（保留格式）：
评分意见：${safeJd || '整体提升'}
简历文本：\n${safeText}`,
      condense: `你是顶级简历控页编辑。下面这份简历超出目标页数，请在不丢失核心技术栈、量化指标与关键项目结果的前提下，精炼措辞并合并冗余要点（重点压缩占用高度最高的小节），严格保留全部 ## 小节标题与 ::: 布局指令行原样不动。只返回精简后的完整 markdown：
控页诊断：${safeJd || '目标 1 页 A4'}
简历文本：
${safeText}`,
    }
    if (typeof action !== 'string' || !Object.hasOwn(prompts, action)) {
      return c.json({ error: 'unknown action' }, 400)
    }
    const prompt = prompts[action]
    const g = await guardAi(c, 'ai', 20)
    if (!g.ok) return g.res
    const llm = await callLlm(c.env, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      tag: `ai:${action}`,
      userId: c.get('userId'),
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (!llm.ok) {
      await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
      return c.json({ error: llm.error, code: llm.code }, llm.status as any)
    }
    return c.json({ text: llm.text })
  })
}
