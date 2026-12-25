// 免登录 5 秒旧简历一键导入按钮（支持弹窗拖拽/选择 PDF/DOCX/MD/TXT + 直接粘贴纯文本智能建稿 + 额度满自动降级本地草稿）
import { useRef, useState } from 'react'
import { structureRawResumeText } from '../../../shared/resumeParse'
import { api } from '../core/api/client'
import { useI18n } from '../core/i18n'
import { dedupeResumeTitle, localStore } from '../core/localStore'
import { useRepo } from '../core/useRepo'
import { Button, Dialog, Icon, Tabs, Textarea } from '../design-system'
import { createDraftWithQuotaFallback } from '../features/resume/editorSelection'
import { useFeedback } from './Feedback'

const MAX_IMPORT_BYTES = 6 * 1024 * 1024

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.onload = () => {
      const res = String(reader.result || '')
      const comma = res.indexOf(',')
      resolve(comma >= 0 ? res.slice(comma + 1) : res)
    }
    reader.readAsDataURL(file)
  })
}

export default function QuickImportButton({
  onImported,
  variant = 'secondary',
  size = 'md',
  className = '',
}: {
  onImported: (resumeId: string) => void
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const repo = useRepo()
  const { toast } = useFeedback()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'file' | 'paste'>('file')
  const [pasteText, setPasteText] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [busy, setBusy] = useState(false)

  const createDraftFromParsed = async (draft: {
    title: string
    md: string
    suggestedTemplateId: string
    suggestedPaperSize: 'a4' | 'letter'
  }) => {
    const existing = await repo.resumes().catch(() => [] as Array<{ title: string }>)
    const finalTitle = dedupeResumeTitle(
      draft.title,
      existing.map(x => x.title),
    )
    const { resume: created, fellBackToLocal } = await createDraftWithQuotaFallback({
      createCloudOrPrimary: () =>
        repo.createResume({
          templateId: draft.suggestedTemplateId,
          title: finalTitle,
          contentMd: draft.md,
        }),
      createLocalFallback: () =>
        localStore.createResume({
          templateId: draft.suggestedTemplateId,
          title: finalTitle,
          contentMd: draft.md,
        }),
    })
    if (fellBackToLocal) {
      localStore.saveExtras(created.id, {
        paper_opts: JSON.stringify({ paperSize: draft.suggestedPaperSize }),
      })
    } else {
      await repo
        .saveExtras(created.id, {
          paper_opts: JSON.stringify({ paperSize: draft.suggestedPaperSize }),
        })
        .catch(() => {})
    }
    try {
      sessionStorage.setItem('cvkit_just_imported', created.id)
    } catch {
      // ignore
    }
    setOpen(false)
    setPasteText('')
    toast(
      fellBackToLocal
        ? `云端暂时不可达，已暂存本地草稿「${finalTitle}」，恢复连接后自动同步上云`
        : t('import.success', { title: finalTitle }),
      'success',
    )
    onImported(created.id)
  }

  const handleFile = async (file: File) => {
    if (busy) return
    const ext = file.name.toLowerCase().split('.').pop() || ''
    if (!['pdf', 'docx', 'md', 'markdown', 'txt'].includes(ext)) {
      toast(t('import.failed', { reason: 'PDF / DOCX / MD / TXT only' }), 'error')
      return
    }
    if (file.size > MAX_IMPORT_BYTES) {
      toast(t('import.failed', { reason: 'Max 6MB' }), 'error')
      return
    }
    setBusy(true)
    try {
      const draft =
        ext === 'md' || ext === 'markdown' || ext === 'txt'
          ? structureRawResumeText(await file.text(), file.name)
          : await api.importDraft({ filename: file.name, data: await fileToBase64(file) })
      await createDraftFromParsed(draft)
    } catch (e: unknown) {
      const reason = e instanceof Error ? e.message : String(e)
      toast(t('import.failed', { reason: reason.slice(0, 120) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const handlePasteSubmit = async () => {
    const raw = pasteText.trim()
    if (!raw || busy) return
    setBusy(true)
    try {
      const draft = structureRawResumeText(raw, '粘贴简历.txt')
      await createDraftFromParsed(draft)
    } catch (e: unknown) {
      const reason = e instanceof Error ? e.message : String(e)
      toast(t('import.failed', { reason: reason.slice(0, 120) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.md,.markdown,.txt"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) void handleFile(f)
          e.target.value = ''
        }}
      />
      <Button
        variant={variant}
        size={size}
        icon="upload"
        loading={busy}
        className={className}
        onClick={() => setOpen(true)}
      >
        {busy ? t('import.parsing') : `${t('import.button')} (${t('import.buttonHint')})`}
      </Button>

      <Dialog
        open={open}
        onClose={() => {
          if (!busy) setOpen(false)
        }}
        title="导入外部简历并自动映射"
        description="支持导入 PDF / DOCX / 第三方 Markdown（如 CodeCV、Notion、Typora）/ 纯文本，导入时自动识别结构并映射转换为唯一标准 CVMD 1.0"
        size="md"
      >
        <div className="space-y-4">
          <Tabs
            fullWidth
            value={tab}
            onChange={setTab}
            ariaLabel="导入方式"
            options={[
              { value: 'file', label: '拖拽 / 选择文件', icon: 'upload' },
              { value: 'paste', label: '直接粘贴文本', icon: 'file-text' },
            ]}
          />

          {tab === 'file' ? (
            <div
              onDragOver={e => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={e => {
                e.preventDefault()
                setDragActive(false)
                const f = e.dataTransfer.files?.[0]
                if (f) void handleFile(f)
              }}
              className={`rounded-[var(--radius-lg)] border border-dashed p-8 text-center space-y-3 transition-colors ${
                dragActive
                  ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)]/50'
                  : 'border-[var(--border-strong)] bg-[var(--surface-subtle)]/60'
              }`}
            >
              <div className="w-10 h-10 mx-auto rounded-[var(--radius-lg)] bg-[var(--surface-card)] border border-[var(--border-default)] flex items-center justify-center text-[var(--accent-fg)]">
                <Icon name="upload" size={20} />
              </div>
              <div className="space-y-1">
                <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  把外部简历或第三方 Markdown 文件拖到这里，或点击选择
                </div>
                <p className="text-[12px] text-[var(--ink-secondary)]">
                  支持 .pdf / .docx / .md / .txt（最大 6MB），导入时自动映射为标准 CVMD 1.0，随后可一键唤起 AI Agent 深度精修
                </p>
              </div>
              <Button variant="primary" size="md" loading={busy} onClick={() => inputRef.current?.click()}>
                {busy ? t('import.parsing') : '选择简历文件'}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Textarea
                aria-label="粘贴旧简历纯文本"
                rows={8}
                placeholder="从 Boss 直聘、Word、飞书文档或拉勾直接全选复制粘贴到这里，系统将自动识别联系方式、教育、经历与技能模块…"
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
              />
              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => setOpen(false)}>
                  取消
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  icon="sparkles"
                  loading={busy}
                  disabled={!pasteText.trim()}
                  onClick={() => void handlePasteSubmit()}
                >
                  智能解析并建稿
                </Button>
              </div>
            </div>
          )}
        </div>
      </Dialog>
    </>
  )
}
