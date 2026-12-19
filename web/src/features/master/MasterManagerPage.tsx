// 独立大简历母库管理中心：全宽多版本 CRUD、按区块筛选与关键词检索、免登录 .md/.txt 直接拆分导入
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useRepo } from '../../core/useRepo'
import { parseMarkdownToMasterItems } from '../../core/mdImport'
import { useFeedback } from '../../components/Feedback'
import type { ItemVariant, MasterItem, MasterSummary } from '../../../../shared/types'
import MasterItemCard, { SECTIONS, SEC_LABEL } from './MasterItemCard'

export default function MasterManagerPage({
  masterId,
  masters,
  onSelectMaster,
  onMastersChanged,
  onRequireLogin,
  onGoTemplates,
}: {
  masterId: string
  masters: MasterSummary[]
  onSelectMaster: (id: string) => void
  onMastersChanged: (preferredId?: string) => void
  onRequireLogin?: (reason: string) => void
  onGoTemplates?: () => void
}) {
  const { isAuthed } = useAuth()
  const repo = useRepo()
  const { toast, confirm, prompt } = useFeedback()

  const [items, setItems] = useState<MasterItem[]>([])
  const [variants, setVariants] = useState<Record<string, ItemVariant[]>>({})
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [secFilter, setSecFilter] = useState<string>('all')
  const [q, setQ] = useState('')
  const [newSec, setNewSec] = useState<string>('project')
  const [newTitle, setNewTitle] = useState('')
  const [newMd, setNewMd] = useState('')

  const currentMaster = masters.find(m => m.id === masterId) ?? null

  const loadBundle = async (mid: string) => {
    if (!mid) {
      setItems([])
      setVariants({})
      return
    }
    setLoading(true)
    try {
      const b = await repo.masterBundle(mid)
      setItems(b.items ?? [])
      setVariants(b.variantsByItem ?? {})
    } catch (e: any) {
      toast('加载母库失败：' + String(e?.message || e), 'error')
    }
    setLoading(false)
  }

  useEffect(() => {
    loadBundle(masterId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterId, repo])

  const countsBySec = useMemo(() => {
    const c: Record<string, number> = { all: items.length }
    for (const it of items) c[it.section] = (c[it.section] || 0) + 1
    return c
  }, [items])

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return items.filter(it => {
      if (secFilter !== 'all' && it.section !== secFilter) return false
      if (!kw) return true
      if (it.title.toLowerCase().includes(kw)) return true
      return (variants[it.id] ?? []).some(
        v => v.label.toLowerCase().includes(kw) || v.contentMd.toLowerCase().includes(kw),
      )
    })
  }, [items, variants, secFilter, q])

  const handleCreateMaster = async () => {
    const name = await prompt('新建大简历母库名称', `大简历 ${masters.length + 1}`, '如 2026 秋招主库 / 前端方向')
    if (!name?.trim()) return
    const m = await repo.createMaster(name.trim())
    onMastersChanged(m.id)
    toast(`已新建母库「${m.name}」`, 'success')
  }

  const handleRenameMaster = async () => {
    if (!currentMaster) return
    const name = await prompt('重命名母库', currentMaster.name)
    if (!name?.trim() || name.trim() === currentMaster.name) return
    await repo.renameMaster(currentMaster.id, name.trim())
    onMastersChanged(currentMaster.id)
    toast('母库名称已更新', 'success')
  }

  const handleDeleteMaster = async () => {
    if (!currentMaster) return
    if (masters.length <= 1) {
      toast('至少保留一个大简历母库', 'error')
      return
    }
    const ok = await confirm(
      `确认删除母库「${currentMaster.name}」及其全部 ${items.length} 条经历？\n已生成的简历正文不会丢失，但会解除母库关联。`,
      { title: '删除大简历母库', danger: true },
    )
    if (!ok) return
    await repo.deleteMaster(currentMaster.id)
    const fallback = masters.find(m => m.id !== currentMaster.id)?.id
    onMastersChanged(fallback)
    toast('已删除母库')
  }

  const handleImportFile = async (f: File) => {
    const lower = f.name.toLowerCase()
    setImporting(true)
    try {
      if (lower.endsWith('.md') || lower.endsWith('.txt')) {
        const text = await f.text()
        const parsed = parseMarkdownToMasterItems(text)
        if (!parsed.length) {
          toast('文件中未检测到可导入的正文内容', 'error')
          setImporting(false)
          return
        }
        let targetId = masterId
        if (!targetId) {
          const m = await repo.createMaster(f.name.replace(/\.[^.]+$/, '') || '导入母库')
          targetId = m.id
          onMastersChanged(m.id)
        }
        for (const p of parsed) {
          const it = await repo.createItem(targetId, { section: p.section, title: p.title })
          await repo.createVariant(it.id, { label: '导入默认', contentMd: p.contentMd })
        }
        await loadBundle(targetId)
        toast(`已免登录拆分导入 ${parsed.length} 条经历到当前母库`, 'success')
      } else {
        if (!isAuthed) {
          onRequireLogin?.('导入 PDF/DOCX 并由 AI 结构化建库需先登录 Zalize 账号；.md/.txt 可直接免登录导入。')
          setImporting(false)
          return
        }
        const buf = new Uint8Array(await f.arrayBuffer())
        let bin = ''
        for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
        const m = await api.importMaster({ filename: f.name, data: btoa(bin) })
        onMastersChanged(m.id)
        toast(`AI 已解析并新建母库「${m.name}」`, 'success')
      }
    } catch (e: any) {
      toast('导入失败：' + String(e?.message || e).slice(0, 120), 'error')
    }
    setImporting(false)
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      {/* 顶栏：母库切换与管理操作 */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">大简历母库管理</h2>
          <p className="text-xs cv-sub mt-0.5">
            沉淀一次全部经历与多岗位写法版本（前端版/后端版/精简版），去模板中心任意选皮肤即可一键拼装。
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="当前管理的母库"
            className="cv-input text-xs"
            value={masterId}
            onChange={e => onSelectMaster(e.target.value)}
          >
            {masters.map(m => (
              <option key={m.id} value={m.id}>
                {m.name}{m.storage === 'local' && isAuthed ? ' (本地)' : ''}
              </option>
            ))}
          </select>
          <button className="cv-btn cv-btn-ghost text-xs" onClick={handleCreateMaster}>+ 新建母库</button>
          <button className="cv-btn cv-btn-ghost text-xs" disabled={!currentMaster} onClick={handleRenameMaster}>重命名</button>
          <button
            className="cv-btn cv-btn-ghost text-xs text-red-500"
            disabled={!currentMaster || masters.length <= 1}
            onClick={handleDeleteMaster}
          >
            删除母库
          </button>
          <label className="cv-btn cv-btn-primary text-xs cursor-pointer">
            {importing ? '导入中…' : '导入 .md/.txt 或 PDF'}
            <input
              type="file"
              accept=".md,.txt,.pdf,.docx"
              className="hidden"
              onChange={async e => {
                const f = e.target.files?.[0]
                if (f) await handleImportFile(f)
                e.target.value = ''
              }}
            />
          </label>
          {onGoTemplates && (
            <button className="cv-btn cv-btn-ghost text-xs" onClick={onGoTemplates}>去选模板拼装 →</button>
          )}
        </div>
      </div>

      {/* 快速新增条目 */}
      <div className="cv-card p-4 space-y-2.5">
        <div className="text-xs font-semibold">快速添加经历条目</div>
        <div className="flex gap-2 flex-wrap">
          <select
            aria-label="新条目分类"
            className="cv-input text-xs"
            value={newSec}
            onChange={e => setNewSec(e.target.value)}
          >
            {SECTIONS.map(s => <option key={s} value={s}>{SEC_LABEL[s]}</option>)}
          </select>
          <input
            className="cv-input text-xs flex-1 min-w-[200px]"
            placeholder="条目标题（如：字节跳动 · 前端实习生 / 分布式 KV 存储）"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
          />
          <button
            className="cv-btn cv-btn-primary text-xs"
            disabled={!masterId || !newTitle.trim()}
            onClick={async () => {
              if (!masterId || !newTitle.trim()) return
              const it = await repo.createItem(masterId, { section: newSec, title: newTitle.trim() })
              const v = await repo.createVariant(it.id, {
                label: '默认',
                contentMd: newMd.trim() || '- 核心职责与量化成果…',
              })
              setItems(prev => [...prev, it])
              setVariants(prev => ({ ...prev, [it.id]: [v] }))
              setNewTitle('')
              setNewMd('')
              toast('已添加到母库', 'success')
            }}
          >
            + 添加条目
          </button>
        </div>
        <textarea
          className="cv-input w-full text-xs h-16 font-mono"
          placeholder="可选：直接填写默认版本的 Markdown 要点（支持 **加粗** 与列表）…"
          value={newMd}
          onChange={e => setNewMd(e.target.value)}
        />
      </div>

      {/* 分类筛选 + 关键词搜索 */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          className={`cv-nav text-xs ${secFilter === 'all' ? 'cv-nav-on' : ''}`}
          onClick={() => setSecFilter('all')}
        >
          全部 ({countsBySec.all || 0})
        </button>
        {SECTIONS.map(s => (
          <button
            key={s}
            className={`cv-nav text-xs ${secFilter === s ? 'cv-nav-on' : ''}`}
            onClick={() => setSecFilter(s)}
          >
            {SEC_LABEL[s]} ({countsBySec[s] || 0})
          </button>
        ))}
        <input
          aria-label="搜索母库条目"
          className="cv-input text-xs ml-auto w-56"
          placeholder="搜索标题 / 版本名 / 正文…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
      </div>

      {/* 条目列表 */}
      {loading ? (
        <div className="text-center text-xs cv-sub py-10">加载母库中…</div>
      ) : !filtered.length ? (
        <div className="cv-card p-8 text-center text-xs cv-sub">
          {items.length
            ? '没有匹配的经历条目，试试切换分类或清空搜索词。'
            : '当前母库还是空的——你可以在上方手动添加经历，或直接免登录导入 .md / .txt 简历自动拆分。'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map(it => (
            <MasterItemCard
              key={it.id}
              item={it}
              variants={variants[it.id] ?? []}
              onSaveItem={async (title, section) => {
                await repo.updateItem(it.id, { title, section })
                setItems(prev => prev.map(x => (x.id === it.id ? { ...x, title, section } : x)))
                toast('已保存条目标题', 'success')
              }}
              onDeleteItem={async () => {
                const ok = await confirm(`确认删除条目「${it.title}」及其全部写法版本？`, {
                  title: '删除母库条目',
                  danger: true,
                })
                if (!ok) return
                await repo.deleteItem(it.id)
                setItems(prev => prev.filter(x => x.id !== it.id))
                toast('已删除条目')
              }}
              onAddVariant={async (label, contentMd) => {
                const v = await repo.createVariant(it.id, { label, contentMd })
                setVariants(prev => ({ ...prev, [it.id]: [...(prev[it.id] ?? []), v] }))
                toast('已添加写法版本', 'success')
              }}
              onSaveVariant={async (v, label, contentMd) => {
                await repo.updateVariant(v.id, { label, contentMd })
                setVariants(prev => ({
                  ...prev,
                  [it.id]: (prev[it.id] ?? []).map(x => (x.id === v.id ? { ...x, label, contentMd } : x)),
                }))
                toast('版本已保存', 'success')
              }}
              onDeleteVariant={async vid => {
                await repo.deleteVariant(vid)
                setVariants(prev => ({
                  ...prev,
                  [it.id]: (prev[it.id] ?? []).filter(x => x.id !== vid),
                }))
                toast('已删除写法版本')
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
