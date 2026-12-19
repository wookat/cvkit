// 简历导出与照片压缩 Hook（云端 PDF/PNG、CSP-safe 浏览器矢量打印、Markdown 下载、头像压缩）
import { useState, type RefObject } from 'react'
import { escapeAttr } from '../../../../shared/mth/utils'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { skinHref, type CatalogEntry } from './composer'
import type { PreviewHandle } from './PreviewPane'
import { FONT_STYLESHEETS, PAPER_RESET, type PaperOptions } from './renderContract'

export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const cv = document.createElement('canvas')
        const scale = Math.min(1, 360 / img.width)
        cv.width = Math.round(img.width * scale)
        cv.height = Math.round(img.height * scale)
        const ctx = cv.getContext('2d')
        if (!ctx) throw new Error('无法初始化画布')
        ctx.drawImage(img, 0, 0, cv.width, cv.height)
        resolve(cv.toDataURL('image/jpeg', 0.85))
      } catch (err) {
        reject(err)
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('图片读取失败'))
    }
    img.src = objectUrl
  })
}

export function useResumeExport(params: {
  md: string
  tplId: string
  meta: CatalogEntry | null
  title: string
  opts: PaperOptions
  photo: string
  targetPages: number | null
  isPro: boolean
  previewRef: RefObject<PreviewHandle | null>
}) {
  const { toast } = useFeedback()
  const [exporting, setExporting] = useState<'' | 'pdf' | 'png'>('')

  const baseName = params.title.trim() || params.meta?.name || 'resume'

  const exportCloud = async (kind: 'pdf' | 'png') => {
    setExporting(kind)
    try {
      const blob = await api.exportFile({
        md: params.md,
        templateId: params.tplId,
        opts: params.opts,
        photo: params.photo || undefined,
        name: baseName,
        type: kind,
        targetPages: params.targetPages,
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}.${kind}`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      toast(`已导出 ${kind.toUpperCase()}`, 'success')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      toast(`导出失败：${msg}`, 'error')
    } finally {
      setExporting('')
    }
  }

  const exportMarkdown = () => {
    const blob = new Blob([params.md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${baseName}.md`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    toast('已下载 Markdown 源文件', 'success')
  }

  const printPdf = () => {
    const body = params.previewRef.current?.paperHTML()
    if (!body) {
      toast('预览尚未渲染完成，请稍候再试', 'error')
      return
    }
    const showBrand = !params.isPro
    const w = window.open('', '_blank')
    if (!w) {
      toast('请允许浏览器弹出窗口以进行打印导出', 'error')
      return
    }
    const safeTitle = escapeAttr(params.title.trim() || params.meta?.name || 'cvkit 简历')
    const safeSkin = escapeAttr(skinHref(params.meta?.slug ?? params.tplId))
    w.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeTitle}</title>
      <link rel="stylesheet" href="${safeSkin}">
      ${FONT_STYLESHEETS.map(href => `<link rel="stylesheet" href="${escapeAttr(href)}">`).join('')}
      <style>${PAPER_RESET}@page{size:A4;margin:0}body{margin:0}.markdown-transform-html{width:210mm;margin:0 auto}</style>
      </head><body>${body}
      ${showBrand ? '<div style="position:fixed;bottom:6mm;right:10mm;font-size:9px;color:#b0b0b0;letter-spacing:.5px">由 cvkit 制作 · codecv.zalize.com</div>' : ''}
      </body></html>`,
    )
    w.document.close()
    // 严格遵守 CSP script-src 'self'（无 inline script），由 opener 触发打印
    const runPrint = () => {
      const fontsReady = (w.document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready
      Promise.resolve(fontsReady).finally(() => {
        w.focus()
        w.print()
      })
    }
    if (w.document.readyState === 'complete') runPrint()
    else w.addEventListener('load', runPrint, { once: true })
  }

  return { exporting, exportCloud, exportMarkdown, printPdf }
}
