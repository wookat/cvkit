// 小白默认「结构化填表卡片」编辑器：零语法符号暴露、多段经历增/删/排/复制、1–4 列排版一键切换、13 种全行业模块库与单段网页 AI 润色
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatRatioSummary,
  MAX_COL_COUNT,
  resolveColumnAligns,
  resolveColumnWidths,
} from '../../../../shared/columnRatios'
import {
  colLayoutToCount,
  countToColLayout,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
  type ContactItem,
  type ExperienceEntry,
  type HeaderColLayout,
  type KeyValueItem,
  type ResumeDocumentModel,
  type ResumeSectionBlock,
} from '../../../../shared/resumeBlocks'
import {
  buildScenarioPromptGuidance,
  getScenarioById,
  getScenarioGroupLabel,
  getScenarioLabel,
  getVisibleScenariosForLocale,
  SCENARIO_GROUPS,
} from '../../../../shared/resumeScenarios'
import { detectRegionProfile, readEdgeGeoCountry } from '../../../../shared/localeRegion'
import type { AgentReviewComment } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api, ApiError } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { Badge, Button, Combobox, Icon, IconButton, Select, Slider } from '../../design-system'
import ColumnDistributionPopover from './ColumnDistributionPopover'
import { formatBibtexEntryAsBullet, parseBibtexEntries } from './bibtexParse'
import { enumerateInlineImages } from './imageMarkdown'
import InlineRichInput from './InlineRichInput'
import type { FocusModuleTarget, InlineImageRef } from './PreviewPane'
import {
  DEFAULT_INLINE_IMAGE_WIDTH,
  DEFAULT_WATERMARK_OPACITY,
  type ImageAlign,
  type ImagePlacement,
  type InlineImageConfig,
  type PaperOptions,
} from './renderContract'
import {
  CONTACT_ICON_OPTIONS,
  createEntryForSection,
  createSectionFromPreset,
  getFieldPlaceholders,
  parsePolishBlockReply,
  SECTION_PRESETS,
} from './sectionPresets'

interface PolishPreviewState {
  targetKey: string
  rawText: string
  bullets: string[]
  summary: string
}

interface NotesDraftPreview {
  targetKey: string
  cols: string[]
  badges: string[]
  summary: string
  bullets: string[]
}

let formUidSeq = 0
const formUid = (p: string) => `${p}_f${++formUidSeq}`

export default function StructuredFormEditor({
  md,
  externalRev,
  onMdChange,
  opts,
  photo,
  hasDefaultAvatar,
  onUploadPhoto,
  onClearPhoto,
  onInsertImage,
  onUpdateImageConfig,
  onReplaceInlineImage,
  onRemoveInlineImage,
  editingWatermarkKey = null,
  onToggleWatermarkEdit,
  onRequireLogin,
  onSwitchToCanvas,
  focusSectionRequest,
  onFocusPreviewSection,
  targetJd,
  scenarioId,
  personas,
  reviewComments,
  onAddReviewComment,
  onAskAi,
}: {
  md: string
  /** 仅当外部（切模式、撤销、AI 整篇、母库重拼、版本恢复、实时观摩）改写 md 时递增，避免填表按键重解析跳焦 */
  externalRev: number
  onMdChange: (nextMd: string) => void
  opts?: PaperOptions
  photo?: string
  hasDefaultAvatar?: boolean
  onUploadPhoto?: (file: File) => void
  onClearPhoto?: () => void
  onInsertImage?: (file: File) => void
  onUpdateImageConfig?: (key: string, patch: Partial<InlineImageConfig>) => void
  onReplaceInlineImage?: (img: InlineImageRef, file: File) => void
  onRemoveInlineImage?: (img: InlineImageRef) => void
  editingWatermarkKey?: string | null
  onToggleWatermarkEdit?: (key: string) => void
  onRequireLogin?: (reason: string) => void
  onSwitchToCanvas?: () => void
  focusSectionRequest?: { idx: number; title?: string; seq: number } | null
  onFocusPreviewSection?: (target: FocusModuleTarget) => void
  targetJd?: string
  scenarioId?: string
  personas?: string[]
  reviewComments?: AgentReviewComment[]
  onAddReviewComment?: (c: {
    source: 'form'
    sectionTitle?: string
    excerpt: string
    comment: string
  }) => void
  onAskAi?: (req: { prompt: string; autoSend?: boolean; selection?: { text: string; sectionTitle?: string } }) => void
}) {
  const { isAuthed, refreshMe } = useAuth()
  const { toast } = useFeedback()
  const { locale, t } = useI18n()
  const ec = getEditorCopy(locale)
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const regionProfile = useMemo(
    () => detectRegionProfile(typeof navigator !== 'undefined' ? navigator.language : '', locale, readEdgeGeoCountry()),
    [locale],
  )
  const regionalScenarioOptions = useMemo(() => {
    const visible = getVisibleScenariosForLocale(locale, regionProfile.code)
    const groupMap = new Map(SCENARIO_GROUPS.map(g => [g.id, getScenarioGroupLabel(g, locale)]))
    return [
      { value: '', label: isZh ? '通用专业风格' : 'General Professional' },
      ...visible.map(sc => ({
        value: sc.id,
        label: getScenarioLabel(sc, locale),
        group: groupMap.get(sc.group) ?? sc.group,
      })),
    ]
  }, [locale, regionProfile.code, isZh])

  const [doc, setDoc] = useState<ResumeDocumentModel>(() => parseMarkdownToBlocks(md))
  const docRef = useRef(doc)
  docRef.current = doc
  const lastEmittedMdRef = useRef(md)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const inlineImgInputRef = useRef<HTMLInputElement>(null)
  const inlineReplaceInputRef = useRef<HTMLInputElement>(null)
  const pendingReplaceRef = useRef<InlineImageRef | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const inlineImages = useMemo(() => enumerateInlineImages(md), [md])
  const [imgRatios, setImgRatios] = useState<Record<string, number>>({})
  const [collapsedImages, setCollapsedImages] = useState(false)

  const [collapsedHeader, setCollapsedHeader] = useState(false)
  const [collapsedEntries, setCollapsedEntries] = useState<Record<string, boolean>>({})
  const [openSummaries, setOpenSummaries] = useState<Record<string, boolean>>({})
  const [badgeDrafts, setBadgeDrafts] = useState<Record<string, string>>({})
  const [showAddModule, setShowAddModule] = useState(false)
  const [customSecTitle, setCustomSecTitle] = useState('')
  const [polishingKey, setPolishingKey] = useState('')
  const [polishPreview, setPolishPreview] = useState<PolishPreviewState | null>(null)
  const [notesOpenKey, setNotesOpenKey] = useState<string | null>(null)
  const [notesInput, setNotesInput] = useState('')
  const [notesScenario, setNotesScenario] = useState(scenarioId || '')
  const [notesLoadingKey, setNotesLoadingKey] = useState('')
  const [notesErr, setNotesErr] = useState('')
  const [notesPreview, setNotesPreview] = useState<NotesDraftPreview | null>(null)
  const [commentTargetKey, setCommentTargetKey] = useState<string | null>(null)
  const [commentDraft, setCommentDraft] = useState('')
  const [highlightedSecId, setHighlightedSecId] = useState<string | null>(null)
  const lastPreviewSecKeyRef = useRef<string | null>(null)
  const colsStashRef = useRef<Record<string, string[]>>({})
  const [bibtexTargetSecId, setBibtexTargetSecId] = useState<string | null>(null)
  const [bibtexRaw, setBibtexRaw] = useState('')
  const [bibtexAuthor, setBibtexAuthor] = useState('')
  const parsedBibtex = useMemo(() => (bibtexRaw.trim() ? parseBibtexEntries(bibtexRaw) : []), [bibtexRaw])

  useEffect(() => {
    if (scenarioId !== undefined) setNotesScenario(scenarioId)
  }, [scenarioId])

  const syncPreviewToSection = (secKey: string, target: FocusModuleTarget) => {
    lastPreviewSecKeyRef.current = secKey
    onFocusPreviewSection?.(target)
  }

  const syncPreviewOnSectionEnter = (secKey: string, target: FocusModuleTarget) => {
    if (lastPreviewSecKeyRef.current === secKey) return
    lastPreviewSecKeyRef.current = secKey
    onFocusPreviewSection?.({ ...target, pulse: false })
  }

  // Re-hydrate only when md changes externally (not from our own form edits)
  useEffect(() => {
    if (md === lastEmittedMdRef.current) return
    const parsed = parseMarkdownToBlocks(md)
    docRef.current = parsed
    setDoc(parsed)
    lastEmittedMdRef.current = md
  }, [md, externalRev])

  // 右侧画布点击模块 → 左侧填表平滑定位并短暂蓝框高亮
  useEffect(() => {
    if (!focusSectionRequest) return
    const target =
      docRef.current.sections[focusSectionRequest.idx] ??
      (focusSectionRequest.title
        ? docRef.current.sections.find(s => s.title.trim() === focusSectionRequest.title?.trim())
        : undefined)
    if (!target) return
    setHighlightedSecId(target.id)
    requestAnimationFrame(() => {
      const el = scrollContainerRef.current?.querySelector(`[data-form-sec="${target.id}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    const timer = setTimeout(() => {
      setHighlightedSecId(cur => (cur === target.id ? null : cur))
    }, 1500)
    return () => clearTimeout(timer)
  }, [focusSectionRequest])

  const commitDoc = (updater: (prev: ResumeDocumentModel) => ResumeDocumentModel) => {
    const next = updater(docRef.current)
    docRef.current = next
    const nextMd = serializeBlocksToMarkdown(next)
    lastEmittedMdRef.current = nextMd
    setDoc(next)
    onMdChange(nextMd)
  }

  const updateHeader = (patch: Partial<ResumeDocumentModel['header']>) => {
    commitDoc(prev => ({
      ...prev,
      header: { ...prev.header, ...patch, dirty: true },
    }))
  }

  const updateContacts = (updater: (prev: ContactItem[]) => ContactItem[]) => {
    commitDoc(prev => ({
      ...prev,
      header: { ...prev.header, contacts: updater(prev.header.contacts), dirty: true },
    }))
  }

  const updateSection = (secId: string, updater: (s: ResumeSectionBlock) => ResumeSectionBlock, inSidebar = false) => {
    commitDoc(prev => {
      if (inSidebar && prev.header.sidebarSections) {
        return {
          ...prev,
          header: {
            ...prev.header,
            dirty: true,
            sidebarSections: prev.header.sidebarSections.map(s => (s.id === secId ? { ...updater(s), dirty: true } : s)),
          },
        }
      }
      return {
        ...prev,
        sections: prev.sections.map(s => (s.id === secId ? { ...updater(s), dirty: true } : s)),
      }
    })
  }

  const moveSection = (idx: number, delta: -1 | 1, inSidebar = false) => {
    const listRef = inSidebar ? (docRef.current.header.sidebarSections ?? []) : docRef.current.sections
    const movedTitle = listRef[idx]?.title
    const movedId = listRef[idx]?.id
    const targetIdx = idx + delta
    commitDoc(prev => {
      if (inSidebar) {
        const arr = [...(prev.header.sidebarSections ?? [])]
        const target = idx + delta
        if (target < 0 || target >= arr.length) return prev
        const [item] = arr.splice(idx, 1)
        arr.splice(target, 0, item)
        return {
          ...prev,
          header: { ...prev.header, dirty: true, sidebarSections: arr },
          _structureDirty: true,
        }
      }
      const target = idx + delta
      if (target < 0 || target >= prev.sections.length) return prev
      const arr = [...prev.sections]
      const [item] = arr.splice(idx, 1)
      arr.splice(target, 0, item)
      return { ...prev, sections: arr, _structureDirty: true }
    })
    if (!inSidebar && movedId && targetIdx >= 0 && targetIdx < docRef.current.sections.length) {
      syncPreviewToSection(movedId, { moduleIdx: targetIdx, title: movedTitle, pulse: true })
    }
  }

  const removeSection = (secId: string, inSidebar = false) => {
    commitDoc(prev => {
      if (inSidebar) {
        return {
          ...prev,
          header: {
            ...prev.header,
            dirty: true,
            sidebarSections: (prev.header.sidebarSections ?? []).filter(s => s.id !== secId),
          },
          _structureDirty: true,
        }
      }
      return {
        ...prev,
        sections: prev.sections.filter(s => s.id !== secId),
        _structureDirty: true,
      }
    })
  }

  const transferSectionColumn = (secId: string, fromSidebar: boolean) => {
    commitDoc(prev => {
      const side = [...(prev.header.sidebarSections ?? [])]
      const main = [...prev.sections]
      if (fromSidebar) {
        const idx = side.findIndex(s => s.id === secId)
        if (idx < 0) return prev
        const [moved] = side.splice(idx, 1)
        main.push({ ...moved, dirty: true })
      } else {
        const idx = main.findIndex(s => s.id === secId)
        if (idx < 0) return prev
        const [moved] = main.splice(idx, 1)
        // Auto-adapt 3+ col entry rows to crisp 2-col rows so dates never wrap vertically in narrow sidebars
        const adaptedEntries =
          moved.kind === 'entries' && moved.entries
            ? moved.entries.map(ent => {
                const cnt = colLayoutToCount(ent.layout)
                if (cnt <= 2) return { ...ent, dirty: true }
                const dateCol = [...ent.cols].reverse().find(c => c.trim()) ?? ''
                const leftCol = [ent.cols[0], ent.cols[1]].filter(Boolean).join(' · ')
                return {
                  ...ent,
                  dirty: true,
                  layout: '2col' as HeaderColLayout,
                  cols: [leftCol, dateCol === ent.cols[0] ? '' : dateCol],
                  colWidths: [64, 36],
                  colAligns: ['left' as const, 'right' as const],
                }
              })
            : moved.entries
        side.push({ ...moved, dirty: true, ...(adaptedEntries ? { entries: adaptedEntries } : {}) })
      }
      return {
        ...prev,
        header: { ...prev.header, dirty: true, sidebarSections: side },
        sections: main,
        _structureDirty: true,
      }
    })
    toast(
      fromSidebar
        ? isZh
          ? '已移至主栏'
          : 'Moved section to main column'
        : isZh
          ? '已移至侧栏（已自动适配窄栏排版）'
          : 'Moved section to sidebar',
      'success',
    )
  }

  const importBibtexIntoSection = (targetSecId: string, inSidebar = false) => {
    if (!parsedBibtex.length) {
      toast(isZh ? '未识别到有效 BibTeX 条目（需包含 @article / @inproceedings 等与 title 字段）' : 'No valid BibTeX entries detected', 'error')
      return
    }
    const bullets = parsedBibtex.map(e => formatBibtexEntryAsBullet(e, bibtexAuthor.trim() || docRef.current.header.name))
    if (targetSecId === '__new_pub__') {
      const newSec = createSectionFromPreset('publications', undefined, locale)
      const builtSec: ResumeSectionBlock = {
        ...newSec,
        kind: 'list',
        items: bullets.map(text => ({ id: formUid('bib'), label: '', text })),
        dirty: true,
      }
      commitDoc(prev => ({
        ...prev,
        sections: [...prev.sections, builtSec],
        _structureDirty: true,
      }))
      setShowAddModule(false)
    } else {
      updateSection(
        targetSecId,
        s => {
          if (s.kind === 'list') {
            return {
              ...s,
              items: [...(s.items ?? []), ...bullets.map(text => ({ id: formUid('bib'), label: '', text }))],
            }
          }
          if (s.kind === 'entries') {
            const newEntries: ExperienceEntry[] = parsedBibtex.map((entry, idx) => ({
              id: formUid('bibe'),
              rawMd: '',
              dirty: true,
              layout: '2col',
              cols: [entry.title, [entry.venue, entry.year].filter(Boolean).join(' · ')],
              colWidths: [72, 28],
              colAligns: ['left', 'right'],
              badges: entry.venue ? [entry.venue.slice(0, 18)] : [],
              summary: '',
              bullets: [bullets[idx]],
            }))
            return { ...s, entries: [...(s.entries ?? []), ...newEntries] }
          }
          return { ...s, paragraphs: [...(s.paragraphs ?? []), ...bullets] }
        },
        inSidebar,
      )
    }
    toast(
      isZh ? `已导入 ${bullets.length} 篇学术论文` : `Imported ${bullets.length} publication(s) from BibTeX`,
      'success',
    )
    setBibtexTargetSecId(null)
    setBibtexRaw('')
  }

  const addSectionFromPreset = (presetId: string) => {
    const newSec = createSectionFromPreset(presetId, presetId === 'custom' ? customSecTitle : undefined, locale)
    const nextIdx = docRef.current.sections.length
    commitDoc(prev => ({
      ...prev,
      sections: [...prev.sections, newSec],
      _structureDirty: true,
    }))
    setShowAddModule(false)
    setCustomSecTitle('')
    requestAnimationFrame(() => {
      const el = scrollContainerRef.current?.querySelector(`[data-form-sec="${newSec.id}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    syncPreviewToSection(newSec.id, { moduleIdx: nextIdx, title: newSec.title, pulse: true })
  }

  const scrollToSection = (targetId: string, previewTarget?: FocusModuleTarget) => {
    const el = scrollContainerRef.current?.querySelector(`[data-form-sec="${targetId}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (previewTarget) {
      syncPreviewToSection(targetId, { ...previewTarget, pulse: true })
    }
  }

  const runCardAiPolish = async (
    targetKey: string,
    textToPolish: string,
    context: string,
    action: 'polish_block' | 'expand_star' | 'quantify' | 'shorten' | 'tailor_jd_block' = 'polish_block',
  ) => {
    if (!textToPolish.trim()) {
      toast((locale !== 'zh' && locale !== 'zh-TW') ? 'Please enter some content first' : '请先填写一点内容再让 AI 润色', 'info')
      return
    }
    setPolishingKey(targetKey)
    setPolishPreview(null)
    try {
      const fullCtx =
        action === 'tailor_jd_block' && targetJd?.trim()
          ? `${context}\n目标岗位 JD：${targetJd.slice(0, 1800)}`
          : context
      const res = await api.ai(action, textToPolish, fullCtx)
      const parsed = parsePolishBlockReply(res.text)
      if (!parsed.bullets.length && !parsed.summary) {
        toast((locale !== 'zh' && locale !== 'zh-TW') ? 'AI returned empty result, please retry' : 'AI 未返回有效建议，请重试', 'error')
        return
      }
      setPolishPreview({
        targetKey,
        rawText: res.text,
        bullets: parsed.bullets,
        summary: parsed.summary,
      })
      if (isAuthed) void refreshMe()
    } catch (e: unknown) {
      if (e instanceof ApiError && e.code === 'guest_quota_exceeded') {
        onRequireLogin?.(e.message)
      } else if (e instanceof ApiError && e.code === 'llm_not_configured') {
        toast((locale !== 'zh' && locale !== 'zh-TW') ? 'AI service is not configured yet' : '站点暂未配置 AI 密钥', 'error')
      } else {
        toast(`${(locale !== 'zh' && locale !== 'zh-TW') ? 'Polish failed: ' : '润色失败：'}${e instanceof Error ? e.message : String(e)}`, 'error')
      }
    } finally {
      setPolishingKey('')
    }
  }

  const runDraftFromNotes = async (targetKey: string, sectionTitle: string) => {
    const raw = notesInput.trim()
    if (!raw) {
      toast((locale !== 'zh' && locale !== 'zh-TW') ? 'Please type rough notes first' : '请先用口语简单写几句经历草稿', 'info')
      return
    }
    setNotesLoadingKey(targetKey)
    setNotesErr('')
    setNotesPreview(null)
    try {
      const scenarioGuidance = buildScenarioPromptGuidance(notesScenario || scenarioId, personas)
      const ctxParts = [
        `当前目标模块：${sectionTitle}`,
        scenarioGuidance,
        targetJd?.trim() ? `目标岗位 JD：\n${targetJd.slice(0, 1400)}` : '',
      ].filter(Boolean)
      const res = await api.ai('draft_from_notes', raw, ctxParts.join('\n'))
      const parsed = JSON.parse(res.text) as {
        cols?: string[]
        badges?: string[]
        summary?: string
        bullets?: string[]
      }
      if (!Array.isArray(parsed.bullets) || !parsed.bullets.length) {
        const msg = 'AI 未生成有效要点，请重试'
        setNotesErr(msg)
        toast(msg, 'error')
        return
      }
      setNotesPreview({
        targetKey,
        cols: Array.isArray(parsed.cols) ? parsed.cols.filter((_, i) => i < MAX_COL_COUNT) : [],
        badges: Array.isArray(parsed.badges) ? parsed.badges.filter(Boolean) : [],
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        bullets: parsed.bullets.filter(Boolean),
      })
      if (isAuthed) void refreshMe()
    } catch (e: unknown) {
      if (e instanceof ApiError && e.code === 'guest_quota_exceeded') {
        setNotesErr(e.message)
        onRequireLogin?.(e.message)
      } else if (e instanceof ApiError && e.code === 'llm_not_configured') {
        const msg = '站点暂未配置 AI 密钥'
        setNotesErr(msg)
        toast(msg, 'error')
      } else {
        const msg = e instanceof Error ? e.message : String(e)
        setNotesErr(msg)
        toast(`口语生成失败：${msg}`, 'error')
      }
    } finally {
      setNotesLoadingKey('')
    }
  }

  const submitFormComment = (sectionTitle: string, excerpt: string) => {
    const text = commentDraft.trim()
    if (!text || !onAddReviewComment) return
    onAddReviewComment({
      source: 'form',
      sectionTitle,
      excerpt: excerpt.slice(0, 140),
      comment: text,
    })
    setCommentDraft('')
    setCommentTargetKey(null)
    toast('已加入 Agent 待处理批注队列，可继续标多处后一键批量执行', 'success')
  }

  const renderExperienceCard = (
    sec: ResumeSectionBlock,
    secIdx: number,
    entry: ExperienceEntry,
    eIdx: number,
    totalEntries: number,
    inSidebar: boolean,
  ) => {
    const isCollapsed = Boolean(collapsedEntries[entry.id])
    const placeholders = getFieldPlaceholders(sec.title, locale)
    const colCount = colLayoutToCount(entry.layout)
    const phList =
      colCount === 2
        ? [placeholders.c0, placeholders.c2]
        : [
            placeholders.c0,
            placeholders.c1,
            placeholders.c2,
            placeholders.c3,
            (locale !== 'zh' && locale !== 'zh-TW') ? 'Col 5 (Location / Tag)' : '第 5 列（地点/补充）',
            (locale !== 'zh' && locale !== 'zh-TW') ? 'Col 6 (Extra)' : '第 6 列（补充信息）',
          ]
    const layoutChoices: ReadonlyArray<{ value: HeaderColLayout; label: string }> = [
      { value: '1col', label: (locale !== 'zh' && locale !== 'zh-TW') ? '1C' : '1列' },
      { value: '2col', label: (locale !== 'zh' && locale !== 'zh-TW') ? '2C' : '2列' },
      { value: '3col', label: (locale !== 'zh' && locale !== 'zh-TW') ? '3C' : '3列' },
      { value: '4col', label: (locale !== 'zh' && locale !== 'zh-TW') ? '4C' : '4列' },
      ...(colCount >= 5 ? [{ value: '5col' as const, label: (locale !== 'zh' && locale !== 'zh-TW') ? '5C' : '5列' }] : []),
      ...(colCount >= 6 ? [{ value: '6col' as const, label: (locale !== 'zh' && locale !== 'zh-TW') ? '6C' : '6列' }] : []),
    ]

    const patchEntry = (fn: (cur: ExperienceEntry) => ExperienceEntry) => {
      updateSection(
        sec.id,
        s => ({
          ...s,
          entries: (s.entries ?? []).map(x => (x.id === entry.id ? { ...fn(x), dirty: true } : x)),
        }),
        inSidebar,
      )
    }

    const moveEntry = (delta: -1 | 1) => {
      updateSection(
        sec.id,
        s => {
          const list = [...(s.entries ?? [])]
          const nextIdx = eIdx + delta
          if (nextIdx < 0 || nextIdx >= list.length) return s
          const [moved] = list.splice(eIdx, 1)
          list.splice(nextIdx, 0, moved)
          return { ...s, entries: list }
        },
        inSidebar,
      )
    }

    const duplicateEntry = () => {
      updateSection(
        sec.id,
        s => {
          const list = [...(s.entries ?? [])]
          const clone: ExperienceEntry = {
            ...entry,
            id: formUid('ent'),
            rawMd: '',
            dirty: true,
            cols: [...entry.cols],
            ...(entry.colWidths ? { colWidths: [...entry.colWidths] } : {}),
            ...(entry.colAligns ? { colAligns: [...entry.colAligns] } : {}),
            badges: [...entry.badges],
            bullets: [...entry.bullets],
          }
          list.splice(eIdx + 1, 0, clone)
          return { ...s, entries: list }
        },
        inSidebar,
      )
    }

    const removeEntry = () => {
      updateSection(
        sec.id,
        s => ({ ...s, entries: (s.entries ?? []).filter(x => x.id !== entry.id) }),
        inSidebar,
      )
    }

    const switchEntryLayout = (nextLayout: HeaderColLayout) => {
      const nextCount = colLayoutToCount(nextLayout)
      patchEntry(cur => {
        const prevCols = [...cur.cols]
        // Merge current non-empty columns into per-entry stash so shrinking (e.g. 3列 -> 1列 -> 3列 or 4列 -> 2列) NEVER wipes data
        const prevStash = colsStashRef.current[cur.id] ?? []
        const mergedStashLen = Math.max(prevStash.length, prevCols.length)
        const mergedStash = Array.from({ length: mergedStashLen }, (_, i) => {
          const curVal = prevCols[i] ?? ''
          return curVal.trim() ? curVal : (prevStash[i] ?? '')
        })
        colsStashRef.current[cur.id] = mergedStash

        let nextCols: string[]
        if (nextCount === 1) {
          nextCols = [prevCols[0] ?? mergedStash[0] ?? '']
        } else if (nextCount === 2 && prevCols.length >= 3) {
          // Keep col[0] (org/title) and rightmost non-empty slot (typically date); full columns remain safe in stash
          let rightVal = prevCols[prevCols.length - 1] ?? ''
          if (!rightVal.trim()) {
            for (let k = prevCols.length - 1; k >= 1; k--) {
              if ((prevCols[k] ?? '').trim()) {
                rightVal = prevCols[k]
                break
              }
            }
          }
          const leftVal = prevCols.length === 3 && prevCols[1]?.trim() && prevCols[0]?.trim()
            ? `${prevCols[0]} · ${prevCols[1]}`
            : (prevCols[0] ?? '')
          nextCols = [leftVal, rightVal]
        } else if (nextCount === 3 && prevCols.length === 2) {
          // If left was previously joined as "col0 · col1" and stash has separate slots, restore cleanly
          const restored0 =
            mergedStash[0] && mergedStash[1] && prevCols[0] === `${mergedStash[0]} · ${mergedStash[1]}`
              ? mergedStash[0]
              : (prevCols[0] ?? '')
          const restored1 =
            mergedStash[0] && mergedStash[1] && prevCols[0] === `${mergedStash[0]} · ${mergedStash[1]}`
              ? mergedStash[1]
              : (mergedStash[1] && mergedStash[1] !== prevCols[1] ? mergedStash[1] : '')
          nextCols = [restored0, restored1, prevCols[1] || mergedStash[2] || '']
        } else if (nextCount > prevCols.length) {
          if (prevCols.length === 1) {
            nextCols = Array.from({ length: nextCount }, (_, idx) =>
              idx === 0 ? (prevCols[0] ?? mergedStash[0] ?? '') : (mergedStash[idx] ?? ''),
            )
          } else {
            // Preserve rightmost date column in last slot, restoring any stashed middle columns
            const insertCount = nextCount - prevCols.length
            nextCols = [
              ...prevCols.slice(0, prevCols.length - 1),
              ...Array.from({ length: insertCount }, (_, k) => {
                const slotIdx = prevCols.length - 1 + k
                const candidate = mergedStash[slotIdx] ?? ''
                return candidate === prevCols[prevCols.length - 1] ? '' : candidate
              }),
              prevCols[prevCols.length - 1] || mergedStash[nextCount - 1] || '',
            ]
          }
        } else {
          nextCols = Array.from({ length: nextCount }, (_, idx) => prevCols[idx] ?? mergedStash[idx] ?? '')
        }
        return {
          ...cur,
          layout: nextLayout,
          cols: nextCols,
          colWidths: nextCount >= 2 ? defaultColumnWidths(nextCount) : undefined,
          colAligns: nextCount >= 2 ? defaultColumnAligns(nextCount) : undefined,
        }
      })
      syncPreviewToSection(sec.id, { moduleIdx: secIdx, title: sec.title, pulse: true })
    }

    const resolvedWidths = colCount >= 2 ? resolveColumnWidths(entry.colWidths, colCount) : [100]
    const resolvedAligns = colCount >= 2 ? resolveColumnAligns(entry.colAligns, colCount) : ['left' as const]

    const entryKey = `entry:${entry.id}`
    const activePreview = polishPreview?.targetKey === entryKey ? polishPreview : null
    const badgeInputVal = badgeDrafts[entry.id] ?? ''
    const summaryLine = entry.cols.filter(Boolean).join(' · ') || ((locale !== 'zh' && locale !== 'zh-TW') ? 'Untitled entry' : '未填写条目')

    return (
      <div
        key={entry.id}
        className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden"
      >
        {/* Sub-card header */}
        <div className="px-3 py-2 bg-[var(--surface-card)] border-b border-[var(--border-default)] flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setCollapsedEntries(prev => ({ ...prev, [entry.id]: !prev[entry.id] }))}
            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <Icon
              name={isCollapsed ? 'chevron-right' : 'chevron-down'}
              size={13}
              className="text-[var(--ink-muted)] shrink-0"
            />
            <span className="font-studio-mono text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-muted)] shrink-0">
              #{eIdx + 1}
            </span>
            <span className="text-xs font-medium text-[var(--ink-primary)] truncate">{summaryLine}</span>
          </button>

          <div className="flex items-center gap-1 flex-wrap shrink-0 max-w-full">
            {/* 1~6 列动态标题行切换器（支持 + 加列至 6 列） */}
            <div className="inline-flex items-center p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-default)]">
              {layoutChoices.map(opt => {
                const active = entry.layout === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => switchEntryLayout(opt.value)}
                    className={`h-5 px-1.5 rounded-[var(--radius-sm)] text-[10.5px] font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
              {colCount < MAX_COL_COUNT && (
                <button
                  type="button"
                  title={(locale !== 'zh' && locale !== 'zh-TW') ? `Add column (up to ${MAX_COL_COUNT})` : `增加一列（最多 ${MAX_COL_COUNT} 列）`}
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Add column' : '增加一列'}
                  onClick={() => switchEntryLayout(countToColLayout(colCount + 1))}
                  className="h-5 w-5 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--accent-fg)] hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
                >
                  <Icon name="plus" size={11} />
                </button>
              )}
            </div>

            {colCount >= 2 && (
              <ColumnDistributionPopover
                align="right"
                colCount={colCount}
                widths={resolvedWidths}
                aligns={resolvedAligns}
                onAddColumn={colCount < MAX_COL_COUNT ? () => switchEntryLayout(countToColLayout(colCount + 1)) : undefined}
                onRemoveColumn={colCount > 2 ? () => switchEntryLayout(countToColLayout(colCount - 1)) : undefined}
                onChange={(nextW, nextA) => {
                  patchEntry(cur => ({
                    ...cur,
                    colWidths: nextW,
                    colAligns: nextA,
                  }))
                  syncPreviewToSection(sec.id, { moduleIdx: secIdx, title: sec.title, pulse: true })
                }}
                trigger={({ open, toggle }) => (
                  <button
                    type="button"
                    aria-expanded={open}
                    title={(locale !== 'zh' && locale !== 'zh-TW') ? 'Adjust column width ratio & alignment' : '调整各列宽度比例与对齐'}
                    onClick={toggle}
                    className={`h-6 px-1.5 rounded-[var(--radius-md)] border inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors ${
                      open
                        ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                        : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <span className="font-studio-mono text-[10px]">{formatRatioSummary(resolvedWidths)}</span>
                    <Icon name="chevron-down" size={10.5} />
                  </button>
                )}
              />
            )}

            <IconButton
              icon="arrow-up"
              label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Move up' : '上移这段'}
              size="sm"
              disabled={eIdx === 0}
              onClick={() => moveEntry(-1)}
            />
            <IconButton
              icon="arrow-down"
              label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Move down' : '下移这段'}
              size="sm"
              disabled={eIdx === totalEntries - 1}
              onClick={() => moveEntry(1)}
            />
            <IconButton
              icon="copy"
              label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Duplicate entry' : '复制这段'}
              size="sm"
              onClick={duplicateEntry}
            />
            <IconButton
              icon="trash"
              label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Delete entry' : '删除这段'}
              size="sm"
              onClick={removeEntry}
            />
          </div>
        </div>

        {!isCollapsed && (
          <div className="p-2.5 space-y-2.5 bg-[var(--surface-card)]">
            {/* 1~4 column header inputs (mirroring proportional column ratios & alignments; 1col stays full width) */}
            <div
              className={`grid gap-1.5 grid-cols-1 ${colCount >= 2 ? 'sm:grid-cols-[var(--cv-cols)]' : ''}`}
              style={
                colCount >= 2
                  ? ({
                      '--cv-cols': resolvedWidths.map(w => `minmax(0, ${w}fr)`).join(' '),
                    } as CSSProperties)
                  : undefined
              }
            >
              {Array.from({ length: colCount }, (_, colIdx) => {
                const colAlign = resolvedAligns[colIdx] ?? 'left'
                const alignCls =
                  colAlign === 'right'
                    ? 'sm:text-right'
                    : colAlign === 'center'
                      ? 'sm:text-center'
                      : colAlign === 'justify'
                        ? 'sm:text-justify'
                        : 'text-left'
                return (
                  <input
                    key={colIdx}
                    type="text"
                    aria-label={phList[colIdx] ?? `第 ${colIdx + 1} 列`}
                    placeholder={phList[colIdx] ?? `第 ${colIdx + 1} 列`}
                    value={entry.cols[colIdx] ?? ''}
                    onChange={ev => {
                      const val = ev.target.value
                      patchEntry(cur => {
                        const nextCols = Array.from({ length: colCount }, (_, idx) => cur.cols[idx] ?? '')
                        nextCols[colIdx] = val
                        return { ...cur, cols: nextCols }
                      })
                    }}
                    className={`w-full h-8 min-w-0 px-2.5 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-card)] hover:border-[var(--border-strong)] focus:border-[var(--brand-ring)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none transition-colors ${
                      colIdx === 0 ? 'font-semibold' : ''
                    } ${alignCls}`}
                  />
                )
              })}
            </div>

            {/* Optional pill badges (e.g. 985 / 211 / 双一流) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {entry.badges.map((b, bIdx) => (
                <span
                  key={`${b}-${bIdx}`}
                  className="inline-flex items-center gap-1 h-5 px-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] text-[var(--accent-fg)] text-[10.5px] font-medium"
                >
                  <span>{b}</span>
                  <button
                    type="button"
                    aria-label={isZh ? `移除标签 ${b}` : `Remove badge ${b}`}
                    onClick={() =>
                      patchEntry(cur => ({
                        ...cur,
                        badges: cur.badges.filter((_, idx) => idx !== bIdx),
                      }))
                    }
                    className="hover:opacity-70 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Add tag badge' : '添加小标签'}
                  placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? '+ Tag (e.g. Honors)' : '+ 标签（如 985 / 专利）'}
                  value={badgeInputVal}
                  onChange={ev => setBadgeDrafts(prev => ({ ...prev, [entry.id]: ev.target.value }))}
                  onKeyDown={ev => {
                    if (ev.key === 'Enter' && badgeInputVal.trim()) {
                      ev.preventDefault()
                      const tag = badgeInputVal.trim()
                      patchEntry(cur => ({ ...cur, badges: [...cur.badges, tag] }))
                      setBadgeDrafts(prev => ({ ...prev, [entry.id]: '' }))
                    }
                  }}
                  className="h-5 w-32 px-1.5 rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)] bg-transparent focus:border-[var(--brand-ring)] text-[10.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none"
                />
              </div>
            </div>

            {/* Optional summary / subtitle line (controlled by openSummaries so clearing never unmounts mid-edit) */}
            {(Boolean(entry.summary) || Boolean(openSummaries[entry.id])) && (
              <div className="flex items-start gap-1.5">
                {entry.summary.includes('\n') ? (
                  <textarea
                    rows={2}
                    aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Brief overview' : '补充说明'}
                    placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Brief description or coursework' : '补充说明（如主修课程、项目简介）'}
                    value={entry.summary}
                    onChange={ev => patchEntry(cur => ({ ...cur, summary: ev.target.value }))}
                    className="flex-1 px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs text-[var(--ink-secondary)] outline-none resize-y"
                  />
                ) : (
                  <InlineRichInput
                    className="flex-1"
                    value={entry.summary}
                    ariaLabel={(locale !== 'zh' && locale !== 'zh-TW') ? 'Brief overview' : '补充说明'}
                    placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Brief description or coursework' : '补充说明（如主修课程、项目简介）'}
                    onChange={nextVal => patchEntry(cur => ({ ...cur, summary: nextVal }))}
                  />
                )}
                <button
                  type="button"
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Hide note' : '收起简介行'}
                  onClick={() => {
                    patchEntry(cur => ({ ...cur, summary: '' }))
                    setOpenSummaries(prev => ({ ...prev, [entry.id]: false }))
                  }}
                  className="mt-1 h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
                >
                  <Icon name="x" size={12} />
                </button>
              </div>
            )}

            {/* Syntax-free rich bullet inputs */}
            <div className="space-y-1.5">
              {entry.bullets.map((bullet, bIdx) => (
                <div key={`${entry.id}-b-${bIdx}`} className="flex items-start gap-1.5">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--ink-muted)] shrink-0" />
                  <InlineRichInput
                    className="flex-1"
                    value={bullet}
                    ariaLabel={isZh ? `第 ${bIdx + 1} 条要点` : `Bullet ${bIdx + 1}`}
                    placeholder={
                      !isZh
                        ? 'Action + measurable impact (press Enter to add next bullet)'
                        : '填写具体职责与量化成果（按回车新增下一条，选中点 B 加粗）'
                    }
                    onChange={nextVal =>
                      patchEntry(cur => {
                        const nextBullets = [...cur.bullets]
                        nextBullets[bIdx] = nextVal
                        return { ...cur, bullets: nextBullets }
                      })
                    }
                    onEnter={() =>
                      patchEntry(cur => {
                        const nextBullets = [...cur.bullets]
                        nextBullets.splice(bIdx + 1, 0, '')
                        return { ...cur, bullets: nextBullets }
                      })
                    }
                    onBackspaceEmpty={() => {
                      if (entry.bullets.length <= 1) return
                      patchEntry(cur => ({
                        ...cur,
                        bullets: cur.bullets.filter((_, idx) => idx !== bIdx),
                      }))
                    }}
                  />
                  <button
                    type="button"
                    aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Remove bullet' : '删除此条要点'}
                    onClick={() =>
                      patchEntry(cur => ({
                        ...cur,
                        bullets: cur.bullets.filter((_, idx) => idx !== bIdx),
                      }))
                    }
                    className="mt-1 h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              ))}
            </div>

            {/* Footer actions: Add bullet + Card AI Polish */}
            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  icon="plus"
                  onClick={() => patchEntry(cur => ({ ...cur, bullets: [...cur.bullets, ''] }))}
                >
                  {t('form.addBullet')}
                </Button>
                {!entry.summary && !openSummaries[entry.id] && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setOpenSummaries(prev => ({ ...prev, [entry.id]: true }))}
                  >
                    {(locale !== 'zh' && locale !== 'zh-TW') ? '+ Note' : '+ 简介行'}
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                <Button
                  variant={notesOpenKey === entryKey ? 'accent' : 'ghost'}
                  size="sm"
                  icon="mic"
                  onClick={() => {
                    if (notesOpenKey === entryKey) {
                      setNotesOpenKey(null)
                      setNotesPreview(null)
                      setNotesErr('')
                    } else {
                      setNotesOpenKey(entryKey)
                      setNotesPreview(null)
                      setNotesErr('')
                      setNotesInput(
                        [entry.cols.filter(Boolean).join(' '), entry.summary, ...entry.bullets.filter(Boolean)]
                          .filter(Boolean)
                          .join('；'),
                      )
                    }
                  }}
                >
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Notes→Pro' : '口语成稿'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon="sparkles"
                  loading={polishingKey === entryKey}
                  disabled={Boolean(polishingKey)}
                  onClick={() => {
                    const narrative = [
                      entry.summary.trim(),
                      ...entry.bullets.filter(b => b.trim()).map(b => `- ${b.trim()}`),
                    ]
                      .filter(Boolean)
                      .join('\n')
                    void runCardAiPolish(
                      entryKey,
                      narrative,
                      `${sec.title}｜${entry.cols.filter(Boolean).join(' ')}`,
                      targetJd?.trim() ? 'tailor_jd_block' : 'expand_star',
                    )
                  }}
                >
                  {targetJd?.trim()
                    ? isZh
                      ? 'AI 贴合 JD 润色'
                      : 'AI Tailor to JD'
                    : ec.form.aiPolish}
                </Button>
                {onAddReviewComment && (
                  <Button
                    variant={commentTargetKey === entryKey ? 'accent' : 'ghost'}
                    size="sm"
                    icon="comment-add"
                    title={ec.form.reviewComment}
                    onClick={() => {
                      setCommentTargetKey(cur => (cur === entryKey ? null : entryKey))
                      setCommentDraft('')
                    }}
                  >
                    {ec.form.reviewComment}
                  </Button>
                )}
                {onAskAi && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const narrative = [
                        entry.cols.filter(Boolean).join(' | '),
                        entry.summary.trim(),
                        ...entry.bullets.filter(Boolean).map(b => `- ${b}`),
                      ]
                        .filter(Boolean)
                        .join('\n')
                      onAskAi({
                        prompt: isZh
                          ? `请针对「${sec.title} · ${entry.cols[0] || '当前经历'}」帮我深度优化表达并突出量化成果。`
                          : `Optimize the wording and highlight measurable outcomes for "${sec.title} · ${entry.cols[0] || 'this entry'}".`,
                        autoSend: false,
                        selection: { text: narrative, sectionTitle: sec.title },
                      })
                    }}
                  >
                    {ec.form.aiAskSection}
                  </Button>
                )}
              </div>
            </div>

            {/* Codex 风格段级行内批注输入条 */}
            {commentTargetKey === entryKey && onAddReviewComment && (
              <div className="p-2 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/25 flex items-center gap-1.5">
                <Icon name="comment" size={13} className="text-[var(--accent-fg)] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  aria-label={ec.form.reviewComment}
                  placeholder={
                    isZh
                      ? '写下你的修改意见（如：突出高并发压测指标、压缩到 3 条），回车加入批注队列…'
                      : 'Write feedback (e.g. tighten to 3 quantified bullets) and press Enter…'
                  }
                  value={commentDraft}
                  onChange={e => setCommentDraft(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing && commentDraft.trim()) {
                      e.preventDefault()
                      submitFormComment(sec.title, summaryLine)
                    } else if (e.key === 'Escape') {
                      setCommentTargetKey(null)
                    }
                  }}
                  className="flex-1 h-7 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
                />
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!commentDraft.trim()}
                  onClick={() => submitFormComment(sec.title, summaryLine)}
                >
                  {isZh ? '加入队列' : 'Queue'}
                </Button>
                <IconButton icon="x" label={ec.modals.cancel} size="sm" onClick={() => setCommentTargetKey(null)} />
              </div>
            )}

            {/* 口语速记 → AI 一键专业成稿面板（覆盖本段） */}
            {notesOpenKey === entryKey && (
              <div className="p-2.5 rounded-[var(--radius-md)] border border-[var(--brand-ring)]/70 bg-[var(--surface-subtle)]/80 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--ink-primary)]">
                    <Icon name="mic" size={13} className="text-[var(--accent-fg)]" />
                    <span>{isZh ? '口语速记 → AI 一键转专业经历' : 'Plain Notes → AI Polished Entry'}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Combobox
                      ariaLabel={ec.agent.playbookAria}
                      controlSize="xs"
                      wrapperClassName="w-[172px]"
                      placeholder={ec.agent.playbookPlaceholder}
                      value={notesScenario}
                      onValueChange={setNotesScenario}
                      options={regionalScenarioOptions}
                    />
                    <IconButton
                      icon="x"
                      label={ec.modals.cancel}
                      size="sm"
                      onClick={() => {
                        setNotesOpenKey(null)
                        setNotesPreview(null)
                      }}
                    />
                  </div>
                </div>
                <textarea
                  rows={3}
                  aria-label={ec.form.aiFromNotes}
                  placeholder={ec.form.aiNotesPlaceholder}
                  value={notesInput}
                  onChange={e => setNotesInput(e.target.value)}
                  className="w-full p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none resize-y"
                />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10.5px] text-[var(--ink-muted)]">
                    {isZh
                      ? '自动提炼多栏标题 + STAR/XYZ 专业要点，缺数字处以 [约 X%] 占位，绝不编造'
                      : 'Generates structured headers & quantified XYZ bullets with [~X%] placeholders—never fabricated.'}
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    icon="sparkles"
                    loading={notesLoadingKey === entryKey}
                    disabled={Boolean(notesLoadingKey) || !notesInput.trim()}
                    onClick={() => void runDraftFromNotes(entryKey, sec.title)}
                  >
                    {ec.form.aiNotesGenerate}
                  </Button>
                </div>

                {notesErr && (
                  <div
                    role="alert"
                    className="px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[11px] text-[var(--status-danger-fg)]"
                  >
                    {notesErr}
                  </div>
                )}

                {notesPreview?.targetKey === entryKey && (
                  <div className="p-2.5 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--surface-card)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--accent-fg)]">
                        预览专业稿{notesScenario ? `（${getScenarioById(notesScenario)?.label ?? ''}）` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            const np = notesPreview
                            patchEntry(cur => {
                              const filledCols = np.cols.filter(Boolean).length >= 2 ? np.cols : cur.cols
                              const nextCount = Math.max(1, Math.min(MAX_COL_COUNT, filledCols.length || cur.cols.length))
                              return {
                                ...cur,
                                cols: filledCols.length ? filledCols : cur.cols,
                                layout: countToColLayout(nextCount),
                                ...(nextCount >= 2 && nextCount !== cur.cols.length
                                  ? {
                                      colWidths: defaultColumnWidths(nextCount),
                                      colAligns: defaultColumnAligns(nextCount),
                                    }
                                  : {}),
                                badges: np.badges.length ? np.badges : cur.badges,
                                summary: np.summary || cur.summary,
                                bullets: np.bullets,
                              }
                            })
                            setNotesPreview(null)
                            setNotesOpenKey(null)
                            toast('已将 AI 专业稿填入本段经历', 'success')
                          }}
                        >
                          填入本段
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setNotesPreview(null)}>
                          放弃
                        </Button>
                      </div>
                    </div>
                    {notesPreview.cols.filter(Boolean).length > 0 && (
                      <div className="text-xs font-semibold text-[var(--ink-primary)] flex flex-wrap gap-2">
                        {notesPreview.cols.filter(Boolean).map((c, idx) => (
                          <span key={idx} className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)]">
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                    {notesPreview.summary && (
                      <p className="text-[11.5px] text-[var(--ink-secondary)]">{notesPreview.summary.replace(/\*\*/g, '')}</p>
                    )}
                    <ul className="space-y-1 text-[12px] text-[var(--ink-primary)] list-disc pl-4">
                      {notesPreview.bullets.map((b, i) => (
                        <li key={i}>{b.replace(/\*\*/g, '')}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Inline AI Polish diff & accept panel (NEVER modifies cols/layout!) */}
            {activePreview && (
              <div className="p-2.5 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/35 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--accent-fg)]">
                    {t('form.aiPreviewTitle')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        patchEntry(cur =>
                          activePreview.bullets.length > 0
                            ? {
                                ...cur,
                                ...(activePreview.summary ? { summary: activePreview.summary } : {}),
                                bullets: activePreview.bullets,
                              }
                            : {
                                ...cur,
                                bullets: activePreview.summary ? [activePreview.summary] : cur.bullets,
                              },
                        )
                        setPolishPreview(null)
                        toast(t('form.aiApplied'), 'success')
                      }}
                    >
                      {t('form.aiAccept')}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setPolishPreview(null)}>
                      {t('form.aiDiscard')}
                    </Button>
                  </div>
                </div>
                {activePreview.summary && activePreview.bullets.length > 0 && (
                  <p className="text-[12px] text-[var(--ink-secondary)] leading-relaxed border-l-2 border-[var(--brand-ring)] pl-2">
                    {activePreview.summary.replace(/\*\*/g, '')}
                  </p>
                )}
                <ul className="space-y-1 text-[12px] text-[var(--ink-primary)] list-disc pl-4">
                  {(activePreview.bullets.length ? activePreview.bullets : [activePreview.summary]).map((line, i) => (
                    <li key={i}>{line.replace(/\*\*/g, '')}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  const renderSectionCard = (sec: ResumeSectionBlock, secIdx: number, totalSections: number, inSidebar = false) => {
    const secKey = `sec:${sec.id}`
    const activePreview = polishPreview?.targetKey === secKey ? polishPreview : null

    return (
      <section
        key={sec.id}
        data-form-sec={sec.id}
        data-form-sec-idx={secIdx}
        onFocusCapture={() =>
          syncPreviewOnSectionEnter(sec.id, { moduleIdx: secIdx, title: sec.title })
        }
        className={`rounded-[var(--radius-xl)] border bg-[var(--surface-card)] overflow-hidden scroll-mt-14 transition-colors ${
          highlightedSecId === sec.id
            ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/15'
            : 'border-[var(--border-default)]'
        }`}
      >
        {/* Section header bar */}
        <div className="px-3 py-2 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/70 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {inSidebar && (
              <Badge tone="neutral">{(locale !== 'zh' && locale !== 'zh-TW') ? 'Sidebar' : '侧栏'}</Badge>
            )}
            <input
              type="text"
              aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Section title' : '模块标题'}
              value={sec.title}
              onChange={ev => updateSection(sec.id, s => ({ ...s, title: ev.target.value }), inSidebar)}
              className="h-7 min-w-0 flex-1 max-w-[220px] px-1.5 rounded-[var(--radius-sm)] border border-transparent hover:bg-[var(--surface-card)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[13px] font-bold text-[var(--ink-primary)] outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 flex-wrap shrink-0 max-w-full">
            {sec.kind === 'entries' && (
              <>
                <Button
                  variant={notesOpenKey === `new:${sec.id}` ? 'accent' : 'secondary'}
                  size="sm"
                  icon="mic"
                  title="随手写几句大白话/简写草稿，让 AI 一键生成专业结构化经历"
                  onClick={() => {
                    const key = `new:${sec.id}`
                    if (notesOpenKey === key) {
                      setNotesOpenKey(null)
                      setNotesPreview(null)
                      setNotesErr('')
                    } else {
                      setNotesOpenKey(key)
                      setNotesPreview(null)
                      setNotesErr('')
                      setNotesInput('')
                    }
                  }}
                >
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Notes→AI' : '口语生成'}
                </Button>
                <Button
                  variant="accent"
                  size="sm"
                  icon="plus"
                  onClick={() => {
                    const lastLayout = sec.entries?.[sec.entries.length - 1]?.layout ?? '3col'
                    const nextEntry = createEntryForSection(sec.title, lastLayout, locale)
                    updateSection(
                      sec.id,
                      s => ({ ...s, entries: [...(s.entries ?? []), nextEntry] }),
                      inSidebar,
                    )
                    syncPreviewToSection(sec.id, { moduleIdx: secIdx, title: sec.title, pulse: true })
                  }}
                >
                  {t('form.addEntry')}
                </Button>
              </>
            )}

            {onAddReviewComment && (() => {
              const secCommentKey = `sec-comment:${sec.id}`
              const pendingForSec = (reviewComments ?? []).filter(
                c => c.status === 'pending' && c.sectionTitle === sec.title,
              ).length
              return (
                <button
                  type="button"
                  title={ec.form.reviewComment}
                  onClick={() => {
                    setCommentTargetKey(cur => (cur === secCommentKey ? null : secCommentKey))
                    setCommentDraft('')
                  }}
                  className={`h-6 px-1.5 rounded-[var(--radius-sm)] border inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors ${
                    commentTargetKey === secCommentKey || pendingForSec > 0
                      ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon name="comment-add" size={11.5} />
                  {pendingForSec > 0 && <span className="font-studio-mono text-[10px]">{pendingForSec}</span>}
                </button>
              )
            })()}

            {sec.kind === 'list' && (
              <div className="inline-flex items-center p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-default)]">
                {(
                  [
                    { v: 'list', label: (locale !== 'zh' && locale !== 'zh-TW') ? '1 Col' : '单列' },
                    { v: '2col-grid', label: (locale !== 'zh' && locale !== 'zh-TW') ? '2 Col' : '两列' },
                  ] as const
                ).map(opt => {
                  const active = (sec.listLayout ?? 'list') === opt.v
                  return (
                    <button
                      key={opt.v}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        updateSection(sec.id, s => ({ ...s, listLayout: opt.v }), inSidebar)
                        syncPreviewToSection(sec.id, { moduleIdx: secIdx, title: sec.title, pulse: true })
                      }}
                      className={`h-5 px-1.5 rounded-[var(--radius-sm)] text-[10.5px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            )}

            {doc.pageEnvelope === 'split-page' && (
              <button
                type="button"
                title={
                  inSidebar
                    ? isZh
                      ? '将此模块移至主栏'
                      : 'Move section to main column'
                    : isZh
                      ? '将此模块移至左侧栏'
                      : 'Move section to sidebar'
                }
                onClick={() => transferSectionColumn(sec.id, inSidebar)}
                className="h-6 px-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
              >
                <Icon name={inSidebar ? 'arrow-right' : 'arrow-left'} size={11} />
                <span>{inSidebar ? (isZh ? '移至主栏' : 'Main') : isZh ? '移至侧栏' : 'Sidebar'}</span>
              </button>
            )}

            {(sec.kind === 'entries' || sec.kind === 'list') &&
              /科研|论文|发表|著作|学术|成果|publication|research|paper|academic/i.test(sec.title) && (
                <button
                  type="button"
                  title={isZh ? '粘贴 BibTeX 一键格式化导入学术论文' : 'Import publications from BibTeX'}
                  onClick={() => {
                    setBibtexTargetSecId(cur => (cur === sec.id ? null : sec.id))
                    setBibtexRaw('')
                    setBibtexAuthor(doc.header.name || '')
                  }}
                  className={`h-6 px-1.5 rounded-[var(--radius-sm)] border inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors ${
                    bibtexTargetSecId === sec.id
                      ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)]'
                  }`}
                >
                  <Icon name="book-open" size={11} />
                  <span>BibTeX</span>
                </button>
              )}

            <IconButton
              icon="arrow-up"
              label={!isZh ? 'Move section up' : '上移模块'}
              size="sm"
              disabled={secIdx === 0}
              onClick={() => moveSection(secIdx, -1, inSidebar)}
            />
            <IconButton
              icon="arrow-down"
              label={!isZh ? 'Move section down' : '下移模块'}
              size="sm"
              disabled={secIdx === totalSections - 1}
              onClick={() => moveSection(secIdx, 1, inSidebar)}
            />
            <IconButton
              icon="trash"
              label={!isZh ? 'Delete section' : '删除模块'}
              size="sm"
              onClick={() => removeSection(sec.id, inSidebar)}
            />
          </div>
        </div>

        {/* Section body by kind */}
        <div className="p-3 space-y-2.5">
          {/* BibTeX 学术论文快捷导入卡片 */}
          {bibtexTargetSecId === sec.id && (
            <div className="p-2.5 rounded-[var(--radius-lg)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/25 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--accent-fg)] inline-flex items-center gap-1.5">
                  <Icon name="book-open" size={12} />
                  <span>{isZh ? 'BibTeX 学术论文一键导入' : 'Quick BibTeX Publication Importer'}</span>
                </span>
                <button
                  type="button"
                  aria-label={isZh ? '关闭 BibTeX 导入' : 'Close BibTeX importer'}
                  onClick={() => setBibtexTargetSecId(null)}
                  className="h-5 w-5 rounded flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <Icon name="x" size={12} />
                </button>
              </div>
              <textarea
                rows={4}
                aria-label={isZh ? '粘贴 BibTeX 内容' : 'Paste BibTeX entries'}
                placeholder={
                  isZh
                    ? '@inproceedings{zhang2025layout,\n  author={Zhang, Zhiyuan and Li, Ming},\n  title={LayoutGraph: Hierarchical Document Parsing},\n  booktitle={CVPR},\n  year={2025}\n}'
                    : '@inproceedings{smith2025,\n  author={Smith, Alex and Doe, Jane},\n  title={Fast Distributed Consensus},\n  booktitle={SOSP},\n  year={2025}\n}'
                }
                value={bibtexRaw}
                onChange={e => setBibtexRaw(e.target.value)}
                className="w-full p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] font-studio-mono text-[11px] leading-relaxed text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
              />
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  aria-label={isZh ? '自动加粗作者姓名' : 'Bold author name'}
                  placeholder={isZh ? '自动加粗本人姓名（选填）' : 'Highlight your name (optional)'}
                  value={bibtexAuthor}
                  onChange={e => setBibtexAuthor(e.target.value)}
                  className="h-7 flex-1 min-w-[140px] px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[11.5px] text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
                />
                <Button
                  variant="primary"
                  size="sm"
                  icon="plus"
                  disabled={parsedBibtex.length === 0}
                  onClick={() => importBibtexIntoSection(sec.id, inSidebar)}
                >
                  {isZh
                    ? `导入 ${parsedBibtex.length} 篇论文`
                    : `Import ${parsedBibtex.length} Entry${parsedBibtex.length === 1 ? '' : 's'}`}
                </Button>
              </div>
              {parsedBibtex.length > 0 && (
                <div className="text-[11px] text-[var(--ink-secondary)] bg-[var(--surface-card)] rounded-[var(--radius-md)] border border-[var(--border-default)] p-2 space-y-1 max-h-28 overflow-y-auto">
                  {parsedBibtex.slice(0, 4).map((e, idx) => (
                    <div key={`${e.key}-${idx}`} className="truncate">
                      • {formatBibtexEntryAsBullet(e, bibtexAuthor).replace(/[*]/g, '')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* 模块级 Codex 批注输入条 */}
          {commentTargetKey === `sec-comment:${sec.id}` && onAddReviewComment && (
            <div className="p-2 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/25 flex items-center gap-1.5">
              <Icon name="comment" size={13} className="text-[var(--accent-fg)] shrink-0" />
              <input
                type="text"
                autoFocus
                aria-label={`给「${sec.title}」添加审阅批注`}
                placeholder={`针对「${sec.title}」留批注（如：按倒序重排并压缩篇幅），回车加入批注队列…`}
                value={commentDraft}
                onChange={e => setCommentDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && commentDraft.trim()) {
                    e.preventDefault()
                    submitFormComment(sec.title, `模块「${sec.title}」`)
                  } else if (e.key === 'Escape') {
                    setCommentTargetKey(null)
                  }
                }}
                className="flex-1 h-7 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
              />
              <Button
                variant="primary"
                size="sm"
                disabled={!commentDraft.trim()}
                onClick={() => submitFormComment(sec.title, `模块「${sec.title}」`)}
              >
                加入队列
              </Button>
              <IconButton icon="x" label="取消批注" size="sm" onClick={() => setCommentTargetKey(null)} />
            </div>
          )}

          {/* 口语速记 → AI 一键新建一段专业经历 */}
          {sec.kind === 'entries' && notesOpenKey === `new:${sec.id}` && (
            <div className="p-2.5 rounded-[var(--radius-lg)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/20 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                    <Icon name="mic" size={13.5} className="text-[var(--accent-fg)]" />
                    <span>{isZh ? `口语速记 → 一键生成新一段「${sec.title}」` : `Notes → Draft New "${sec.title}" Entry`}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Combobox
                      ariaLabel={ec.agent.playbookAria}
                      controlSize="xs"
                      wrapperClassName="w-[172px]"
                      placeholder={ec.agent.playbookPlaceholder}
                      value={notesScenario}
                      onValueChange={setNotesScenario}
                      options={regionalScenarioOptions}
                    />
                    <IconButton
                      icon="x"
                      label={ec.modals.cancel}
                      size="sm"
                      onClick={() => {
                        setNotesOpenKey(null)
                        setNotesPreview(null)
                      }}
                    />
                  </div>
                </div>
                <textarea
                  rows={3}
                  aria-label={ec.form.aiFromNotes}
                  placeholder={ec.form.aiNotesPlaceholder}
                  value={notesInput}
                  onChange={e => setNotesInput(e.target.value)}
                  className="w-full p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none resize-y"
                />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10.5px] text-[var(--ink-muted)]">
                    {isZh
                      ? '自动生成多栏标题 + 专业 STAR/XYZ 要点（缺数据用 [约 X%] 占位，绝不编造）'
                      : 'Generates structured headers & XYZ bullets ([~X%] placeholders for missing metrics).'}
                  </span>
                <Button
                  variant="primary"
                  size="sm"
                  icon="sparkles"
                  loading={notesLoadingKey === `new:${sec.id}`}
                  disabled={Boolean(notesLoadingKey) || !notesInput.trim()}
                  onClick={() => void runDraftFromNotes(`new:${sec.id}`, sec.title)}
                >
                  一键生成专业经历
                </Button>
              </div>

              {notesErr && (
                <div
                  role="alert"
                  className="px-2.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[11px] text-[var(--status-danger-fg)]"
                >
                  {notesErr}
                </div>
              )}

              {notesPreview?.targetKey === `new:${sec.id}` && (
                <div className="p-2.5 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--surface-card)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--accent-fg)]">
                      生成预览（确认后直接插入本模块）
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          const np = notesPreview
                          const cols = np.cols.length ? np.cols : ['', '', '']
                          const cnt = Math.max(1, Math.min(MAX_COL_COUNT, cols.length))
                          const created: ExperienceEntry = {
                            id: formUid('ent'),
                            rawMd: '',
                            dirty: true,
                            layout: countToColLayout(cnt),
                            cols,
                            ...(cnt >= 2
                              ? {
                                  colWidths: defaultColumnWidths(cnt),
                                  colAligns: defaultColumnAligns(cnt),
                                }
                              : {}),
                            badges: np.badges,
                            summary: np.summary,
                            bullets: np.bullets,
                          }
                          updateSection(
                            sec.id,
                            s => ({ ...s, entries: [...(s.entries ?? []), created] }),
                            inSidebar,
                          )
                          syncPreviewToSection(sec.id, { moduleIdx: secIdx, title: sec.title, pulse: true })
                          setNotesPreview(null)
                          setNotesOpenKey(null)
                          setNotesInput('')
                          toast(`已将专业经历插入「${sec.title}」`, 'success')
                        }}
                      >
                        插入为新一段
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setNotesPreview(null)}>
                        放弃
                      </Button>
                    </div>
                  </div>
                  {notesPreview.cols.filter(Boolean).length > 0 && (
                    <div className="text-xs font-semibold text-[var(--ink-primary)] flex flex-wrap gap-2">
                      {notesPreview.cols.filter(Boolean).map((c, idx) => (
                        <span key={idx} className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)]">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                  {notesPreview.summary && (
                    <p className="text-[11.5px] text-[var(--ink-secondary)]">{notesPreview.summary.replace(/\*\*/g, '')}</p>
                  )}
                  <ul className="space-y-1 text-[12px] text-[var(--ink-primary)] list-disc pl-4">
                    {notesPreview.bullets.map((b, i) => (
                      <li key={i}>{b.replace(/\*\*/g, '')}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {sec.kind === 'entries' && (
            <>
              {(sec.entries ?? []).map((entry, eIdx) =>
                renderExperienceCard(sec, secIdx, entry, eIdx, sec.entries?.length ?? 0, inSidebar),
              )}
              {(!sec.entries || sec.entries.length === 0) && (
                <div className="py-4 text-center text-xs text-[var(--ink-muted)]">
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'No entries yet — click "+ Add Entry" above.' : '暂无经历条目，点击右上角「+ 添加一段」即可新增。'}
                </div>
              )}
            </>
          )}

          {sec.kind === 'list' && (
            <div className="space-y-2">
              {(sec.items ?? []).map((item: KeyValueItem, idx: number) => (
                <div key={item.id} className="flex items-start gap-1.5">
                  <input
                    type="text"
                    aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Category label (optional)' : '分类标签（可选）'}
                    placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Label (opt)' : '分类（可选）'}
                    value={item.label}
                    onChange={ev =>
                      updateSection(
                        sec.id,
                        s => ({
                          ...s,
                          items: (s.items ?? []).map((x, i) => (i === idx ? { ...x, label: ev.target.value } : x)),
                        }),
                        inSidebar,
                      )
                    }
                    className="w-28 sm:w-44 h-[30px] px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none shrink-0"
                  />
                  <InlineRichInput
                    className="flex-1"
                    value={item.text}
                    ariaLabel={isZh ? `第 ${idx + 1} 项内容` : `Item ${idx + 1}`}
                    placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Skill, certificate, or achievement...' : '填写技能、证书或荣誉详情…'}
                    onChange={val =>
                      updateSection(
                        sec.id,
                        s => ({
                          ...s,
                          items: (s.items ?? []).map((x, i) => (i === idx ? { ...x, text: val } : x)),
                        }),
                        inSidebar,
                      )
                    }
                    onEnter={() =>
                      updateSection(
                        sec.id,
                        s => {
                          const arr = [...(s.items ?? [])]
                          arr.splice(idx + 1, 0, { id: formUid('kv'), label: '', text: '' })
                          return { ...s, items: arr }
                        },
                        inSidebar,
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Remove item' : '删除此条'}
                    onClick={() =>
                      updateSection(
                        sec.id,
                        s => ({ ...s, items: (s.items ?? []).filter((_, i) => i !== idx) }),
                        inSidebar,
                      )
                    }
                    className="mt-1 h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              ))}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <Button
                  variant="ghost"
                  size="sm"
                  icon="plus"
                  onClick={() =>
                    updateSection(
                      sec.id,
                      s => ({ ...s, items: [...(s.items ?? []), { id: formUid('kv'), label: '', text: '' }] }),
                      inSidebar,
                    )
                  }
                >
                  {t('form.addItem')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon="sparkles"
                  loading={polishingKey === secKey}
                  disabled={Boolean(polishingKey)}
                  onClick={() => {
                    const txt = (sec.items ?? [])
                      .map(it => (it.label ? `- **${it.label}**：${it.text}` : `- ${it.text}`))
                      .join('\n')
                    void runCardAiPolish(secKey, txt, sec.title)
                  }}
                >
                  {t('form.aiPolish')}
                </Button>
              </div>
            </div>
          )}

          {sec.kind === 'text' && (
            <div className="space-y-2">
              <textarea
                aria-label={sec.title}
                rows={3}
                value={(sec.paragraphs ?? []).join('\n\n')}
                onChange={ev =>
                  updateSection(
                    sec.id,
                    s => ({ ...s, paragraphs: ev.target.value.split(/\n{2,}/) }),
                    inSidebar,
                  )
                }
                placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Write a concise summary...' : '写 2–3 句个人亮点总结…'}
                className="w-full p-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] outline-none resize-y"
              />
              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  icon="sparkles"
                  loading={polishingKey === secKey}
                  disabled={Boolean(polishingKey)}
                  onClick={() => void runCardAiPolish(secKey, (sec.paragraphs ?? []).join('\n'), sec.title)}
                >
                  {t('form.aiPolish')}
                </Button>
              </div>
            </div>
          )}

          {sec.kind === 'table' && sec.table && (() => {
            const tbl = sec.table
            const preItems = sec.preambleItems ?? []
            return (
            <div className="space-y-2.5">
              {preItems.length > 0 && (
                <div className="space-y-1.5">
                  {preItems.map((it, pIdx) => (
                    <div key={it.id} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Field label' : '信息项名称'}
                        placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Label' : '项名称'}
                        value={it.label}
                        onChange={ev =>
                          updateSection(
                            sec.id,
                            s => ({
                              ...s,
                              preambleItems: (s.preambleItems ?? []).map((x, i) =>
                                i === pIdx ? { ...x, label: ev.target.value } : x,
                              ),
                            }),
                            inSidebar,
                          )
                        }
                        className="w-28 sm:w-40 h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs font-medium text-[var(--ink-primary)] outline-none shrink-0"
                      />
                      <input
                        type="text"
                        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Field value' : '信息项内容'}
                        placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Value' : '填写内容'}
                        value={it.text}
                        onChange={ev =>
                          updateSection(
                            sec.id,
                            s => ({
                              ...s,
                              preambleItems: (s.preambleItems ?? []).map((x, i) =>
                                i === pIdx ? { ...x, text: ev.target.value } : x,
                              ),
                            }),
                            inSidebar,
                          )
                        }
                        className="flex-1 h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs text-[var(--ink-primary)] outline-none"
                      />
                      <button
                        type="button"
                        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Delete info item' : '删除此信息项'}
                        onClick={() =>
                          updateSection(
                            sec.id,
                            s => ({
                              ...s,
                              preambleItems: (s.preambleItems ?? []).filter((_, i) => i !== pIdx),
                            }),
                            inSidebar,
                          )
                        }
                        className="h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
                      >
                        <Icon name="x" size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="overflow-x-auto border border-[var(--border-default)] rounded-[var(--radius-md)]">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--surface-subtle)]">
                      {tbl.headers.map((h, cIdx) => (
                        <th key={cIdx} className="p-1 border-b border-r border-[var(--border-default)]">
                          <div className="flex items-center gap-0.5">
                            <input
                              type="text"
                              aria-label={isZh ? `表头第 ${cIdx + 1} 列` : `Header column ${cIdx + 1}`}
                              value={h}
                              onChange={ev =>
                                updateSection(
                                  sec.id,
                                  s => {
                                    if (!s.table) return s
                                    const nextH = [...s.table.headers]
                                    nextH[cIdx] = ev.target.value
                                    return { ...s, table: { ...s.table, headers: nextH } }
                                  },
                                  inSidebar,
                                )
                              }
                              className="w-full min-w-[54px] px-1 py-1 bg-transparent font-semibold text-center text-[var(--ink-primary)] outline-none focus:bg-[var(--surface-card)] rounded"
                            />
                            {tbl.headers.length > 1 && (
                              <button
                                type="button"
                                aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Delete column ${cIdx + 1}` : `删除第 ${cIdx + 1} 列`}
                                onClick={() =>
                                  updateSection(
                                    sec.id,
                                    s => {
                                      if (!s.table || s.table.headers.length <= 1) return s
                                      return {
                                        ...s,
                                        table: {
                                          headers: s.table.headers.filter((_, idx) => idx !== cIdx),
                                          rows: s.table.rows.map(r => r.filter((_, idx) => idx !== cIdx)),
                                        },
                                      }
                                    },
                                    inSidebar,
                                  )
                                }
                                className="h-5 w-4 rounded flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] cursor-pointer shrink-0"
                              >
                                <Icon name="x" size={10} />
                              </button>
                            )}
                          </div>
                        </th>
                      ))}
                      <th className="w-7 p-1 border-b border-[var(--border-default)]" aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Row actions' : '行操作'} />
                    </tr>
                  </thead>
                  <tbody>
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b last:border-b-0 border-[var(--border-default)]">
                        {tbl.headers.map((_, cIdx) => (
                          <td key={cIdx} className="p-1 border-r border-[var(--border-default)]">
                            <input
                              type="text"
                              aria-label={isZh ? `第 ${rIdx + 1} 行第 ${cIdx + 1} 列` : `Row ${rIdx + 1}, Column ${cIdx + 1}`}
                              value={row[cIdx] ?? ''}
                              onChange={ev =>
                                updateSection(
                                  sec.id,
                                  s => {
                                    if (!s.table) return s
                                    const nextRows = s.table.rows.map((r, ri) => {
                                      if (ri !== rIdx) return r
                                      const cp = [...r]
                                      cp[cIdx] = ev.target.value
                                      return cp
                                    })
                                    return { ...s, table: { ...s.table, rows: nextRows } }
                                  },
                                  inSidebar,
                                )
                              }
                              className="w-full min-w-[54px] px-1 py-1 bg-transparent text-center text-[var(--ink-primary)] outline-none focus:bg-[var(--surface-subtle)] rounded"
                            />
                          </td>
                        ))}
                        <td className="p-1 text-center">
                          <button
                            type="button"
                            disabled={tbl.rows.length <= 1}
                            aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? `Delete row ${rIdx + 1}` : `删除第 ${rIdx + 1} 行`}
                            onClick={() =>
                              updateSection(
                                sec.id,
                                s => {
                                  if (!s.table || s.table.rows.length <= 1) return s
                                  return {
                                    ...s,
                                    table: {
                                      ...s.table,
                                      rows: s.table.rows.filter((_, idx) => idx !== rIdx),
                                    },
                                  }
                                },
                                inSidebar,
                              )
                            }
                            className="h-5 w-5 rounded inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Icon name="x" size={11} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  variant="ghost"
                  size="sm"
                  icon="plus"
                  onClick={() =>
                    updateSection(
                      sec.id,
                      s =>
                        s.table
                          ? {
                              ...s,
                              table: { ...s.table, rows: [...s.table.rows, s.table.headers.map(() => '')] },
                            }
                          : s,
                      inSidebar,
                    )
                  }
                >
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Add Row' : '添加一行'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon="plus"
                  onClick={() =>
                    updateSection(
                      sec.id,
                      s =>
                        s.table
                          ? {
                              ...s,
                              table: {
                                headers: [...s.table.headers, (locale !== 'zh' && locale !== 'zh-TW') ? 'Column' : '新列'],
                                rows: s.table.rows.map(r => [...r, '']),
                              },
                            }
                          : s,
                      inSidebar,
                    )
                  }
                >
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Add Column' : '添加一列'}
                </Button>
              </div>
            </div>
            )
          })()}

          {sec.kind === 'raw' && (
            <div className="p-2.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
              <span>{(locale !== 'zh' && locale !== 'zh-TW') ? 'Custom layout block preserved intact.' : '自定义高级排版块（已原样保真）'}</span>
              {onSwitchToCanvas && (
                <Button variant="secondary" size="sm" onClick={onSwitchToCanvas}>
                  {t('editor.mode.canvas')}
                </Button>
              )}
            </div>
          )}

          {/* Section-level AI preview for list / text */}
          {activePreview && (
            <div className="p-2.5 rounded-[var(--radius-md)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--accent-fg)]">{t('form.aiPreviewTitle')}</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      updateSection(
                        sec.id,
                        s => {
                          if (s.kind === 'list') {
                            const nextItems = (activePreview.bullets.length ? activePreview.bullets : [activePreview.summary])
                              .filter(Boolean)
                              .map(line => {
                                const m =
                                  line.match(/^\*\*([^*]{1,28}?)\*\*\s*[:：]\s*(.*)$/) ??
                                  line.match(/^\*\*([^*]{1,28}?)[:：]\*\*\s*(.*)$/)
                                return m
                                  ? { id: formUid('kv'), label: m[1].trim(), text: m[2].trim() }
                                  : { id: formUid('kv'), label: '', text: line }
                              })
                            return { ...s, items: nextItems }
                          }
                          return {
                            ...s,
                            paragraphs: [activePreview.summary || activePreview.bullets.join(' ')],
                          }
                        },
                        inSidebar,
                      )
                      setPolishPreview(null)
                      toast(t('form.aiApplied'), 'success')
                    }}
                  >
                    {t('form.aiAccept')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setPolishPreview(null)}>
                    {t('form.aiDiscard')}
                  </Button>
                </div>
              </div>
              <div className="text-[11.5px] text-[var(--ink-primary)] whitespace-pre-wrap leading-relaxed">
                {activePreview.bullets.length
                  ? activePreview.bullets.map(b => `• ${b.replace(/\*\*/g, '')}`).join('\n')
                  : activePreview.summary}
              </div>
            </div>
          )}
        </div>
      </section>
    )
  }

  return (
    <div className="h-full flex flex-col bg-[var(--surface-canvas)] overflow-hidden">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f && onUploadPhoto) onUploadPhoto(f)
          e.target.value = ''
        }}
      />
      <input
        ref={inlineImgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f && onInsertImage) onInsertImage(f)
          e.target.value = ''
        }}
      />
      <input
        ref={inlineReplaceInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          const target = pendingReplaceRef.current
          pendingReplaceRef.current = null
          if (f && target && onReplaceInlineImage) onReplaceInlineImage(target, f)
          e.target.value = ''
        }}
      />

      {/* Sticky top quick section-jump bar (includes sidebar sections + pinned + Add Module outside scroll strip) */}
      <div className="shrink-0 px-3 py-2 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center gap-1.5">
        <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => scrollToSection('__header__', { header: true })}
            className="shrink-0 h-6 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
          >
            {t('form.basicInfo')}
          </button>
          {inlineImages.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection('__images__')}
              className="shrink-0 h-6 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors"
            >
              {!isZh ? `Images (${inlineImages.length})` : `插图 (${inlineImages.length})`}
            </button>
          )}
          {(doc.header.sidebarSections ?? []).map(sec => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="shrink-0 h-6 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors max-w-[120px] truncate inline-flex items-center gap-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-ring)]/70 shrink-0" aria-hidden="true" />
              <span className="truncate">{sec.title}</span>
            </button>
          ))}
          {doc.sections.map((sec, idx) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id, { moduleIdx: idx, title: sec.title })}
              className="shrink-0 h-6 px-2 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] text-[11px] font-medium text-[var(--ink-secondary)] cursor-pointer transition-colors max-w-[120px] truncate"
            >
              {sec.title}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddModule(true)
            requestAnimationFrame(() => scrollToSection('__add_module__'))
          }}
          className="shrink-0 h-6 px-2 rounded-[var(--radius-md)] border border-dashed border-[var(--brand-ring)] text-[var(--accent-fg)] text-[11px] font-medium cursor-pointer hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap"
        >
          + {t('form.addModuleShort')}
        </button>
      </div>

      {/* Scrollable form cards */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3.5">
        {/* 1. Basic Info / Header Card */}
        <section
          data-form-sec="__header__"
          className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden scroll-mt-14"
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCollapsedHeader(v => !v)}
              className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--ink-primary)] cursor-pointer"
            >
              <Icon name={collapsedHeader ? 'chevron-right' : 'chevron-down'} size={14} className="text-[var(--ink-muted)]" />
              <span>{t('form.basicInfo')}</span>
            </button>
            {onUploadPhoto && (
              <div className="flex items-center gap-1.5">
                <Button variant="secondary" size="sm" icon="upload" onClick={() => avatarInputRef.current?.click()}>
                  {photo || hasDefaultAvatar ? t('inspector.replacePhoto') : t('inspector.uploadPhoto')}
                </Button>
                {photo && onClearPhoto && (
                  <Button variant="ghost" size="sm" onClick={onClearPhoto}>
                    {t('inspector.remove')}
                  </Button>
                )}
              </div>
            )}
          </div>

          {!collapsedHeader && (
            <div className="p-3 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-5 space-y-1">
                  <label className="text-[10.5px] font-medium text-[var(--ink-muted)]" htmlFor="cv-form-name">
                    {t('form.nameLabel')}
                  </label>
                  <input
                    id="cv-form-name"
                    type="text"
                    value={doc.header.name}
                    placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Your Name' : '请输入姓名'}
                    onChange={ev => updateHeader({ name: ev.target.value })}
                    className="w-full h-9 px-3 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-card)] hover:border-[var(--border-strong)] focus:border-[var(--brand-ring)] text-[13px] font-semibold text-[var(--ink-primary)] outline-none transition-colors"
                  />
                </div>
                <div className="sm:col-span-7 space-y-1">
                  <label className="text-[10.5px] font-medium text-[var(--ink-muted)]" htmlFor="cv-form-headline">
                    {t('form.headlineLabel')}
                  </label>
                  <input
                    id="cv-form-headline"
                    type="text"
                    value={doc.header.headline}
                    placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Target Role / Headline (optional)' : '求职意向 / 一句话头衔（选填）'}
                    onChange={ev => updateHeader({ headline: ev.target.value })}
                    className="w-full h-9 px-3 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-card)] hover:border-[var(--border-strong)] focus:border-[var(--brand-ring)] text-[13px] text-[var(--ink-primary)] outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Structured contact items (zero icon:* or [text](url) exposure!) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-medium text-[var(--ink-muted)]">{t('form.contactsLabel')}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateContacts(prev => [...prev, { id: formUid('ct'), icon: 'phone', text: '' }])
                    }
                    className="text-[11px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                  >
                    + {t('form.addContact')}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {doc.header.contacts.map((ct: ContactItem, cIdx: number) => {
                    const hasCustomIcon =
                      Boolean(ct.icon) && !CONTACT_ICON_OPTIONS.some(opt => opt.value === ct.icon)
                    return (
                    <div key={ct.id} className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                      <Select
                        ariaLabel={(locale !== 'zh' && locale !== 'zh-TW') ? 'Contact icon' : '图标'}
                        controlSize="sm"
                        wrapperClassName="w-24 shrink-0"
                        value={ct.icon ?? ''}
                        onValueChange={val =>
                          updateContacts(prev =>
                            prev.map((x, i) => (i === cIdx ? { ...x, icon: val || undefined } : x)),
                          )
                        }
                        options={[
                          ...CONTACT_ICON_OPTIONS.map(opt => ({
                            value: opt.value,
                            label: (locale !== 'zh' && locale !== 'zh-TW') ? opt.labelEn : opt.labelZh,
                          })),
                          ...(hasCustomIcon && ct.icon ? [{ value: ct.icon, label: ct.icon }] : []),
                        ]}
                      />
                      <input
                        type="text"
                        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Contact text' : '联系信息内容'}
                        placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Phone, email, city...' : '电话、邮箱、城市或主页名…'}
                        value={ct.text}
                        onChange={ev =>
                          updateContacts(prev =>
                            prev.map((x, i) => (i === cIdx ? { ...x, text: ev.target.value } : x)),
                          )
                        }
                        className="flex-1 min-w-[120px] h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs text-[var(--ink-primary)] outline-none"
                      />
                      <input
                        type="url"
                        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Link URL (optional)' : '跳转链接（选填）'}
                        placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Link (opt)' : '链接（选填）'}
                        value={ct.href ?? ''}
                        onChange={ev =>
                          updateContacts(prev =>
                            prev.map((x, i) => (i === cIdx ? { ...x, href: ev.target.value.trim() || undefined } : x)),
                          )
                        }
                        className="w-28 sm:w-32 h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[11px] text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)] outline-none"
                      />
                      <button
                        type="button"
                        aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Delete contact' : '删除此条信息'}
                        onClick={() => updateContacts(prev => prev.filter((_, i) => i !== cIdx))}
                        className="h-7 w-6 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
                      >
                        <Icon name="x" size={12} />
                      </button>
                    </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 1a. Inline Images & Watermarks Card (real-pixel dimensions + layer/align/size controls in Form mode) */}
        {(inlineImages.length > 0 || onInsertImage) && (
          <section
            data-form-sec="__images__"
            className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden scroll-mt-14"
          >
            <div className="px-3.5 py-2.5 border-b border-[var(--border-default)] bg-[var(--surface-card)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setCollapsedImages(v => !v)}
                className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--ink-primary)] cursor-pointer"
              >
                <Icon
                  name={collapsedImages ? 'chevron-right' : 'chevron-down'}
                  size={14}
                  className="text-[var(--ink-muted)]"
                />
                <span>{ec.form.inlineImagesTitle}</span>
                {inlineImages.length > 0 && (
                  <Badge tone="neutral">{inlineImages.length}</Badge>
                )}
              </button>
              {onInsertImage && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon="image"
                  onClick={() => inlineImgInputRef.current?.click()}
                >
                  {ec.form.insertImage}
                </Button>
              )}
            </div>

            {!collapsedImages && (
              <div className="p-3 space-y-2.5">
                {inlineImages.length === 0 ? (
                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--ink-muted)]">
                    <span>{ec.form.inlineImagesHint}</span>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {inlineImages.map(item => {
                      const cfg = opts?.images?.[item.key] ?? {}
                      const placement: ImagePlacement = cfg.placement ?? 'inline'
                      const align: ImageAlign = cfg.align ?? 'center'
                      const width = Math.min(720, Math.max(40, Math.round(cfg.width ?? DEFAULT_INLINE_IMAGE_WIDTH)))
                      const ratio = imgRatios[item.src] ?? 0.75
                      const estHeight = Math.max(16, Math.round(width * ratio))
                      const opacity = cfg.opacity ?? (placement === 'watermark' ? DEFAULT_WATERMARK_OPACITY : 1)
                      const isEditingWm = editingWatermarkKey === item.key

                      const switchPlacement = (nextP: ImagePlacement) => {
                        if (!onUpdateImageConfig) return
                        const patch: Partial<InlineImageConfig> = { placement: nextP, width }
                        if (nextP === 'watermark') {
                          patch.left = cfg.left ?? 220
                          patch.top = cfg.top ?? 320
                          patch.opacity = opacity > 0.4 ? DEFAULT_WATERMARK_OPACITY : opacity
                        } else if (nextP === 'floating') {
                          patch.left = cfg.left ?? 520
                          patch.top = cfg.top ?? 120
                          if (placement === 'watermark') patch.opacity = 1
                        } else if (placement === 'watermark') {
                          patch.opacity = 1
                        }
                        onUpdateImageConfig(item.key, patch)
                      }

                      return (
                        <div
                          key={item.key}
                          className={`p-2.5 rounded-[var(--radius-lg)] border space-y-2 ${
                            isEditingWm
                              ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/30'
                              : 'border-[var(--border-default)] bg-[var(--surface-subtle)]/40'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="w-14 h-14 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                              <img
                                src={item.src}
                                alt={item.alt || '插图'}
                                className="w-full h-full object-contain"
                                onLoad={ev => {
                                  const el = ev.currentTarget
                                  if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                                    const nextR = el.naturalHeight / el.naturalWidth
                                    setImgRatios(prev =>
                                      prev[item.src] === nextR ? prev : { ...prev, [item.src]: nextR },
                                    )
                                  }
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                                    {item.alt || `插图 #${item.occurrence + 1}`}
                                  </div>
                                  <div className="font-studio-mono text-[10.5px] text-[var(--ink-muted)]">
                                    {width} × {estHeight} px
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 flex-wrap shrink-0 max-w-full">
                                  {onReplaceInlineImage && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      icon="upload"
                                      onClick={() => {
                                        pendingReplaceRef.current = {
                                          alt: item.alt,
                                          src: item.src,
                                          occurrence: item.occurrence,
                                        }
                                        inlineReplaceInputRef.current?.click()
                                      }}
                                    >
                                      {(locale !== 'zh' && locale !== 'zh-TW') ? 'Replace' : '替换'}
                                    </Button>
                                  )}
                                  {onRemoveInlineImage && (
                                    <IconButton
                                      icon="trash"
                                      label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Delete image' : '删除图片'}
                                      size="sm"
                                      onClick={() =>
                                        onRemoveInlineImage({
                                          alt: item.alt,
                                          src: item.src,
                                          occurrence: item.occurrence,
                                        })
                                      }
                                    />
                                  )}
                                </div>
                              </div>

                              {onUpdateImageConfig && (
                                <div className="space-y-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-default)]">
                                      {(
                                        [
                                          { v: 'inline', label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Inline' : '正文流' },
                                          { v: 'floating', label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Float' : '自由浮动' },
                                          { v: 'watermark', label: (locale !== 'zh' && locale !== 'zh-TW') ? 'Watermark' : '底层水印' },
                                        ] as const
                                      ).map(opt => (
                                        <button
                                          key={opt.v}
                                          type="button"
                                          aria-pressed={placement === opt.v}
                                          onClick={() => switchPlacement(opt.v)}
                                          className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors ${
                                            placement === opt.v
                                              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                                              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                                          }`}
                                        >
                                          {opt.label}
                                        </button>
                                      ))}
                                    </div>

                                    {placement === 'inline' && (
                                      <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-default)]">
                                        {(['left', 'center', 'right'] as const).map(al => (
                                          <button
                                            key={al}
                                            type="button"
                                            aria-label={al === 'left' ? '左对齐' : al === 'center' ? '居中对齐' : '右对齐'}
                                            aria-pressed={align === al}
                                            onClick={() => onUpdateImageConfig(item.key, { align: al })}
                                            className={`h-6 w-6 rounded-[var(--radius-sm)] flex items-center justify-center cursor-pointer ${
                                              align === al
                                                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                                                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                                            }`}
                                          >
                                            <Icon
                                              name={
                                                al === 'left'
                                                  ? 'align-left'
                                                  : al === 'center'
                                                    ? 'align-center'
                                                    : 'align-right'
                                              }
                                              size={11.5}
                                            />
                                          </button>
                                        ))}
                                      </div>
                                    )}

                                    {placement === 'watermark' && onToggleWatermarkEdit && (
                                      <Button
                                        variant={isEditingWm ? 'primary' : 'secondary'}
                                        size="sm"
                                        icon={isEditingWm ? 'check' : 'move'}
                                        onClick={() => onToggleWatermarkEdit(item.key)}
                                      >
                                        {isEditingWm ? '完成定位' : '画布拖动'}
                                      </Button>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between text-[10.5px]">
                                        <span className="text-[var(--ink-muted)]">显示宽度</span>
                                        <span className="font-studio-mono text-[var(--ink-secondary)]">{width}px</span>
                                      </div>
                                      <Slider
                                        label="图片宽度"
                                        min={40}
                                        max={720}
                                        step={4}
                                        value={width}
                                        onChange={v => onUpdateImageConfig(item.key, { width: v })}
                                      />
                                    </div>
                                    {(placement === 'floating' || placement === 'watermark') && (
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[10.5px]">
                                          <span className="text-[var(--ink-muted)]">不透明度</span>
                                          <span className="font-studio-mono text-[var(--ink-secondary)]">
                                            {Math.round(opacity * 100)}%
                                          </span>
                                        </div>
                                        <Slider
                                          label="图片不透明度"
                                          min={5}
                                          max={100}
                                          step={1}
                                          value={Math.round(opacity * 100)}
                                          onChange={pct =>
                                            onUpdateImageConfig(item.key, {
                                              opacity: Number((pct / 100).toFixed(2)),
                                            })
                                          }
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                    <p className="text-[10.5px] text-[var(--ink-muted)]">
                      图片以公开短链存储，请勿上传证件原件；底层水印默认不拦截文字点击，点击「画布拖动」即可自由定位。
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 1b. Sidebar sections for split-page templates (e.g. 9business) */}
        {doc.header.sidebarSections?.map((s, idx) =>
          renderSectionCard(s, idx, doc.header.sidebarSections?.length ?? 0, true),
        )}

        {/* 2. Main Resume Sections */}
        {doc.sections.map((sec, idx) => renderSectionCard(sec, idx, doc.sections.length, false))}

        {/* 3. All-Industry 13-Module Picker */}
        <section
          data-form-sec="__add_module__"
          className="rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[var(--ink-primary)]">{t('form.addModuleTitle')}</div>
              <div className="text-[11px] text-[var(--ink-muted)]">{t('form.addModuleHint')}</div>
            </div>
            <Button
              variant={showAddModule ? 'ghost' : 'primary'}
              size="sm"
              icon={showAddModule ? 'x' : 'plus'}
              onClick={() => setShowAddModule(v => !v)}
            >
              {showAddModule ? ((locale !== 'zh' && locale !== 'zh-TW') ? 'Close' : '收起') : t('form.addModuleBtn')}
            </Button>
          </div>

          {showAddModule && (
            <div className="space-y-3 pt-1">
              {(['experience', 'supplemental'] as const).map(group => (
                <div key={group} className="space-y-1.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    {group === 'experience'
                      ? !isZh
                        ? 'Multi-Entry Experience'
                        : '多段经历模块（支持自由增删多段 & 1/2/3 列排版）'
                      : !isZh
                        ? 'Skills, Certs & Supplemental'
                        : '技能 / 证书 / 补充模块'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {SECTION_PRESETS.filter(p => p.group === group && p.id !== 'custom').map(preset => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => addSectionFromPreset(preset.id)}
                        className="p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 hover:border-[var(--brand-ring)] hover:bg-[var(--accent-soft)]/50 text-left cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-semibold text-[var(--ink-primary)]">
                          + {(locale !== 'zh' && locale !== 'zh-TW') ? preset.labelEn : preset.labelZh}
                        </div>
                        <div className="text-[10px] text-[var(--ink-muted)] truncate mt-0.5">
                          {(locale !== 'zh' && locale !== 'zh-TW') ? preset.descEn : preset.descZh}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Quick BibTeX academic publications import inside Add Module */}
              <div className="pt-2 border-t border-[var(--border-default)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5">
                    <Icon name="book-open" size={12} className="text-[var(--accent-fg)]" />
                    <span>{isZh ? '学术 BibTeX 一键建模块（科研/申博）' : 'Import Publications from BibTeX'}</span>
                  </span>
                  <Button
                    variant={bibtexTargetSecId === '__new_pub__' ? 'accent' : 'secondary'}
                    size="sm"
                    icon="book-open"
                    onClick={() => {
                      setBibtexTargetSecId(cur => (cur === '__new_pub__' ? null : '__new_pub__'))
                      setBibtexRaw('')
                      setBibtexAuthor(doc.header.name || '')
                    }}
                  >
                    {bibtexTargetSecId === '__new_pub__' ? (isZh ? '收起' : 'Hide') : 'BibTeX'}
                  </Button>
                </div>
                {bibtexTargetSecId === '__new_pub__' && (
                  <div className="p-2.5 rounded-[var(--radius-lg)] border border-[var(--brand-ring)] bg-[var(--accent-soft)]/20 space-y-2">
                    <textarea
                      rows={4}
                      aria-label={isZh ? '粘贴 BibTeX 创建学术论文模块' : 'Paste BibTeX to create publications section'}
                      placeholder="@inproceedings{author2025, author={...}, title={...}, booktitle={CVPR}, year={2025}}"
                      value={bibtexRaw}
                      onChange={e => setBibtexRaw(e.target.value)}
                      className="w-full p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] font-studio-mono text-[11px] text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
                    />
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="text"
                        placeholder={isZh ? '自动加粗作者名（选填）' : 'Highlight author name (optional)'}
                        value={bibtexAuthor}
                        onChange={e => setBibtexAuthor(e.target.value)}
                        className="h-7 flex-1 min-w-[140px] px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[11.5px] text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        icon="plus"
                        disabled={parsedBibtex.length === 0}
                        onClick={() => importBibtexIntoSection('__new_pub__', false)}
                      >
                        {isZh
                          ? `生成论文模块 (${parsedBibtex.length} 篇)`
                          : `Create Section (${parsedBibtex.length})`}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom section title */}
              <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-default)]">
                <input
                  type="text"
                  aria-label={(locale !== 'zh' && locale !== 'zh-TW') ? 'Custom section title' : '自定义模块名称'}
                  placeholder={(locale !== 'zh' && locale !== 'zh-TW') ? 'Custom section title (e.g. Open Source, Teaching)...' : '输入自定义模块名称（如：专利清单、开源贡献、教学经历）…'}
                  value={customSecTitle}
                  onChange={ev => setCustomSecTitle(ev.target.value)}
                  onKeyDown={ev => {
                    if (ev.key === 'Enter' && customSecTitle.trim()) {
                      ev.preventDefault()
                      addSectionFromPreset('custom')
                    }
                  }}
                  className="flex-1 h-8 px-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs text-[var(--ink-primary)] outline-none"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  icon="plus"
                  onClick={() => addSectionFromPreset('custom')}
                >
                  {(locale !== 'zh' && locale !== 'zh-TW') ? 'Add Custom' : '添加自定义'}
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
