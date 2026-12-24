// 免登录 5 秒旧简历一键导入按钮（.md/.txt 100% 本地零延迟转换；.pdf/.docx 走公开 IP 限流边缘解析 -> 立即建稿进入工作台）
import { useRef, useState } from 'react'
import { structureRawResumeText } from '../../../shared/resumeParse'
import { api } from '../core/api/client'
import { useI18n } from '../core/i18n'
import { dedupeResumeTitle } from '../core/localStore'
import { useRepo } from '../core/useRepo'
import { Button } from '../design-system'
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
  const [busy, setBusy] = useState(false)

  const handleFile = async (file: File) => {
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

      const existing = await repo.resumes().catch(() => [] as Array<{ title: string }>)
      const finalTitle = dedupeResumeTitle(
        draft.title,
        existing.map(x => x.title),
      )
      const created = await repo.createResume({
        templateId: draft.suggestedTemplateId,
        title: finalTitle,
        contentMd: draft.md,
      })
      await repo
        .saveExtras(created.id, {
          paper_opts: JSON.stringify({ paperSize: draft.suggestedPaperSize }),
        })
        .catch(() => {})
      try {
        sessionStorage.setItem('cvkit_just_imported', created.id)
      } catch {
        // ignore
      }
      toast(t('import.success', { title: finalTitle }), 'success')
      onImported(created.id)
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
        onClick={() => inputRef.current?.click()}
      >
        {busy ? t('import.parsing') : `${t('import.button')} (${t('import.buttonHint')})`}
      </Button>
    </>
  )
}
