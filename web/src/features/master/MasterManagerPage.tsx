// Figma Studio UI3 个人「大简历母库」三态一体工作台：分块与分支 / 完整大简历预览与下载 / 人生修改时间线 + 口语 AI 补充 + 按 JD 自选模板派生
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { parseBibtexToMasterItems } from '../../../../shared/bibtexParser'
import type {
  ItemVariant,
  MasterActivityActor,
  MasterActivityItem,
  MasterAgentMutation,
  MasterDerivedResumeRef,
  MasterItem,
  MasterSummary,
  SectionKey,
  VariantKind,
} from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId, localStore } from '../../core/localStore'
import { navigate, type MasterViewTab } from '../../core/router'
import { useMasterImport } from '../../core/useMasterImport'
import { useRepo } from '../../core/useRepo'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
import {
  Badge,
  Button,
  Dialog,
  Drawer,
  DropdownMenu,
  EmptyState,
  FilterBar,
  Icon,
  Input,
  SearchInput,
  Select,
  Skeleton,
  Switch,
  Tabs,
  Textarea,
} from '../../design-system'
import { SORTED_CATALOG_ENTRIES, templateMeta } from '../resume/composer'
import JdTailorPanel from './JdTailorPanel'
import MasterAgentDock from './MasterAgentDock'
import MasterItemCard, { SEC_DOT_COLOR, SEC_LABEL, sectionLabel, SECTIONS, VariantInlineEditor } from './MasterItemCard'
import MasterPreviewPane from './MasterPreviewPane'
import MasterProfileHeaderCard from './MasterProfileHeaderCard'
import { computeMasterReadiness } from './masterReadiness'
import MasterReadinessRibbon from './MasterReadinessRibbon'
import MasterSpokenCapture from './MasterSpokenCapture'
import MasterTimelinePane from './MasterTimelinePane'

const DEFAULT_MASTER_NAMES = new Set([
  '我的大简历',
  '我的大简历 (本地)',
  '我的大简历母库',
  '我的简历母库',
  '默认母库',
  'My Master CV',
])

const DERIVE_PRESETS_EN = [
  '1-Page Concise',
  'Backend & Scale',
  'Frontend & UX',
  'AI / ML Research',
  'Product & Growth',
  'Executive Impact',
] as const

const DERIVE_PRESETS = [
  '应届校招版',
  '体制/国企通用版',
  '行政/职能版',
  '医护/临床版',
  '后端高并发版',
  '前端大厂版',
  '算法科研版',
  '一页精简版',
  '英文专业版',
] as const

export default function MasterManagerPage({
  masterId,
  masters,
  initialTab,
  initialOpenCapture,
  initialOpenJd,
  initialOpenAi,
  initialPrefill,
  onSelectMaster,
  onMastersChanged,
  onRequireLogin,
  onGoTemplates,
}: {
  masterId: string
  masters: MasterSummary[]
  initialTab?: MasterViewTab
  initialOpenCapture?: boolean
  initialOpenJd?: boolean
  initialOpenAi?: boolean
  initialPrefill?: string
  onSelectMaster: (id: string) => void
  onMastersChanged: (preferredId?: string) => void
  onRequireLogin?: (reason: string) => void
  onGoTemplates?: () => void
}) {
  const { isAuthed } = useAuth()
  const { locale } = useI18n()
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const mc = wc.master
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const repo = useRepo()
  const { toast, confirm, prompt } = useFeedback()
  const fileRef = useRef<HTMLInputElement>(null)

  const [viewTab, setViewTab] = useState<MasterViewTab>(initialTab ?? 'blocks')
  const [splitPreview, setSplitPreview] = useState(true)
  const [activeItemId, setActiveItemId] = useState<string | null>(null)
  const [scrollTriggerSeq, setScrollTriggerSeq] = useState(0)
  const [selectedVariantByItem, setSelectedVariantByItem] = useState<Record<string, string>>({})
  const [agentDockOpen, setAgentDockOpen] = useState(Boolean(initialOpenAi))
  const [bundleMaster, setBundleMaster] = useState<MasterSummary | null>(null)
  const [items, setItems] = useState<MasterItem[]>([])
  const [variants, setVariants] = useState<Record<string, ItemVariant[]>>({})
  const [derivedResumes, setDerivedResumes] = useState<MasterDerivedResumeRef[]>([])
  const [loading, setLoading] = useState(false)
  const [secFilter, setSecFilter] = useState<string>('all')
  const [q, setQ] = useState('')

  // 个人档案名片保存状态
  const [savingHeader, setSavingHeader] = useState(false)

  // 修改时间线状态
  const [activities, setActivities] = useState<MasterActivityItem[]>([])
  const [activitiesLoading, setActivitiesLoading] = useState(false)
  const [timelineOrder, setTimelineOrder] = useState<'desc' | 'asc'>('desc')
  const [timelineActor, setTimelineActor] = useState<MasterActivityActor | 'all'>('all')

  // 手动新增弹窗
  const [manualAddOpen, setManualAddOpen] = useState(false)
  const [newSec, setNewSec] = useState<SectionKey>('work')
  const [newTitle, setNewTitle] = useState('')
  const [newPeriod, setNewPeriod] = useState('')
  const [newUnified, setNewUnified] = useState(false)
  const [newMd, setNewMd] = useState('')
  const [adding, setAdding] = useState(false)

  // 居中宽屏多版本编辑 + AI 派生弹窗状态（替代难用的右侧窄侧边栏）
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSec, setEditSec] = useState<SectionKey>('project')
  const [editPeriod, setEditPeriod] = useState('')
  const [editUnified, setEditUnified] = useState(false)
  const [modalBranchTab, setModalBranchTab] = useState<string>('')
  const [newVarLabel, setNewVarLabel] = useState('')
  const [newVarMd, setNewVarMd] = useState('')
  const [deriveRole, setDeriveRole] = useState('')
  const [deriveHint, setDeriveHint] = useState('')
  const [deriving, setDeriving] = useState(false)

  // JD 派生 Drawer
  const [jdDrawerOpen, setJdDrawerOpen] = useState(Boolean(initialOpenJd))
  const [jdTargetPages, setJdTargetPages] = useState<number | null>(1)

  // Progressive-disclosure Academic BibTeX (.bib) Importer
  const [bibtexOpen, setBibtexOpen] = useState(false)
  const [bibtexRaw, setBibtexRaw] = useState('')
  const [bibtexAuthor, setBibtexAuthor] = useState('')
  const [bibtexImporting, setBibtexImporting] = useState(false)
  const bibFileRef = useRef<HTMLInputElement>(null)
  const bibtexPreview = useMemo(
    () => parseBibtexToMasterItems(bibtexRaw, { authorName: bibtexAuthor.trim() || undefined }),
    [bibtexRaw, bibtexAuthor],
  )

  const handleImportBibtex = async () => {
    if (!effectiveMasterId || bibtexPreview.length === 0 || bibtexImporting) return
    setBibtexImporting(true)
    try {
      for (const pub of bibtexPreview.slice(0, 30)) {
        const created = await repo.createItem(effectiveMasterId, {
          section: 'research',
          title: `${pub.venue}${pub.year ? ` (${pub.year})` : ''} · ${pub.title}`.slice(0, 120),
          period: pub.year || '',
          unified: true,
        })
        await repo.createVariant(created.id, {
          label: isEn ? 'Western Academic (IEEE/APA)' : '中文学术规范版',
          kind: 'origin',
          contentMd: isEn ? pub.markdownWestern : pub.markdownZh,
        })
        await repo.createVariant(created.id, {
          label: isEn ? 'Chinese Academic Format' : 'Western Academic (IEEE/APA)',
          kind: 'branch',
          contentMd: isEn ? pub.markdownZh : pub.markdownWestern,
        })
      }
      setBibtexOpen(false)
      setBibtexRaw('')
      setSecFilter('research')
      await refreshAll()
      onMastersChanged(effectiveMasterId)
      toast(
        isEn
          ? `Imported ${bibtexPreview.length} publication(s) into Research section`
          : `已成功导入 ${bibtexPreview.length} 篇学术发表至「科研与学术」板块`,
        'success',
      )
    } catch (e: unknown) {
      toast(`${isEn ? 'BibTeX import failed: ' : 'BibTeX 导入失败：'}${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setBibtexImporting(false)
    }
  }

  useEffect(() => {
    if (initialTab) setViewTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    if (initialOpenJd) setJdDrawerOpen(true)
  }, [initialOpenJd])

  useEffect(() => {
    if (initialOpenAi) setAgentDockOpen(true)
  }, [initialOpenAi])

  const effectiveMasterId = masters.some(m => m.id === masterId) ? masterId : (masters[0]?.id ?? masterId)
  const currentMaster = useMemo(
    () => (bundleMaster?.id === effectiveMasterId ? bundleMaster : null) ?? masters.find(m => m.id === effectiveMasterId) ?? null,
    [bundleMaster, masters, effectiveMasterId],
  )
  const editingItem = items.find(i => i.id === editingId) ?? null

  useEffect(() => {
    if (masters.length > 0 && effectiveMasterId && effectiveMasterId !== masterId) {
      onSelectMaster(effectiveMasterId)
    }
  }, [masters.length, effectiveMasterId, masterId, onSelectMaster])

  const bundleReqSeqRef = useRef(0)

  const loadBundle = useCallback(
    async (mid: string) => {
      const seq = ++bundleReqSeqRef.current
      if (!mid) {
        setBundleMaster(null)
        setItems([])
        setVariants({})
        setDerivedResumes([])
        return
      }
      setLoading(true)
      try {
        const b = await repo.masterBundle(mid)
        if (bundleReqSeqRef.current !== seq) return
        setBundleMaster(b.master ?? null)
        setItems(b.items ?? [])
        setVariants(b.variantsByItem ?? {})
        setDerivedResumes(b.derivedResumes ?? [])
      } catch (e: unknown) {
        if (bundleReqSeqRef.current !== seq) return
        toast(`加载母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
      } finally {
        if (bundleReqSeqRef.current === seq) setLoading(false)
      }
    },
    [repo, toast],
  )

  const loadActivities = useCallback(
    async (mid: string) => {
      if (!mid) {
        setActivities([])
        return
      }
      setActivitiesLoading(true)
      try {
        const rows = await repo.masterActivities(mid, {
          order: timelineOrder,
          actor: timelineActor,
          limit: 60,
        })
        setActivities(rows)
      } catch {
        setActivities([])
      } finally {
        setActivitiesLoading(false)
      }
    },
    [repo, timelineOrder, timelineActor],
  )

  useEffect(() => {
    void loadBundle(effectiveMasterId)
  }, [effectiveMasterId, loadBundle])

  useEffect(() => {
    if (viewTab === 'history') {
      void loadActivities(effectiveMasterId)
    }
  }, [viewTab, effectiveMasterId, loadActivities])

  const refreshAll = useCallback(() => {
    void loadBundle(effectiveMasterId)
    if (viewTab === 'history') void loadActivities(effectiveMasterId)
    onMastersChanged(effectiveMasterId)
  }, [effectiveMasterId, loadBundle, loadActivities, viewTab, onMastersChanged])

  const { importing, importFile } = useMasterImport({
    onImported: newMid => {
      onMastersChanged(newMid)
      void loadBundle(newMid)
    },
    onRequireLogin,
  })

  const openItemModal = (it: MasterItem, focusAiDerive = false) => {
    setEditingId(it.id)
    setEditTitle(it.title)
    setEditSec((it.section as SectionKey) || 'other')
    setEditPeriod(it.period || '')
    setEditUnified(Boolean(it.unified))
    setNewVarLabel('')
    setNewVarMd('')
    setDeriveRole('')
    setDeriveHint('')
    if (focusAiDerive) {
      setModalBranchTab('__derive__')
    } else {
      const itemVars = variants[it.id] ?? []
      const chosenId =
        selectedVariantByItem[it.id] ?? itemVars.find(v => v.kind === 'origin')?.id ?? itemVars[0]?.id ?? '__new__'
      setModalBranchTab(chosenId)
    }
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
      if (it.title.toLowerCase().includes(kw) || (it.period || '').toLowerCase().includes(kw)) return true
      return (variants[it.id] ?? []).some(
        v => v.label.toLowerCase().includes(kw) || v.contentMd.toLowerCase().includes(kw),
      )
    })
  }, [items, variants, secFilter, q])

  const handleCreateMaster = async () => {
    const name = await prompt('新建大简历母库名称', `大简历 ${masters.length + 1}`, '如 2026 秋招主库 / 第二成员大简历')
    if (!name?.trim()) return
    try {
      const m = await repo.createMaster(name.trim())
      onMastersChanged(m.id)
      toast(`已新建母库「${m.name}」`, 'success')
    } catch (e: unknown) {
      toast(`新建母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleCloneMaster = async () => {
    if (!currentMaster) return
    const name = await prompt('复制整库为新母库', `${currentMaster.name} 副本`, '输入新母库名称')
    if (!name?.trim()) return
    try {
      const copy = await repo.cloneMaster(currentMaster.id, name.trim())
      onMastersChanged(copy.id)
      toast(`已复制整库为「${copy.name}」`, 'success')
    } catch (e: unknown) {
      toast(`复制母库失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleRenameMaster = async () => {
    if (!currentMaster) return
    const name = await prompt('重命名母库', currentMaster.name)
    if (!name?.trim() || name.trim() === currentMaster.name) return
    try {
      await repo.renameMaster(currentMaster.id, name.trim())
      refreshAll()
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

  const handleSaveHeader = async (nextHeaderMd: string) => {
    if (!effectiveMasterId) return
    setSavingHeader(true)
    try {
      await repo.updateMaster(effectiveMasterId, { headerMd: nextHeaderMd })
      setBundleMaster(prev => (prev ? { ...prev, headerMd: nextHeaderMd } : prev))
      onMastersChanged(effectiveMasterId)
      toast('个人档案已保存（大简历预览已更新）', 'success')
    } catch (e: unknown) {
      toast(`保存失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSavingHeader(false)
    }
  }

  const handleSaveDefaultTemplate = async (templateId: string) => {
    if (!effectiveMasterId) return
    await repo.updateMaster(effectiveMasterId, { defaultTemplateId: templateId })
    setBundleMaster(prev => (prev ? { ...prev, defaultTemplateId: templateId } : prev))
    onMastersChanged(effectiveMasterId)
  }

  const handleSavePaperOpts = async (optsJson: string) => {
    if (!effectiveMasterId) return
    await repo.updateMaster(effectiveMasterId, { defaultPaperOptsJson: optsJson })
    setBundleMaster(prev => (prev ? { ...prev, defaultPaperOptsJson: optsJson } : prev))
  }

  const handleAddItem = async () => {
    if (!effectiveMasterId || !newTitle.trim()) return
    setAdding(true)
    try {
      const it = await repo.createItem(effectiveMasterId, {
        section: newSec,
        title: newTitle.trim(),
        period: newPeriod.trim(),
        unified: newUnified,
      })
      const v = await repo.createVariant(it.id, {
        label: '原始母本',
        kind: 'origin',
        contentMd: newMd.trim() || '- 核心职责与量化成果…',
      })
      setItems(prev => [...prev, it])
      setVariants(prev => ({ ...prev, [it.id]: [v] }))
      setNewTitle('')
      setNewPeriod('')
      setNewUnified(false)
      setNewMd('')
      setManualAddOpen(false)
      onMastersChanged(effectiveMasterId)
      toast('已添加到大简历母库', 'success')
    } catch (e: unknown) {
      toast(`添加失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setAdding(false)
    }
  }

  const handleSaveItem = async (
    itemId: string,
    title: string,
    section: SectionKey,
    period?: string,
    unified?: boolean,
  ) => {
    try {
      await repo.updateItem(itemId, {
        title,
        section,
        ...(period !== undefined ? { period } : {}),
        ...(unified !== undefined ? { unified } : {}),
      })
      setItems(prev =>
        prev.map(x =>
          x.id === itemId
            ? {
                ...x,
                title,
                section,
                ...(period !== undefined ? { period } : {}),
                ...(unified !== undefined ? { unified } : {}),
              }
            : x,
        ),
      )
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
      onMastersChanged(effectiveMasterId)
      toast('已删除条目')
    } catch (e: unknown) {
      toast(`删除失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleAddVariant = async (
    itemId: string,
    label: string,
    contentMd: string,
    kind: VariantKind = 'branch',
  ): Promise<ItemVariant | null> => {
    try {
      const v = await repo.createVariant(itemId, { label, kind, contentMd })
      setVariants(prev => ({ ...prev, [itemId]: [...(prev[itemId] ?? []), v] }))
      onMastersChanged(effectiveMasterId)
      toast('已添加写法分支', 'success')
      return v
    } catch (e: unknown) {
      toast(`添加分支失败：${e instanceof Error ? e.message : String(e)}`, 'error')
      return null
    }
  }

  const handleSaveVariant = async (
    itemId: string,
    v: ItemVariant,
    label: string,
    contentMd: string,
    kind?: VariantKind,
  ) => {
    try {
      await repo.updateVariant(v.id, { label, contentMd, ...(kind ? { kind } : {}) })
      setVariants(prev => ({
        ...prev,
        [itemId]: (prev[itemId] ?? []).map(x =>
          x.id === v.id ? { ...x, label, contentMd, ...(kind ? { kind } : {}) } : x,
        ),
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
      onMastersChanged(effectiveMasterId)
      toast('已删除写法分支')
    } catch (e: unknown) {
      toast(`删除分支失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleAiDeriveVariant = async (roleOverride?: string) => {
    if (!editingItem || deriving) return
    const targetRole = (roleOverride ?? deriveRole).trim()
    if (!targetRole) return
    setDeriving(true)
    try {
      const itemVars = variants[editingItem.id] ?? []
      const originVar = itemVars.find(v => v.kind === 'origin') ?? itemVars[0]
      const local = !isAuthed || isLocalId(editingItem.id)
      const res = await api.deriveMasterVariant({
        ...(local
          ? {
              itemSnapshot: {
                section: editingItem.section,
                title: editingItem.title,
                period: editingItem.period,
                sourceLabel: originVar?.label,
                sourceContentMd: originVar?.contentMd || editingItem.title,
              },
            }
          : {
              itemId: editingItem.id,
              sourceVariantId: originVar?.id,
            }),
        targetRole,
        styleHint: deriveHint.trim() || undefined,
        dryRun: false,
      })
      if (res.mode === 'cloud' && res.variant) {
        const created = res.variant
        setVariants(prev => ({ ...prev, [editingItem.id]: [...(prev[editingItem.id] ?? []), created] }))
        setModalBranchTab(created.id)
        setSelectedVariantByItem(prev => ({ ...prev, [editingItem.id]: created.id }))
      } else {
        const created = localStore.createVariant(
          editingItem.id,
          { label: res.label, kind: 'branch', contentMd: res.contentMd },
          'web_agent',
          'derive_variant',
        )
        setVariants(prev => ({ ...prev, [editingItem.id]: [...(prev[editingItem.id] ?? []), created] }))
        setModalBranchTab(created.id)
        setSelectedVariantByItem(prev => ({ ...prev, [editingItem.id]: created.id }))
      }
      setDeriveRole('')
      setDeriveHint('')
      onMastersChanged(effectiveMasterId)
      toast(`已 AI 派生新分支「${res.label}」`, 'success')
    } catch (e: unknown) {
      toast(`派生分支失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setDeriving(false)
    }
  }

  const handleApplyLocalAgentMutation = useCallback(
    (
      mut: MasterAgentMutation,
      idMaps: { itemIds: Map<string, string>; variantIds: Map<string, string> },
    ) => {
      if (!effectiveMasterId) return null
      const resolveItemId = (id: string) => idMaps.itemIds.get(id) ?? id
      const resolveVarId = (id: string) => idMaps.variantIds.get(id) ?? id

      if (mut.kind === 'settings') {
        localStore.updateMaster(
          effectiveMasterId,
          {
            ...(mut.name !== undefined ? { name: mut.name } : {}),
            ...(mut.defaultTemplateId !== undefined ? { defaultTemplateId: mut.defaultTemplateId } : {}),
            ...(mut.headerMd !== undefined ? { headerMd: mut.headerMd } : {}),
            ...(mut.defaultPaperOptsJson !== undefined ? { defaultPaperOptsJson: mut.defaultPaperOptsJson } : {}),
          },
          'web_agent',
        )
        void refreshAll()
        return null
      }
      if (mut.kind === 'add_item') {
        const createdItem = localStore.createItem(
          effectiveMasterId,
          {
            section: mut.item.section,
            title: mut.item.title,
            period: mut.item.period || '',
            unified: Boolean(mut.item.unified),
          },
          'web_agent',
        )
        if (mut.item.id) idMaps.itemIds.set(mut.item.id, createdItem.id)
        for (const [idx, v] of mut.item.variants.entries()) {
          const createdV = localStore.createVariant(
            createdItem.id,
            { label: v.label, kind: v.kind ?? (idx === 0 ? 'origin' : 'branch'), contentMd: v.contentMd },
            'web_agent',
          )
          if (v.id) idMaps.variantIds.set(v.id, createdV.id)
        }
        void refreshAll()
        return null
      }
      if (mut.kind === 'update_item') {
        localStore.updateItem(resolveItemId(mut.itemId), mut.patch, 'web_agent')
        void refreshAll()
        return null
      }
      if (mut.kind === 'delete_item') {
        localStore.deleteItem(resolveItemId(mut.itemId), 'web_agent')
        void refreshAll()
        return null
      }
      if (mut.kind === 'add_variant') {
        const createdV = localStore.createVariant(
          resolveItemId(mut.itemId),
          { label: mut.variant.label, kind: mut.variant.kind ?? 'branch', contentMd: mut.variant.contentMd },
          'web_agent',
          'derive_variant',
        )
        if (mut.variant.id) idMaps.variantIds.set(mut.variant.id, createdV.id)
        void refreshAll()
        return null
      }
      if (mut.kind === 'update_variant') {
        localStore.updateVariant(resolveVarId(mut.variantId), mut.patch, 'web_agent')
        void refreshAll()
        return null
      }
      if (mut.kind === 'delete_variant') {
        localStore.deleteVariant(resolveVarId(mut.variantId), 'web_agent')
        void refreshAll()
        return null
      }
      if (mut.kind === 'create_local_resume') {
        const r = localStore.createResume({
          masterId: effectiveMasterId,
          originKind: 'master_derived',
          templateId: mut.resume.templateId,
          title: mut.resume.title,
          targetJd: mut.resume.targetJd,
          contentMd: mut.resume.contentMd,
          targetPages: mut.resume.targetPages,
        })
        if (mut.resume.selections.length > 0) {
          localStore.saveSelections(
            r.id,
            mut.resume.selections.map(sel => ({
              ...sel,
              itemId: resolveItemId(sel.itemId),
              variantId: sel.variantId ? resolveVarId(sel.variantId) : sel.variantId,
            })),
          )
        }
        if (mut.resume.neutralPaperOpts && Object.keys(mut.resume.neutralPaperOpts).length > 0) {
          localStore.saveExtras(r.id, { paper_opts: JSON.stringify(mut.resume.neutralPaperOpts) })
        }
        void refreshAll()
        return { id: r.id, title: r.title || mut.resume.title }
      }
      return null
    },
    [effectiveMasterId, refreshAll],
  )

  const totalVariants = useMemo(
    () => Object.values(variants).reduce((sum, list) => sum + list.length, 0),
    [variants],
  )

  const readiness = useMemo(
    () =>
      computeMasterReadiness({
        hasProfileHeader: Boolean((currentMaster?.headerMd || '').trim()),
        items,
        totalVariants,
        derivedCount: derivedResumes.length,
      }),
    [currentMaster?.headerMd, items, totalVariants, derivedResumes.length],
  )

  const resolvedActiveItem = useMemo(
    () => filtered.find(it => it.id === activeItemId) ?? filtered[0] ?? null,
    [filtered, activeItemId],
  )

  const resolvedActiveBranchLabel = useMemo(() => {
    if (!resolvedActiveItem) return undefined
    const list = variants[resolvedActiveItem.id] ?? []
    const selId = selectedVariantByItem[resolvedActiveItem.id]
    const activeV =
      (selId ? list.find(v => v.id === selId) : undefined) ?? list.find(v => v.kind === 'origin') ?? list[0]
    if (!activeV) return undefined
    return activeV.kind === 'origin' ? `${isEn ? 'Origin' : '母本'} · ${activeV.label}` : activeV.label
  }, [resolvedActiveItem, variants, selectedVariantByItem, isEn])

  const triggerLocateItem = (itemId: string) => {
    setActiveItemId(itemId)
    setScrollTriggerSeq(n => n + 1)
  }

  const isSplitActive = splitPreview && viewTab === 'blocks' && !agentDockOpen

  const blocksContent = (
    <div className="space-y-4">
      {/* 方案 C 轻盈口语 AI 补充条 */}
      <MasterSpokenCapture
        masterId={effectiveMasterId}
        master={currentMaster}
        items={items}
        variants={variants}
        autoFocus={Boolean(initialOpenCapture)}
        initialPrefill={initialPrefill}
        onCommitted={refreshAll}
        onOpenManualAdd={() => setManualAddOpen(true)}
      />

      {/* 已从该大简历派生的岗位简历谱系 */}
      {derivedResumes.length > 0 && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/70 px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-primary)]">
              <Icon name="file-text" size={13.5} className="text-[var(--accent-fg)]" />
              <span>
                {isEn
                  ? `Tailored Resumes Derived from This Master CV (${derivedResumes.length})`
                  : `已由此大简历派生的岗位简历（${derivedResumes.length}）`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'resumes' })}
              className="text-[11.5px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
            >
              {isEn ? 'View all in My Resumes →' : '在「我的简历」查看全部 →'}
            </button>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {derivedResumes.slice(0, 6).map(r => {
              const tpl = templateMeta(r.templateId)
              const tplLbl = isEn && tpl?.nameEn ? tpl.nameEn : tpl?.name ?? r.templateId
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => navigate({ page: 'editor', resumeId: r.id })}
                  className="h-7 px-2.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-primary)] cursor-pointer transition-colors"
                >
                  <span className="truncate max-w-[150px] font-medium">{r.title || (isEn ? 'Tailored Resume' : '定制简历')}</span>
                  <span className="text-[10.5px] text-[var(--ink-muted)] truncate max-w-[120px]">{tplLbl}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* 方案 C 语义微色点胶囊筛选 + 搜索 */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <FilterBar className="flex-1">
          <button
            type="button"
            aria-pressed={secFilter === 'all'}
            onClick={() => setSecFilter('all')}
            className={`shrink-0 inline-flex items-center gap-1.5 text-[12.5px] font-medium px-3 h-8 rounded-full cursor-pointer transition-colors ${
              secFilter === 'all'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <span>{wc.common.all}</span>
            <span className="font-studio-mono text-[11px] opacity-80">{countsBySec.all || 0}</span>
          </button>
          {SECTIONS.map(s => {
            const cnt = countsBySec[s] || 0
            if (cnt === 0 && secFilter !== s && items.length > 0) return null
            const activePill = secFilter === s
            return (
              <button
                key={s}
                type="button"
                aria-pressed={activePill}
                onClick={() => setSecFilter(s)}
                className={`shrink-0 inline-flex items-center gap-1.5 text-[12.5px] font-medium px-3 h-8 rounded-full cursor-pointer transition-colors ${
                  activePill
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: SEC_DOT_COLOR[s] ?? '#64748B' }}
                />
                <span>{sectionLabel(s, locale)}</span>
                {cnt > 0 && <span className="font-studio-mono text-[11px] opacity-80">{cnt}</span>}
              </button>
            )
          })}
        </FilterBar>

        <SearchInput
          value={q}
          onChange={setQ}
          controlSize="sm"
          ariaLabel={isEn ? 'Search Master CV entries' : '搜索母库条目'}
          placeholder={isEn ? 'Search titles, dates, branches…' : '搜索标题 / 时间 / 分支…'}
          className="sm:w-52 shrink-0"
        />
      </div>

      {/* 经历卡片流（Stitch 方案二：点击卡片高亮并联动右侧 A4 实时纸面） */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : !filtered.length ? (
        <EmptyState
          icon="layers"
          title={items.length ? wc.progress.noMatchTitle : mc.emptyTitle}
          description={items.length ? wc.progress.noMatchDesc : mc.emptyDesc}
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
                {wc.progress.showAll}
              </Button>
            ) : (
              <div className="flex items-center gap-2.5 flex-wrap justify-center">
                <Button variant="primary" size="sm" icon="plus" onClick={() => setManualAddOpen(true)}>
                  {mc.addFirstExp}
                </Button>
                <Button variant="accent" size="sm" icon="upload" onClick={() => fileRef.current?.click()}>
                  {mc.importToBuild}
                </Button>
              </div>
            )
          }
        />
      ) : (
        <div className={`grid grid-cols-1 ${isSplitActive || agentDockOpen ? '' : 'md:grid-cols-2'} gap-3.5`}>
          {filtered.map(it => (
            <MasterItemCard
              key={it.id}
              item={it}
              variants={variants[it.id] ?? []}
              active={resolvedActiveItem?.id === it.id}
              splitLinked={isSplitActive}
              selectedVariantId={selectedVariantByItem[it.id]}
              onActivate={() => triggerLocateItem(it.id)}
              onSelectVariant={vid => {
                setSelectedVariantByItem(prev => ({
                  ...prev,
                  [it.id]: vid,
                }))
                triggerLocateItem(it.id)
              }}
              onOpenDrawer={() => openItemModal(it, false)}
              onOpenDerive={() => openItemModal(it, true)}
              onSaveItem={(title, section, period, unified) => handleSaveItem(it.id, title, section, period, unified)}
              onDeleteItem={() => handleDeleteItem(it)}
              onAddVariant={async (label, contentMd, kind) => {
                await handleAddVariant(it.id, label, contentMd, kind)
              }}
              onSaveVariant={(v, label, contentMd, kind) => handleSaveVariant(it.id, v, label, contentMd, kind)}
              onDeleteVariant={vid => handleDeleteVariant(it.id, vid)}
            />
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="max-w-[1320px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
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

      {/* 顶部清爽页头（方案 C 明朗轻盈 + 7 语种自适应） */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[24px] font-semibold tracking-normal leading-snug text-[var(--ink-primary)]">
              {currentMaster?.name && !DEFAULT_MASTER_NAMES.has(currentMaster.name) ? currentMaster.name : mc.defaultName}
            </h1>

            {masters.length > 1 && (
              <Select
                aria-label={mc.manage}
                controlSize="sm"
                wrapperClassName="min-w-[140px] max-w-[200px]"
                value={effectiveMasterId}
                onChange={e => onSelectMaster(e.target.value)}
              >
                {masters.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.storage === 'local' && isAuthed ? ` (${wc.common.local})` : ''}
                  </option>
                ))}
              </Select>
            )}

            <DropdownMenu
              align="left"
              trigger={({ open, toggle }) => (
                <Button
                  variant="ghost"
                  size="sm"
                  icon="more-horizontal"
                  aria-label={mc.manage}
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={toggle}
                >
                  {mc.manage}
                </Button>
              )}
              items={[
                {
                  id: 'new',
                  label: isEn ? 'New Master CV Library' : '新建独立母库（如为他人建库）',
                  icon: 'plus',
                  onSelect: () => void handleCreateMaster(),
                },
                {
                  id: 'clone',
                  label: isEn ? 'Duplicate entire library' : '复制整库为新母库',
                  icon: 'copy',
                  disabled: !currentMaster,
                  onSelect: () => void handleCloneMaster(),
                },
                {
                  id: 'rename',
                  label: isEn ? 'Rename library' : '重命名当前母库',
                  icon: 'edit',
                  disabled: !currentMaster,
                  onSelect: () => void handleRenameMaster(),
                },
                {
                  id: 'import',
                  label: importing
                    ? isEn
                      ? 'Importing…'
                      : '导入解析中…'
                    : isEn
                      ? 'Import old resume (PDF/Word/MD)'
                      : '导入旧简历（PDF/Word/MD）',
                  icon: 'upload',
                  dividerBefore: true,
                  onSelect: () => fileRef.current?.click(),
                },
                {
                  id: 'import-bibtex',
                  label: isEn ? 'Import Academic BibTeX (.bib)' : '导入学术发表 BibTeX (.bib)',
                  icon: 'book-open',
                  onSelect: () => setBibtexOpen(true),
                },
                {
                  id: 'builder',
                  label: isEn ? 'AI Interview Builder' : 'AI 多轮访谈建库',
                  icon: 'sparkles',
                  onSelect: () => {
                    if (!isAuthed) {
                      onRequireLogin?.(
                        isEn
                          ? 'Sign in to use the AI Interview Builder.'
                          : 'AI 多轮访谈建库需要登录账号。',
                      )
                      return
                    }
                    navigate({ page: 'builder' })
                  },
                },
                ...(onGoTemplates
                  ? [
                      {
                        id: 'tpls',
                        label: isEn ? 'Browse Templates' : '去模板中心挑选皮肤',
                        icon: 'layout-grid' as const,
                        onSelect: onGoTemplates,
                      },
                    ]
                  : []),
                {
                  id: 'delete',
                  label: isEn ? 'Delete library' : '删除当前母库',
                  icon: 'trash',
                  danger: true,
                  dividerBefore: true,
                  disabled: !currentMaster || masters.length <= 1,
                  onSelect: () => void handleDeleteMaster(),
                },
              ]}
            />
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)]">{mc.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {viewTab === 'blocks' && (
            <Button
              variant="secondary"
              size="sm"
              icon="columns"
              className="hidden xl:inline-flex"
              onClick={() => {
                setSplitPreview(v => {
                  const next = !v
                  if (next) setAgentDockOpen(false)
                  return next
                })
              }}
            >
              {splitPreview ? mc.singleCol : mc.splitView}
            </Button>
          )}

          <Button
            variant={agentDockOpen ? 'primary' : 'accent'}
            size="sm"
            icon="sparkles"
            onClick={() => {
              setAgentDockOpen(v => {
                const next = !v
                if (next) setSplitPreview(false)
                return next
              })
            }}
          >
            {mc.aiAssistant}
          </Button>
        </div>
      </div>

      {/* 极简下划线子导航（移动端可顺滑横滚，零溢出） */}
      <div className="max-w-full overflow-x-auto no-scrollbar">
        <Tabs
          variant="underline"
          ariaLabel={mc.defaultName}
          value={viewTab}
          onChange={next => setViewTab(next)}
          options={[
            { value: 'blocks', label: mc.tabBlocks, badge: items.length },
            {
              value: 'profile',
              label: mc.tabProfile,
              badge: readiness.hasProfileHeader ? '✓' : '•',
            },
            { value: 'preview', label: mc.tabPreview },
            { value: 'history', label: mc.tabTimeline },
          ]}
        />
      </div>

      {/* 方案 C 明朗轻盈就绪度概览带（仅在分块主视图展示） */}
      {viewTab === 'blocks' && (
        <MasterReadinessRibbon
          readiness={readiness}
          isEn={isEn}
          onOpenProfile={() => setViewTab('profile')}
          onOpenJd={() => setJdDrawerOpen(true)}
          onImportResume={() => fileRef.current?.click()}
          onGoResumes={() => navigate({ page: 'resumes' })}
        />
      )}

      {/* 主工作区（CSS 隐藏保留未保存的个人档案与口语草稿，不因切换预览/时间线丢失输入） */}
      <div className={agentDockOpen ? 'flex flex-col lg:flex-row gap-5 items-start' : ''}>
        <div
          className={`flex-1 min-w-0 grid grid-cols-1 ${
            isSplitActive ? 'xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-5 items-start' : ''
          }`}
        >
          <div className={viewTab === 'blocks' ? '' : 'hidden'}>{blocksContent}</div>

          {/* 独立「个人名片头」标签页（居中舒展，保留 DOM 避免切换丢失草稿） */}
          <div className={viewTab === 'profile' ? 'max-w-[1120px] mx-auto w-full' : 'hidden'}>
            <MasterProfileHeaderCard
              masterId={effectiveMasterId}
              headerMd={currentMaster?.headerMd ?? ''}
              saving={savingHeader}
              defaultOpen
              onSave={handleSaveHeader}
            />
          </div>

          {(viewTab === 'preview' || isSplitActive) && (
            <div
              className={
                viewTab === 'preview'
                  ? 'h-[calc(100vh-220px)] min-h-[520px]'
                  : 'hidden xl:block sticky top-[76px] h-[calc(100vh-100px)]'
              }
            >
              <MasterPreviewPane
                master={currentMaster}
                items={items}
                variants={variants}
                selectedVariantByItem={selectedVariantByItem}
                activeItemId={resolvedActiveItem?.id}
                activeItemTitle={resolvedActiveItem?.title}
                activeBranchLabel={resolvedActiveBranchLabel}
                scrollTriggerSeq={scrollTriggerSeq}
                compact={isSplitActive}
                onSaveDefaultTemplate={handleSaveDefaultTemplate}
                onSavePaperOpts={handleSavePaperOpts}
              />
            </div>
          )}

          {viewTab === 'history' && (
            <MasterTimelinePane
              activities={activities}
              loading={activitiesLoading}
              order={timelineOrder}
              actorFilter={timelineActor}
              onOrderChange={setTimelineOrder}
              onActorFilterChange={setTimelineActor}
              onRefresh={() => void loadActivities(effectiveMasterId)}
              onJumpItem={itemId => {
                const target = items.find(i => i.id === itemId)
                setViewTab('blocks')
                if (target) {
                  triggerLocateItem(target.id)
                  openItemModal(target, false)
                }
              }}
            />
          )}
        </div>

        {/* 桌面端（>= lg）右侧内联停靠双引擎 Agent 坞 */}
        {agentDockOpen && (
          <div className="hidden lg:block w-[390px] xl:w-[420px] shrink-0 sticky top-[76px] h-[calc(100vh-100px)]">
            <MasterAgentDock
              masterId={effectiveMasterId}
              master={currentMaster}
              items={items}
              variants={variants}
              derivedResumes={derivedResumes}
              isLocalMaster={!isAuthed || isLocalId(effectiveMasterId)}
              onApplyLocalMutation={handleApplyLocalAgentMutation}
              onRefreshCloud={refreshAll}
              onOpenResume={rid => navigate({ page: 'editor', resumeId: rid })}
              onClose={() => setAgentDockOpen(false)}
            />
          </div>
        )}
      </div>

      {/* 手动添加经历弹窗 */}
      <Dialog
        open={manualAddOpen}
        onClose={() => setManualAddOpen(false)}
        title="手动新增经历条目"
        description="按模块沉淀原始素材，保存后可随时为不同岗位派生专业表达分支。"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setManualAddOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon="plus"
              loading={adding}
              disabled={!effectiveMasterId || !newTitle.trim()}
              onClick={() => void handleAddItem()}
            >
              {isEn ? 'Add to Master CV' : '添加到母库'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-2.5">
            <Select label={isEn ? 'Section' : '所属分区'} value={newSec} onChange={e => setNewSec(e.target.value as SectionKey)}>
              {SECTIONS.map(s => (
                <option key={s} value={s}>
                  {sectionLabel(s, locale)}
                </option>
              ))}
            </Select>
            <Input
              label={isEn ? 'Entry Title' : '条目标题'}
              placeholder={isEn ? 'e.g. Stripe · Senior Frontend Engineer' : '如：字节跳动 · 高级前端工程师 / 多模态论文研究'}
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
            <Input
              label={isEn ? 'Date Range (Optional)' : '起止时间（可选）'}
              placeholder={isEn ? 'e.g. Jul 2023 – Present' : '如：2023.07 - 至今'}
              value={newPeriod}
              onChange={e => setNewPeriod(e.target.value)}
            />
            <div className="pt-4">
              <Switch
                checked={newUnified}
                onCheckedChange={setNewUnified}
                label={isEn ? 'Mark as Core (auto-included when tailoring)' : '标记为「通用必带」（如教育/技能）'}
              />
            </div>
          </div>
          <Textarea
            label={isEn ? 'Origin Details (Markdown or free-form notes)' : '原始母本内容（Markdown / 详述均可）'}
            className="h-32 font-studio-mono text-xs"
            placeholder={isEn ? '- Key responsibilities, approach, and measurable impact…' : '- 核心职责、方法与真实量化成果…'}
            value={newMd}
            onChange={e => setNewMd(e.target.value)}
          />
        </div>
      </Dialog>

      {/* 居中宽敞多版本编辑 + AI 派生弹窗（Dialog 替代窄侧边栏，支持分支标签快切） */}
      <Dialog
        open={Boolean(editingItem)}
        onClose={() => setEditingId(null)}
        size="lg"
        title={editingItem?.title || (isEn ? 'Edit Entry & Branches' : '编辑条目与分支')}
        description={
          isEn
            ? 'Edit entry details, switch between origin and role branches below, or derive a tailored branch with AI.'
            : '编辑基础信息，点击下方标签在原始母本与各岗位分支之间快速切换编辑，或用 AI 一键派生新表达分支。'
        }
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
                {isEn ? 'Delete entry' : '删除条目'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                {wc.common.close}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={async () => {
                  const hasMetaChange =
                    (editTitle.trim() || editingItem.title) !== editingItem.title ||
                    editSec !== editingItem.section ||
                    editPeriod.trim() !== (editingItem.period || '') ||
                    editUnified !== Boolean(editingItem.unified)
                  if (hasMetaChange) {
                    await handleSaveItem(
                      editingItem.id,
                      editTitle.trim() || editingItem.title,
                      editSec,
                      editPeriod.trim(),
                      editUnified,
                    )
                  }
                  setEditingId(null)
                }}
              >
                {isEn ? 'Save & Close' : '保存基础信息并关闭'}
              </Button>
            </>
          ) : null
        }
      >
        {editingItem &&
          (() => {
            const itemVars = variants[editingItem.id] ?? []
            const activeModalVariant =
              modalBranchTab !== '__new__' && modalBranchTab !== '__derive__'
                ? itemVars.find(v => v.id === modalBranchTab) ?? itemVars[0] ?? null
                : null

            return (
              <div className="space-y-5">
                {/* 紧凑单行基础信息栏 */}
                <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/55 p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)_170px] gap-2.5">
                    <Select
                      controlSize="sm"
                      label={isEn ? 'Section' : '所属分区'}
                      value={editSec}
                      onChange={e => setEditSec(e.target.value as SectionKey)}
                    >
                      {SECTIONS.map(s => (
                        <option key={s} value={s}>
                          {sectionLabel(s, locale)}
                        </option>
                      ))}
                    </Select>
                    <Input
                      controlSize="sm"
                      label={isEn ? 'Entry Title' : '条目标题'}
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                    />
                    <Input
                      controlSize="sm"
                      label={isEn ? 'Date Range' : '起止时间'}
                      placeholder={isEn ? 'e.g. Jul 2023 – Present' : '如：2023.07 - 至今'}
                      value={editPeriod}
                      onChange={e => setEditPeriod(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Switch
                      checked={editUnified}
                      onCheckedChange={setEditUnified}
                      label={
                        isEn
                          ? 'Mark as Core (prioritized during JD tailoring, great for Education / Skills)'
                          : '标记为「通用必带」（按 JD 派生简历时优先保留，适合教育 / 技能等）'
                      }
                    />
                  </div>
                </div>

                {/* 分支切换胶囊条（横向切换单个分支，彻底告别窄侧栏上下无限滚） */}
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {itemVars.map(v => {
                      const activeTab = activeModalVariant?.id === v.id
                      return (
                        <button
                          key={v.id}
                          type="button"
                          aria-pressed={activeTab}
                          onClick={() => {
                            setModalBranchTab(v.id)
                            setSelectedVariantByItem(prev => ({ ...prev, [editingItem.id]: v.id }))
                            triggerLocateItem(editingItem.id)
                          }}
                          className={`h-8 px-3.5 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                            activeTab
                              ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                              : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {v.kind === 'origin' ? `${isEn ? 'Origin' : '母本'} · ${v.label}` : v.label}
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      aria-pressed={modalBranchTab === '__derive__'}
                      onClick={() => setModalBranchTab('__derive__')}
                      className={`h-8 px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        modalBranchTab === '__derive__'
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                          : 'bg-[var(--accent-soft)] text-[var(--accent-fg)] hover:bg-[var(--accent-soft-hover)]'
                      }`}
                    >
                      <Icon name="sparkles" size={12.5} />
                      <span>{isEn ? 'AI Derive' : 'AI 一键派生'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={modalBranchTab === '__new__'}
                      onClick={() => setModalBranchTab('__new__')}
                      className={`h-8 px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1 border border-dashed cursor-pointer transition-colors ${
                        modalBranchTab === '__new__'
                          ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-floating)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                      }`}
                    >
                      <Icon name="plus" size={12.5} />
                      <span>{isEn ? 'New Branch' : '手动新增分支'}</span>
                    </button>
                  </div>

                  {/* 当前选中分支的宽敞编辑面板 */}
                  {modalBranchTab === '__derive__' ? (
                    <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-4 space-y-3.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Icon name="sparkles" size={15} className="text-[var(--accent-fg)]" />
                          <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                            {isEn
                              ? 'Derive a role-tailored branch from Origin with AI'
                              : '基于原始母本，AI 一键派生岗位专业表达分支'}
                          </h3>
                        </div>
                        <p className="text-[12px] text-[var(--ink-secondary)]">
                          {isEn
                            ? 'Pick a preset or enter a target role. AI preserves every factual detail while tailoring emphasis as a separate branch.'
                            : '点击下方预设或输入目标岗位，AI 会保留真实事实并自动改写为贴合该岗位的专业表达，新增为独立分支。'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(isEn ? DERIVE_PRESETS_EN : DERIVE_PRESETS).map(p => (
                          <button
                            key={p}
                            type="button"
                            disabled={deriving}
                            onClick={() => void handleAiDeriveVariant(p)}
                            className="h-8 px-3 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[12px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
                          >
                            + {p}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          controlSize="sm"
                          aria-label={isEn ? 'Custom target role' : '自定义派生目标岗位'}
                          wrapperClassName="flex-1"
                          placeholder={
                            isEn
                              ? 'Or enter target role / focus (e.g. Staff Backend / Applied Scientist)'
                              : '或输入目标岗位 / 侧重（如：金融风控后端 / 申博套磁突出研究深度）'
                          }
                          value={deriveRole}
                          onChange={e => setDeriveRole(e.target.value)}
                        />
                        <Button
                          variant="primary"
                          size="sm"
                          icon="sparkles"
                          loading={deriving}
                          disabled={!deriveRole.trim()}
                          onClick={() => void handleAiDeriveVariant()}
                        >
                          {isEn ? 'Generate Branch' : '生成新分支'}
                        </Button>
                      </div>
                      <Input
                        controlSize="sm"
                        aria-label={isEn ? 'Optional style hint' : '额外风格或重点要求（可选）'}
                        placeholder={
                          isEn
                            ? 'Optional style hint: e.g. keep to 3 bullets, emphasize system scale'
                            : '可选风格补充：如「控制在 3 条要点」「突出团队协作与降本增效」「英文专业表达」'
                        }
                        value={deriveHint}
                        onChange={e => setDeriveHint(e.target.value)}
                      />
                    </div>
                  ) : modalBranchTab === '__new__' ? (
                    <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 space-y-3">
                      <Input
                        controlSize="sm"
                        label={isEn ? 'Branch Name' : '新分支名称'}
                        placeholder={isEn ? 'e.g. Frontend Focus / 1-Page Concise' : '如：前端大厂版 / 后端高并发版 / 一页精简版'}
                        value={newVarLabel}
                        onChange={e => setNewVarLabel(e.target.value)}
                      />
                      <Textarea
                        label={isEn ? 'Markdown Content' : 'Markdown 正文'}
                        className="h-52 font-studio-mono text-[12.5px] leading-relaxed"
                        placeholder={isEn ? '- Quantified impact tailored for this role…' : '- 用 STAR 法则突出面向该岗位的核心成果…'}
                        value={newVarMd}
                        onChange={e => setNewVarMd(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button
                          variant="primary"
                          size="sm"
                          icon="plus"
                          disabled={!newVarLabel.trim() || !newVarMd.trim()}
                          onClick={async () => {
                            if (!newVarLabel.trim() || !newVarMd.trim()) return
                            const created = await handleAddVariant(
                              editingItem.id,
                              newVarLabel.trim(),
                              newVarMd.trim(),
                              'branch',
                            )
                            setNewVarLabel('')
                            setNewVarMd('')
                            if (created) {
                              setModalBranchTab(created.id)
                              setSelectedVariantByItem(prev => ({ ...prev, [editingItem.id]: created.id }))
                              triggerLocateItem(editingItem.id)
                            }
                          }}
                        >
                          {isEn ? 'Save Branch' : '保存为新分支'}
                        </Button>
                      </div>
                    </div>
                  ) : activeModalVariant ? (
                    <VariantInlineEditor
                      key={activeModalVariant.id}
                      variant={activeModalVariant}
                      spacious
                      canDelete={itemVars.length > 1}
                      onSave={(l, m, k) => handleSaveVariant(editingItem.id, activeModalVariant, l, m, k)}
                      onDelete={async () => {
                        await handleDeleteVariant(editingItem.id, activeModalVariant.id)
                        const next = itemVars.find(x => x.id !== activeModalVariant.id)
                        setModalBranchTab(next?.id ?? '__new__')
                      }}
                    />
                  ) : null}
                </div>
              </div>
            )
          })()}
      </Dialog>

      {/* 按 JD + 自选官方旗舰模板派生简历居中弹窗（替代窄侧边栏） */}
      <Dialog
        open={jdDrawerOpen}
        onClose={() => setJdDrawerOpen(false)}
        size="lg"
        title={isEn ? 'Tailor Resume by Job Description' : '按目标岗位 JD 派生专属简历'}
        description={
          isEn
            ? `Combine your Master CV experiences and branches with any of ${SORTED_CATALOG_ENTRIES.length} flagship templates to generate a tailored resume.`
            : `基于当前大简历全部经历与多分支，任选 ${SORTED_CATALOG_ENTRIES.length} 套官方旗舰皮肤一键生成贴合 JD 的岗位简历。`
        }
      >
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {isEn ? 'Target Page Count' : '目标成稿页数'}
            </span>
            <div className="flex items-center gap-1.5">
              {([null, 1, 2] as const).map(n => (
                <button
                  key={String(n)}
                  type="button"
                  aria-pressed={jdTargetPages === n}
                  onClick={() => setJdTargetPages(n)}
                  className={`h-8 px-3.5 rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                    jdTargetPages === n
                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  {n === null ? (isEn ? 'Auto' : '自适应') : isEn ? `${n}P` : `${n} 页`}
                </button>
              ))}
            </div>
          </div>
          <JdTailorPanel
            masterId={effectiveMasterId}
            master={currentMaster}
            items={items}
            variants={variants}
            allowTemplatePick
            showClose={false}
            targetPages={jdTargetPages}
            onFetchVariants={async itemId => variants[itemId] ?? []}
            onGenerated={() => {
              onMastersChanged(effectiveMasterId)
              void loadBundle(effectiveMasterId)
            }}
            onClose={() => setJdDrawerOpen(false)}
          />
        </div>
      </Dialog>

      {/* 渐进式披露：学术发表 BibTeX (.bib) 批量导入弹窗 */}
      <Dialog
        open={bibtexOpen}
        onClose={() => setBibtexOpen(false)}
        title={isEn ? 'Import Academic Publications (BibTeX .bib)' : '批量导入学术发表（BibTeX .bib）'}
        description={
          isEn
            ? 'Paste or upload Google Scholar / Overleaf .bib entries. Automatically creates Western (IEEE/APA) and Chinese citation branches with DOI/arXiv icons and bolded author name.'
            : '粘贴或上传 Google Scholar / Overleaf 导出的 .bib 条目，自动按英文（IEEE/APA）与中文双规范建库，支持自动加粗本人姓名与 DOI / arXiv 图标。'
        }
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              ref={bibFileRef}
              type="file"
              accept=".bib,.txt"
              className="hidden"
              onChange={async e => {
                const file = e.target.files?.[0]
                if (!file) return
                const txt = await file.text()
                setBibtexRaw(txt)
                e.target.value = ''
              }}
            />
            <Button variant="secondary" size="sm" icon="upload" onClick={() => bibFileRef.current?.click()}>
              {isEn ? 'Load .bib File' : '选择本地 .bib 文件'}
            </Button>
            <Input
              className="flex-1 min-w-[200px]"
              value={bibtexAuthor}
              onChange={e => setBibtexAuthor(e.target.value)}
              placeholder={isEn ? 'Your name to auto-bold (e.g., Alex Morgan)' : '填写本人姓名以自动加粗高亮（如 Zhixing Chen）'}
            />
          </div>

          <Textarea
            rows={8}
            value={bibtexRaw}
            onChange={e => setBibtexRaw(e.target.value)}
            placeholder={`@inproceedings{chen2025layout,\n  title={Hierarchical Layout Understanding for Multi-Column Documents},\n  author={Zhixing Chen and Wei Lin},\n  booktitle={NeurIPS},\n  year={2025},\n  doi={10.1145/3580305.3599888}\n}`}
          />

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-default)]">
            <Badge tone={bibtexPreview.length > 0 ? 'success' : 'neutral'}>
              {isEn
                ? `${bibtexPreview.length} valid BibTeX entry(s) parsed`
                : `已解析出 ${bibtexPreview.length} 篇有效论文条目`}
            </Badge>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setBibtexOpen(false)}>
                {isEn ? 'Cancel' : '取消'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={bibtexImporting}
                disabled={bibtexPreview.length === 0}
                onClick={() => void handleImportBibtex()}
              >
                {isEn ? `Import ${bibtexPreview.length} Publication(s)` : `确认导入 ${bibtexPreview.length} 篇至科研板块`}
              </Button>
            </div>
          </div>
        </div>
      </Dialog>

      {/* 移动端/窄屏（< lg）抽屉形态双引擎 Agent 工作坞（hideHeader 避免双重标题栏与双关闭按钮） */}
      <div className="lg:hidden">
        <Drawer
          open={agentDockOpen}
          onClose={() => setAgentDockOpen(false)}
          title="大简历 AI Agent"
          hideHeader
          bodyClassName="p-0 overflow-hidden flex flex-col"
          widthClass="w-full max-w-[440px]"
        >
          <div className="h-full min-h-0 flex flex-col">
            <MasterAgentDock
              masterId={effectiveMasterId}
              master={currentMaster}
              items={items}
              variants={variants}
              derivedResumes={derivedResumes}
              isLocalMaster={!isAuthed || isLocalId(effectiveMasterId)}
              onApplyLocalMutation={handleApplyLocalAgentMutation}
              onRefreshCloud={refreshAll}
              onOpenResume={rid => navigate({ page: 'editor', resumeId: rid })}
              onClose={() => setAgentDockOpen(false)}
            />
          </div>
        </Drawer>
      </div>
    </div>
  )
}
