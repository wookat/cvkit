// 独立大简历母库主控台：母库切换/AI建库/共享文件导入 + 正确序位新增表单 + 右侧宽敞 Drawer 多版本编辑
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ItemVariant, MasterItem, MasterSummary, SectionKey } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useAuth } from '../../core/auth'
import { navigate } from '../../core/router'
import { useMasterImport } from '../../core/useMasterImport'
import { useRepo } from '../../core/useRepo'
import {
  Badge,
  Button,
  Card,
  Drawer,
  DropdownMenu,
  EmptyState,
  Icon,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '../../design-system'
import MasterItemCard, { SEC_LABEL, SECTIONS, VariantInlineEditor } from './MasterItemCard'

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
  const fileRef = useRef<HTMLInputElement>(null)

  const [items, setItems] = useState<MasterItem[]>([])
  const [variants, setVariants] = useState<Record<string, ItemVariant[]>>({})
  const [loading, setLoading] = useState(false)
  const [secFilter, setSecFilter] = useState<string>('all')
  const [q, setQ] = useState('')

  // 快速添加条目状态
  const [newSec, setNewSec] = useState<SectionKey>('project')
  const [newTitle, setNewTitle] = useState('')
  const [newMd, setNewMd] = useState('')
  const [adding, setAdding] = useState(false)

  // 右侧多版本编辑 Drawer 状态
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSec, setEditSec] = useState<SectionKey>('project')
  const [newVarLabel, setNewVarLabel] = useState('')
  const [newVarMd, setNewVarMd] = useState('')

  const currentMaster = masters.find(m => m.id === masterId) ?? null
  const editingItem = items.find(i => i.id === editingId) ?? null

  const loadBundle = useCallback(
    async (mid: string) => {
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
      } catch (e: unknown) {
        toast(`加载母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
      } finally {
        setLoading(false)
      }
    },
    [repo, toast],
  )

  useEffect(() => {
    void loadBundle(masterId)
  }, [masterId, loadBundle])

  const { importing, importFile } = useMasterImport({
    onImported: newMid => {
      onMastersChanged(newMid)
      void loadBundle(newMid)
    },
    onRequireLogin,
  })

  const openItemDrawer = (it: MasterItem) => {
    setEditingId(it.id)
    setEditTitle(it.title)
    setEditSec((it.section as SectionKey) || 'other')
    setNewVarLabel('')
    setNewVarMd('')
  }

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
    try {
      const m = await repo.createMaster(name.trim())
      onMastersChanged(m.id)
      toast(`已新建母库「${m.name}」`, 'success')
    } catch (e: unknown) {
      toast(`新建母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleRenameMaster = async () => {
    if (!currentMaster) return
    const name = await prompt('重命名母库', currentMaster.name)
    if (!name?.trim() || name.trim() === currentMaster.name) return
    try {
      await repo.renameMaster(currentMaster.id, name.trim())
      onMastersChanged(currentMaster.id)
      toast('母库名称已更新', 'success')
    } catch (e: unknown) {
      toast(`重命名失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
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
    try {
      await repo.deleteMaster(currentMaster.id)
      const fallback = masters.find(m => m.id !== currentMaster.id)?.id
      onMastersChanged(fallback)
      toast('已删除母库')
    } catch (e: unknown) {
      toast(`删除母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleAddItem = async () => {
    if (!masterId || !newTitle.trim()) return
    setAdding(true)
    try {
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
    } catch (e: unknown) {
      toast(`添加失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setAdding(false)
    }
  }

  const handleSaveItem = async (itemId: string, title: string, section: SectionKey) => {
    try {
      await repo.updateItem(itemId, { title, section })
      setItems(prev => prev.map(x => (x.id === itemId ? { ...x, title, section } : x)))
      toast('已保存条目信息', 'success')
    } catch (e: unknown) {
      toast(`保存失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleDeleteItem = async (it: MasterItem) => {
    const ok = await confirm(`确认删除条目「${it.title}」及其全部写法版本？`, {
      title: '删除母库条目',
      danger: true,
    })
    if (!ok) return
    try {
      await repo.deleteItem(it.id)
      setItems(prev => prev.filter(x => x.id !== it.id))
      if (editingId === it.id) setEditingId(null)
      toast('已删除条目')
    } catch (e: unknown) {
      toast(`删除失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleAddVariant = async (itemId: string, label: string, contentMd: string) => {
    try {
      const v = await repo.createVariant(itemId, { label, contentMd })
      setVariants(prev => ({ ...prev, [itemId]: [...(prev[itemId] ?? []), v] }))
      toast('已添加写法版本', 'success')
    } catch (e: unknown) {
      toast(`添加版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleSaveVariant = async (itemId: string, v: ItemVariant, label: string, contentMd: string) => {
    try {
      await repo.updateVariant(v.id, { label, contentMd })
      setVariants(prev => ({
        ...prev,
        [itemId]: (prev[itemId] ?? []).map(x => (x.id === v.id ? { ...x, label, contentMd } : x)),
      }))
      toast('版本已保存', 'success')
    } catch (e: unknown) {
      toast(`保存版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleDeleteVariant = async (itemId: string, vid: string) => {
    try {
      await repo.deleteVariant(vid)
      setVariants(prev => ({
        ...prev,
        [itemId]: (prev[itemId] ?? []).filter(x => x.id !== vid),
      }))
      toast('已删除写法版本')
    } catch (e: unknown) {
      toast(`删除版本失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      {/* 隐藏文件导入框 */}
      <input
        ref={fileRef}
        type="file"
        accept=".md,.txt,.pdf,.docx"
        className="hidden"
        onChange={async e => {
          const f = e.target.files?.[0]
          if (f) await importFile(f)
          e.target.value = ''
        }}
      />

      {/* 顶栏：母库切换、AI 建库、文件导入与管理操作 */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-atelier-serif font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight">
              大简历母库
            </h1>
            <Badge tone="neutral" size="md">
              {items.length} 条经历
            </Badge>
          </div>
          <p className="text-xs sm:text-[13px] text-[var(--ink-secondary)]">
            一次沉淀全部经历与多岗位写法版本（前端版 / 后端版 / 精简版），选好模板即可一键拼装。
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Select
            aria-label="当前管理的母库"
            wrapperClassName="min-w-[160px]"
            className="h-9 py-1 text-xs"
            value={masterId}
            onChange={e => onSelectMaster(e.target.value)}
          >
            {masters.map(m => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.storage === 'local' && isAuthed ? ' (本地)' : ''}
              </option>
            ))}
          </Select>

          <Button
            variant="accent"
            size="md"
            icon="sparkles"
            onClick={() => {
              if (!isAuthed) {
                onRequireLogin?.('AI 访谈建库需要调用云端大模型，登录 Zalize 账号即可免费使用。')
                return
              }
              navigate({ page: 'builder' })
            }}
          >
            AI 建库
          </Button>

          <Button
            variant="primary"
            size="md"
            icon="upload"
            loading={importing}
            onClick={() => fileRef.current?.click()}
          >
            导入简历
          </Button>

          <DropdownMenu
            align="right"
            trigger={({ open, toggle }) => (
              <Button
                variant="secondary"
                size="md"
                icon="more-horizontal"
                aria-label="更多母库操作"
                aria-expanded={open}
                aria-haspopup="menu"
                onClick={toggle}
              />
            )}
            items={[
              { id: 'new', label: '新建母库', icon: 'plus', onSelect: () => void handleCreateMaster() },
              {
                id: 'rename',
                label: '重命名当前母库',
                icon: 'edit',
                disabled: !currentMaster,
                onSelect: () => void handleRenameMaster(),
              },
              ...(onGoTemplates
                ? [
                    {
                      id: 'templates',
                      label: '去模板中心拼装',
                      icon: 'layout-grid' as const,
                      onSelect: onGoTemplates,
                    },
                  ]
                : []),
              {
                id: 'delete',
                label: '删除当前母库',
                icon: 'trash',
                danger: true,
                dividerBefore: true,
                disabled: !currentMaster || masters.length <= 1,
                onSelect: () => void handleDeleteMaster(),
              },
            ]}
          />
        </div>
      </div>

      {/* 快速新增经历条目（桌面与移动端均遵循 分类+标题 -> Markdown要点 -> 底部提交按钮 的自然阅读流） */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[var(--ink-primary)]">快速添加经历条目</h2>
          <span className="text-[11px] text-[var(--ink-muted)]">支持 .md / .txt 免登录导入或手动录入</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-2.5">
          <Select
            label="所属模块"
            value={newSec}
            onChange={e => setNewSec(e.target.value as SectionKey)}
          >
            {SECTIONS.map(s => (
              <option key={s} value={s}>
                {SEC_LABEL[s]}
              </option>
            ))}
          </Select>
          <Input
            label="条目标题"
            placeholder="如：字节跳动 · 前端实习生 / 分布式 KV 存储引擎"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && newTitle.trim()) void handleAddItem()
            }}
          />
        </div>

        <Textarea
          label="默认版本 Markdown 要点（可选）"
          className="h-20 font-atelier-mono text-xs"
          placeholder="- 核心职责与量化成果（支持 **加粗** 与列表）…"
          value={newMd}
          onChange={e => setNewMd(e.target.value)}
        />

        <div className="flex items-center justify-end">
          <Button
            variant="primary"
            size="md"
            icon="plus"
            loading={adding}
            disabled={!masterId || !newTitle.trim()}
            onClick={() => void handleAddItem()}
          >
            添加到母库
          </Button>
        </div>
      </Card>

      {/* 分类筛选 + 关键词搜索 */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap py-0.5 min-w-0">
          <button
            type="button"
            onClick={() => setSecFilter('all')}
            className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer transition-colors ${
              secFilter === 'all'
                ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
                : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            全部 ({countsBySec.all || 0})
          </button>
          {SECTIONS.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => setSecFilter(s)}
              className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer transition-colors ${
                secFilter === s
                  ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
                  : 'bg-[var(--surface-card)] text-[var(--ink-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
              }`}
            >
              {SEC_LABEL[s]} ({countsBySec[s] || 0})
            </button>
          ))}
        </div>

        <div className="relative sm:ml-auto sm:w-60 shrink-0">
          <Icon
            name="search"
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none"
          />
          <input
            type="search"
            aria-label="搜索母库条目"
            placeholder="搜索标题 / 版本 / 正文…"
            value={q}
            onChange={e => setQ(e.target.value)}
            className="w-full h-9 pl-8 pr-3 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] text-xs focus:outline-none focus:border-[var(--accent-fg)] focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>
      </div>

      {/* 条目列表 */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : !filtered.length ? (
        <EmptyState
          icon="layers"
          title={items.length ? '没有匹配的经历条目' : '当前母库还是空的'}
          description={
            items.length
              ? '试试切换分类筛选或清空搜索关键词。'
              : '你可以在上方录入第一段经历，或免登录导入 .md / .txt 文件自动拆分建库。'
          }
          action={
            items.length ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSecFilter('all')
                  setQ('')
                }}
              >
                清空筛选
              </Button>
            ) : (
              <Button variant="primary" size="sm" icon="upload" onClick={() => fileRef.current?.click()}>
                导入 .md / .txt / PDF 简历
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map(it => (
            <MasterItemCard
              key={it.id}
              item={it}
              variants={variants[it.id] ?? []}
              onOpenDrawer={() => openItemDrawer(it)}
              onSaveItem={(title, section) => handleSaveItem(it.id, title, section)}
              onDeleteItem={() => handleDeleteItem(it)}
              onAddVariant={(label, contentMd) => handleAddVariant(it.id, label, contentMd)}
              onSaveVariant={(v, label, contentMd) => handleSaveVariant(it.id, v, label, contentMd)}
              onDeleteVariant={vid => handleDeleteVariant(it.id, vid)}
            />
          ))}
        </div>
      )}

      {/* 右侧 560px 宽敞多版本编辑 Drawer */}
      <Drawer
        open={Boolean(editingItem)}
        onClose={() => setEditingId(null)}
        title={editingItem?.title || '编辑条目'}
        description="为同一段经历维护多套岗位写法，去编辑器勾选时可自由切换版本。"
        side="right"
        widthClass="w-full max-w-[560px]"
        footer={
          editingItem ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                icon="trash"
                className="mr-auto text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
                onClick={() => void handleDeleteItem(editingItem)}
              >
                删除条目
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                完成关闭
              </Button>
            </>
          ) : null
        }
      >
        {editingItem && (
          <div className="space-y-5">
            {/* 基本信息 */}
            <div className="space-y-3 pb-4 border-b border-[var(--border-default)]">
              <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2.5">
                <Select
                  label="所属模块"
                  value={editSec}
                  onChange={e => setEditSec(e.target.value as SectionKey)}
                >
                  {SECTIONS.map(s => (
                    <option key={s} value={s}>
                      {SEC_LABEL[s]}
                    </option>
                  ))}
                </Select>
                <Input
                  label="条目标题"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleSaveItem(editingItem.id, editTitle.trim() || editingItem.title, editSec)}
                >
                  保存基础信息
                </Button>
              </div>
            </div>

            {/* 全部写法版本 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                  已有写法版本（{(variants[editingItem.id] ?? []).length}）
                </h3>
                <span className="text-[11px] text-[var(--ink-muted)]">支持 Markdown 与加粗指标</span>
              </div>
              {(variants[editingItem.id] ?? []).map(v => (
                <VariantInlineEditor
                  key={v.id}
                  variant={v}
                  tall
                  canDelete={(variants[editingItem.id] ?? []).length > 1}
                  onSave={(l, m) => handleSaveVariant(editingItem.id, v, l, m)}
                  onDelete={() => handleDeleteVariant(editingItem.id, v.id)}
                />
              ))}
            </div>

            {/* 新增版本 */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--border-default)]">
              <h3 className="text-xs font-semibold text-[var(--ink-primary)]">新增岗位写法版本</h3>
              <Input
                label="版本名称"
                placeholder="如：前端大厂版 / 后端高并发版 / 一页精简版"
                value={newVarLabel}
                onChange={e => setNewVarLabel(e.target.value)}
              />
              <Textarea
                label="Markdown 正文"
                className="h-28 font-atelier-mono text-xs"
                placeholder="- 用 STAR 法则突出面向该岗位的核心成果…"
                value={newVarMd}
                onChange={e => setNewVarMd(e.target.value)}
              />
              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  icon="plus"
                  disabled={!newVarLabel.trim() || !newVarMd.trim()}
                  onClick={async () => {
                    if (!newVarLabel.trim() || !newVarMd.trim()) return
                    await handleAddVariant(editingItem.id, newVarLabel.trim(), newVarMd.trim())
                    setNewVarLabel('')
                    setNewVarMd('')
                  }}
                >
                  添加此版本
                </Button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
