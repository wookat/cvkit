// 免登录 5 秒旧简历一键导入按钮（支持弹窗拖拽/选择 PDF/DOCX/MD/TXT + 直接粘贴纯文本智能建稿 + 额度满自动降级本地草稿）
import { useRef, useState } from 'react'
import { structureRawResumeText } from '../../../shared/resumeParse'
import { api } from '../core/api/client'
import { useI18n } from '../core/i18n'
import { dedupeResumeTitle, localStore } from '../core/localStore'
import { useRepo } from '../core/useRepo'
import { Alert, Button, Dialog, Icon, Tabs, Textarea } from '../design-system'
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
  const { locale, t } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'file' | 'paste'>('file')
  const [pasteText, setPasteText] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [importErr, setImportErr] = useState('')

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
    setImportErr('')
    const ext = file.name.toLowerCase().split('.').pop() || ''
    if (ext === 'doc') {
      const msg = isEn
        ? 'Legacy .doc format is not supported directly. Please save as .docx or PDF in Word/WPS, or switch to Paste Text.'
        : '暂不支持旧版 Word (.doc)，请在 Word / WPS 中另存为 .docx 或 PDF 后导入，或直接点右侧切换「粘贴文本」'
      setImportErr(msg)
      toast(msg, 'error')
      return
    }
    if (!['pdf', 'docx', 'md', 'markdown', 'txt'].includes(ext)) {
      const msg = isEn ? 'Only PDF / Word (.docx) / Markdown (.md) / TXT files are supported.' : '仅支持 PDF / Word (.docx) / Markdown (.md) / 纯文本 (.txt)'
      setImportErr(msg)
      toast(msg, 'error')
      return
    }
    if (file.size > MAX_IMPORT_BYTES) {
      const msg = isEn ? 'File exceeds the 6MB limit.' : '文件超过 6MB 上限，请压缩后再导入'
      setImportErr(msg)
      toast(msg, 'error')
      return
    }
    setBusy(true)
    try {
      const draft =
        ext === 'md' || ext === 'markdown' || ext === 'txt'
          ? structureRawResumeText(await file.text(), file.name)
          : await api.importDraft({ filename: file.name, data: await fileToBase64(file) })
      setImportErr('')
      await createDraftFromParsed(draft)
    } catch (e: unknown) {
      const raw = e instanceof Error ? e.message : String(e)
      const reason =
        ext === 'pdf' && /未提取|扫描|空|empty/i.test(raw)
          ? isEn
            ? 'No selectable text detected in this PDF (it may be a scanned image). Switch to Paste Text instead.'
            : '该 PDF 未识别到可复制文字（可能是图片扫描版），建议直接复制文字使用「粘贴文本」导入'
          : raw.slice(0, 140)
      setImportErr(reason)
      toast(t('import.failed', { reason }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const handlePasteSubmit = async () => {
    const raw = pasteText.trim()
    if (!raw || busy) return
    setImportErr('')
    setBusy(true)
    try {
      const draft = structureRawResumeText(raw, isEn ? 'Pasted Resume.txt' : '粘贴简历.txt')
      await createDraftFromParsed(draft)
    } catch (e: unknown) {
      const reason = e instanceof Error ? e.message : String(e)
      setImportErr(reason.slice(0, 140))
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
          if (!busy) {
            setOpen(false)
            setImportErr('')
          }
        }}
        title={isEn ? 'Import Existing Resume' : '导入已有简历'}
        description={
          isEn
            ? 'Import PDF, Word (.docx), Markdown, or plain text — automatically structured so you can switch across 200 templates immediately.'
            : '支持导入 PDF / Word (.docx) / Markdown / 纯文本，自动识别章节与联系方式，一键套用 200 套官方模板。'
        }
        size="md"
      >
        <div className="space-y-4">
          <Tabs
            fullWidth
            value={tab}
            onChange={next => {
              setTab(next)
              setImportErr('')
            }}
            ariaLabel={isEn ? 'Import method' : '导入方式'}
            options={[
              { value: 'file', label: isEn ? 'Upload / Drop File' : '拖拽 / 选择文件', icon: 'upload' },
              { value: 'paste', label: isEn ? 'Paste Text' : '直接粘贴文本', icon: 'file-text' },
            ]}
          />

          {importErr && (
            <Alert
              tone="danger"
              action={
                tab === 'file' ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTab('paste')
                      setImportErr('')
                    }}
                  >
                    {isEn ? 'Switch to Paste Text' : '切换到粘贴文本'}
                  </Button>
                ) : undefined
              }
            >
              {importErr}
            </Alert>
          )}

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
                  {isEn ? 'Drop your resume file here or click to choose' : '把旧简历文件拖到这里，或点击选择'}
                </div>
                <p className="text-[12px] text-[var(--ink-secondary)]">
                  {isEn
                    ? 'Supports .pdf / .docx / .md / .txt (up to 6MB). Legacy .doc files can be saved as .docx in Word/WPS.'
                    : '支持 PDF / Word (.docx) / .md / .txt（最大 6MB）；旧版 .doc 请先用 Word/WPS 另存为 .docx，或直接粘贴文本。'}
                </p>
              </div>
              <Button variant="primary" size="md" loading={busy} onClick={() => inputRef.current?.click()}>
                {busy ? t('import.parsing') : isEn ? 'Choose Resume File' : '选择简历文件'}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Textarea
                aria-label={isEn ? 'Paste resume plain text' : '粘贴旧简历纯文本'}
                rows={8}
                placeholder={
                  isEn
                    ? 'Copy and paste your existing resume from Word, Google Docs, LinkedIn, or Notion — sections and contact details will be structured automatically…'
                    : '从 Word、WPS、Boss 直聘、飞书文档或拉勾全选复制粘贴到这里，系统将自动识别联系方式、教育、经历与技能…'
                }
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
              />
              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => setOpen(false)}>
                  {isEn ? 'Cancel' : '取消'}
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  icon="sparkles"
                  loading={busy}
                  disabled={!pasteText.trim()}
                  onClick={() => void handlePasteSubmit()}
                >
                  {isEn ? 'Parse & Create Draft' : '智能解析并建稿'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Dialog>
    </>
  )
}
