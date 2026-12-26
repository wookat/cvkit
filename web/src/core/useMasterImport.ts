// 共享母库文件导入 Hook：.md/.txt 免登录本地解析（自动提取个人档案头），PDF/DOCX 登录后走云端 AI 结构化建库
import { useState } from 'react'
import { api } from './api/client'
import { useAuth } from './auth'
import { parseMarkdownToMasterDocument } from './mdImport'
import { useRepo } from './useRepo'
import { useFeedback } from '../components/Feedback'

const MAX_IMPORT_BYTES = 6 * 1024 * 1024
const ALLOWED_EXTS = new Set(['pdf', 'docx', 'md', 'markdown', 'txt'])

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
    const ext = lower.split('.').pop() || ''
    if (ext === 'doc') {
      toast('暂不支持旧版 Word (.doc)，请在 Word 或 WPS 中「另存为 .docx 或 PDF」后导入', 'error')
      return false
    }
    if (!ALLOWED_EXTS.has(ext)) {
      toast('仅支持导入 PDF、Word (.docx)、Markdown (.md) 或纯文本 (.txt) 文件', 'error')
      return false
    }
    if (f.size > MAX_IMPORT_BYTES) {
      toast('文件超过 6MB 上限，请压缩后再导入', 'error')
      return false
    }

    setImporting(true)
    try {
      if (ext === 'md' || ext === 'markdown' || ext === 'txt') {
        const doc = parseMarkdownToMasterDocument(await f.text())
        if (!doc.items.length && !doc.headerMd) {
          toast('未从文件中识别到正文内容', 'error')
          return false
        }
        const m = await repo.createMaster({
          name: f.name.replace(/\.[^.]+$/, '') || '导入大简历',
          ...(doc.headerMd ? { headerMd: doc.headerMd } : {}),
        })
        for (const p of doc.items) {
          const it = await repo.createItem(m.id, { section: p.section, title: p.title })
          await repo.createVariant(it.id, { label: '原始母本', kind: 'origin', contentMd: p.contentMd })
        }
        opts.onImported(m.id)
        toast(`已免登录导入 ${doc.items.length} 条经历到「${m.name}」`, 'success')
        return true
      }

      if (!isAuthed) {
        opts.onRequireLogin?.(
          '导入 PDF / Word (.docx) 并由 AI 结构化入库需先登录账号；.md / .txt 文件可直接免登录导入。',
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
      toast(`已导入并创建大简历「${m.name}」`, 'success')
      return true
    } catch (ex: unknown) {
      const msg = ex instanceof Error ? ex.message : String(ex)
      toast(`导入失败：${msg.slice(0, 120)}`, 'error')
      return false
    } finally {
      setImporting(false)
    }
  }

  return { importing, importFile }
}
