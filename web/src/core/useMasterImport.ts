// 共享母库文件导入 Hook：.md/.txt 免登录本地解析，PDF/DOCX 登录后走云端 AI 结构化建库
import { useState } from 'react'
import { api } from './api/client'
import { useAuth } from './auth'
import { parseMarkdownToMasterItems } from './mdImport'
import { useRepo } from './useRepo'
import { useFeedback } from '../components/Feedback'

export function useMasterImport(opts: {
  onImported: (masterId: string) => void
  onRequireLogin?: (reason: string) => void
}) {
  const { isAuthed } = useAuth()
  const repo = useRepo()
  const { toast } = useFeedback()
  const [importing, setImporting] = useState(false)

  const importFile = async (f: File): Promise<boolean> => {
    const lower = f.name.toLowerCase()
    setImporting(true)
    try {
      if (lower.endsWith('.md') || lower.endsWith('.txt')) {
        const parsed = parseMarkdownToMasterItems(await f.text())
        if (!parsed.length) {
          toast('未从文件中识别到正文内容', 'error')
          return false
        }
        const m = await repo.createMaster(f.name.replace(/\.[^.]+$/, '') || 'Markdown 导入母库')
        for (const p of parsed) {
          const it = await repo.createItem(m.id, { section: p.section, title: p.title })
          await repo.createVariant(it.id, { label: '导入默认', contentMd: p.contentMd })
        }
        opts.onImported(m.id)
        toast(`已免登录导入 ${parsed.length} 条经历到「${m.name}」`, 'success')
        return true
      }

      if (!isAuthed) {
        opts.onRequireLogin?.(
          '导入 PDF/DOCX 简历并由 AI 结构化建库需先登录 Zalize 账号；.md / .txt 文件可直接免登录导入。',
        )
        return false
      }

      const buf = new Uint8Array(await f.arrayBuffer())
      let bin = ''
      for (let i = 0; i < buf.length; i += 0x8000) {
        bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
      }
      const m = await api.importMaster({ filename: f.name, data: btoa(bin) })
      opts.onImported(m.id)
      toast(`已导入并创建母库「${m.name}」`, 'success')
      return true
    } catch (ex: unknown) {
      const msg = ex instanceof Error ? ex.message : String(ex)
      toast(`导入失败：${msg.slice(0, 100)}`, 'error')
      return false
    } finally {
      setImporting(false)
    }
  }

  return { importing, importFile }
}
