// 简历导出与照片压缩 Hook（云端 PDF/PNG、CSP-safe 浏览器矢量打印、Markdown 下载、头像压缩）
import { useCallback, useRef, useState, type RefObject } from 'react'
import { BRAND, brandWatermarkText } from '../../../../shared/brand'
import { escapeAttr } from '../../../../shared/mth/utils'
import { useFeedback } from '../../components/Feedback'
import { trackFunnelEvent } from '../../core/analytics'
import { api, ApiError } from '../../core/api/client'
import { useI18n } from '../../core/i18n'
import { skinHref, type CatalogEntry } from './composer'
import { buildHighFidelityDocxBytes } from './docxExport'
import { expandMediaUrlsForExport } from './imageMarkdown'
import type { PreviewHandle } from './PreviewPane'
import {
  buildPaperExtraCss,
  FONT_STYLESHEETS,
  PAPER_DIMENSIONS,
  resolvePaperSize,
  type PaperOptions,
  type PaperSize,
  type TemplateSeed,
} from './renderContract'

export function buildPrintHtml(params: {
  origin: string
  title: string
  skinPath: string
  bodyHtml: string
  showBrand: boolean
  paperSize?: PaperSize
  extraCss?: string
}): string {
  const dim = PAPER_DIMENSIONS[params.paperSize === 'letter' ? 'letter' : 'a4']
  const baseOrigin = params.origin.replace(/\/+$/, '')
  const safeOrigin = escapeAttr(baseOrigin)
  const safeTitle = escapeAttr(params.title || `${BRAND.name} 简历`)
  const safeSkin = escapeAttr(params.skinPath.startsWith('/') ? params.skinPath : `/${params.skinPath}`)
  const fontLinks = FONT_STYLESHEETS.map(
    href => `<link rel="stylesheet" href="${safeOrigin}${escapeAttr(href)}">`,
  ).join('')
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><base href="${safeOrigin}/"><title>${safeTitle}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}</style>
<link rel="stylesheet" href="${safeOrigin}/common.css">
<link rel="stylesheet" href="${safeOrigin}${safeSkin}">
${fontLinks}
<style>@page{size:${dim.cssPage} portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}html,body{margin:0;padding:0;background:#fff;color:#000;font-family:'Noto Sans SC',sans-serif;font-size:16px;line-height:normal;-webkit-print-color-adjust:exact;print-color-adjust:exact}.markdown-transform-html{--paper-width:${dim.widthPx}px;--paper-height:${dim.heightPx}px;--A4_width:${dim.widthPx}px;--A4_height:${dim.heightPx}px;--icon_height:1.05em;--super-link:#005ec4;width:${dim.widthPx}px;min-height:${dim.heightPx}px;margin:0 auto;box-shadow:none}@media print{.markdown-transform-html{padding-bottom:0 !important;min-height:0 !important}.markdown-transform-html h2,.markdown-transform-html h3,.markdown-transform-html .flex-layout{break-after:avoid;page-break-after:avoid}.markdown-transform-html li,.markdown-transform-html tr{break-inside:avoid;page-break-inside:avoid}}</style>
${params.extraCss ? `<style>${params.extraCss}</style>` : ''}
</head><body>${params.bodyHtml}
${params.showBrand ? `<div style="position:fixed;bottom:6mm;right:10mm;font-size:9px;color:#b0b0b0;font-family:'Noto Sans SC',sans-serif;letter-spacing:.5px;z-index:9999;pointer-events:none">${escapeAttr(brandWatermarkText(baseOrigin))}</div>` : ''}
</body></html>`
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([
    promise,
    new Promise<undefined>(resolve => setTimeout(() => resolve(undefined), ms)),
  ])
}

async function waitForPrintDocumentReady(w: Window): Promise<void> {
  const doc = w.document
  if (doc.readyState !== 'complete') {
    await withTimeout(
      new Promise<void>(resolve => {
        w.addEventListener('load', () => resolve(), { once: true })
      }),
      6000,
    )
  }

  // 等待全部样式表挂载完毕（避免 about:blank document.write 后样式未应用即打印）
  const links = Array.from(doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
  await withTimeout(
    Promise.all(
      links.map(link => {
        if (link.sheet) return Promise.resolve()
        return new Promise<void>(resolve => {
          link.addEventListener('load', () => resolve(), { once: true })
          link.addEventListener('error', () => resolve(), { once: true })
        })
      }),
    ),
    6000,
  )

  // 等待全部图片（含头像占位与上传照片）解码完毕
  const imgs = Array.from(doc.querySelectorAll<HTMLImageElement>('img'))
  await withTimeout(
    Promise.all(
      imgs.map(img => {
        if (img.complete) return Promise.resolve()
        return new Promise<void>(resolve => {
          img.addEventListener('load', () => resolve(), { once: true })
          img.addEventListener('error', () => resolve(), { once: true })
        })
      }),
    ),
    4000,
  )

  const fontsReady = (doc as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready
  if (fontsReady) await withTimeout(Promise.resolve(fontsReady), 4000)

  // 给浏览器两帧完成最终布局与绘制
  await new Promise<void>(resolve =>
    w.requestAnimationFrame(() => w.requestAnimationFrame(() => resolve())),
  )
}

export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const cv = document.createElement('canvas')
        const scale = Math.min(1, 360 / Math.max(img.width, img.height, 1))
        cv.width = Math.max(1, Math.round(img.width * scale))
        cv.height = Math.max(1, Math.round(img.height * scale))
        const ctx = cv.getContext('2d')
        if (!ctx) throw new Error('无法初始化画布')
        // 透明 PNG 转 JPEG 前垫白底，避免证件照背景变黑
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, cv.width, cv.height)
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

const MAX_INLINE_DATA_URL_CHARS = 65_000

export function compressInlineImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const cv = document.createElement('canvas')
        const maxSide = 380
        let scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1))
        const ctx = cv.getContext('2d')
        if (!ctx) throw new Error('无法初始化画布')

        // 校徽 / Logo 等透明 PNG 在体积可控时优先保留透明背景
        if (file.type === 'image/png' || file.type === 'image/webp') {
          cv.width = Math.max(1, Math.round(img.width * scale))
          cv.height = Math.max(1, Math.round(img.height * scale))
          ctx.clearRect(0, 0, cv.width, cv.height)
          ctx.drawImage(img, 0, 0, cv.width, cv.height)
          const pngUrl = cv.toDataURL('image/png')
          if (pngUrl.length <= MAX_INLINE_DATA_URL_CHARS) {
            resolve(pngUrl)
            return
          }
        }

        // 自适应压缩至 65KB 以内，防止超出 Markdown 120KB 持久化上限
        const qualities = [0.82, 0.7, 0.56, 0.44]
        for (let pass = 0; pass < 3; pass++) {
          cv.width = Math.max(1, Math.round(img.width * scale))
          cv.height = Math.max(1, Math.round(img.height * scale))
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, cv.width, cv.height)
          ctx.drawImage(img, 0, 0, cv.width, cv.height)
          for (const q of qualities) {
            const url = cv.toDataURL('image/jpeg', q)
            if (url.length <= MAX_INLINE_DATA_URL_CHARS) {
              resolve(url)
              return
            }
          }
          scale *= 0.72
        }
        resolve(cv.toDataURL('image/jpeg', 0.4))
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

function canvasToBlob(cv: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob | null> {
  return new Promise(resolve => {
    try {
      cv.toBlob(blob => resolve(blob), mime, quality)
    } catch {
      resolve(null)
    }
  })
}

/** 将本地图片缩放为高清晰 WebP（保留透明通道，适合证件照与透明水印），用于上传 Cloudflare R2 图床 */
export function prepareUploadImageBlob(
  file: File,
  kind: 'avatar' | 'inline',
): Promise<{ blob: Blob; filename: string }> {
  return new Promise((resolve, reject) => {
    // 动态 GIF 直接透传（<= 2MB）
    if (file.type === 'image/gif' && file.size <= 2 * 1024 * 1024) {
      resolve({ blob: file, filename: 'image.gif' })
      return
    }
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      void (async () => {
        try {
          const maxSide = kind === 'avatar' ? 720 : 1400
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1))
          const cv = document.createElement('canvas')
          cv.width = Math.max(1, Math.round(img.width * scale))
          cv.height = Math.max(1, Math.round(img.height * scale))
          const ctx = cv.getContext('2d')
          if (!ctx) throw new Error('无法初始化画布')
          // 保留 PNG/WebP Alpha 透明通道，确保校徽与水印透明背景无白块
          ctx.clearRect(0, 0, cv.width, cv.height)
          ctx.drawImage(img, 0, 0, cv.width, cv.height)

          const webp = await canvasToBlob(cv, 'image/webp', kind === 'avatar' ? 0.88 : 0.86)
          if (webp && webp.type === 'image/webp' && webp.size <= 1.9 * 1024 * 1024) {
            resolve({ blob: webp, filename: `${kind}.webp` })
            return
          }
          if (file.type === 'image/png') {
            const png = await canvasToBlob(cv, 'image/png')
            if (png && png.size <= 1.9 * 1024 * 1024) {
              resolve({ blob: png, filename: `${kind}.png` })
              return
            }
          }
          // 兜底 JPEG（垫白底防透明通道变黑）
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, cv.width, cv.height)
          ctx.drawImage(img, 0, 0, cv.width, cv.height)
          const jpg = await canvasToBlob(cv, 'image/jpeg', 0.86)
          if (!jpg) throw new Error('图片编码失败')
          resolve({ blob: jpg, filename: `${kind}.jpg` })
        } catch (err) {
          reject(err)
        } finally {
          URL.revokeObjectURL(objectUrl)
        }
      })()
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('图片读取失败，请确认文件为有效图片'))
    }
    img.src = objectUrl
  })
}

/** 优先上传到同源 Cloudflare R2 图床返回 /i/<hex12>.<ext>；仅在纯离线本地无后端时回退为压缩 data URL */
export async function uploadImageFile(
  file: File,
  kind: 'avatar' | 'inline',
): Promise<{ src: string; hosted: boolean }> {
  const { blob, filename } = await prepareUploadImageBlob(file, kind)
  try {
    const res = await api.uploadMedia(blob, filename)
    return { src: res.path, hosted: true }
  } catch (err: unknown) {
    // 明确校验错误或限流错误直接抛给用户，不静默塞入 Base64
    if (err instanceof ApiError && [400, 413, 415, 429].includes(err.status)) {
      throw err
    }
    const fallback = kind === 'avatar' ? await compressAvatarFile(file) : await compressInlineImageFile(file)
    return { src: fallback, hosted: false }
  }
}

export function useResumeExport(params: {
  md: string
  tplId: string
  meta: CatalogEntry | null
  seed?: TemplateSeed
  title: string
  opts: PaperOptions
  photo: string
  targetPages: number | null
  isPro: boolean
  previewRef: RefObject<PreviewHandle | null>
}) {
  const { toast } = useFeedback()
  const { locale } = useI18n()
  const [exporting, setExporting] = useState<'' | 'pdf' | 'png'>('')
  const paramsRef = useRef(params)
  paramsRef.current = params

  type ExportOverrides = {
    md?: string
    tplId?: string
    title?: string
    opts?: PaperOptions
    photo?: string
    targetPages?: number | null
  }

  const exportCloud = useCallback(
    async (kind: 'pdf' | 'png', overrides?: ExportOverrides) => {
      const p = { ...paramsRef.current, ...overrides }
      const baseName = p.title.trim() || p.meta?.name || 'resume'
      setExporting(kind)
      try {
        const blob = await api.exportFile({
          md: p.md,
          templateId: p.tplId,
          opts: p.opts,
          photo: p.photo || undefined,
          name: baseName,
          type: kind,
          targetPages: p.targetPages,
        })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${baseName}.${kind}`
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
        trackFunnelEvent(kind === 'pdf' ? 'export_pdf' : 'export_png', locale)
        toast((locale !== 'zh' && locale !== 'zh-TW') ? `Exported ${kind.toUpperCase()}` : `已导出 ${kind.toUpperCase()}`, 'success')
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        toast(`导出失败：${msg}`, 'error')
      } finally {
        setExporting('')
      }
    },
    [toast],
  )

  const exportMarkdown = useCallback(
    (overrides?: ExportOverrides) => {
      const p = { ...paramsRef.current, ...overrides }
      const baseName = p.title.trim() || p.meta?.name || 'resume'
      const exportedMd = expandMediaUrlsForExport(p.md, window.location.origin)
      const blob = new Blob([exportedMd], { type: 'text/markdown;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}.md`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      trackFunnelEvent('export_md', locale)
      toast((locale !== 'zh' && locale !== 'zh-TW') ? 'Downloaded Markdown (.md)' : '已下载 Markdown 源文件', 'success')
    },
    [toast],
  )

  const exportDocx = useCallback(
    async (overrides?: ExportOverrides) => {
      const p = { ...paramsRef.current, ...overrides }
      const baseName = p.title.trim() || p.meta?.name || 'resume'
      try {
        const bytes = await buildHighFidelityDocxBytes({
          md: p.md,
          title: baseName,
          seed: p.seed ?? { defaultPaper: p.meta?.defaultPaper },
          opts: p.opts,
          photo: p.photo,
          paperEl: p.previewRef.current?.paperElement() ?? null,
        })
        const blob = new Blob([bytes.slice().buffer], {
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${baseName}.docx`
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
        trackFunnelEvent('export_docx', locale)
        toast(
          (locale !== 'zh' && locale !== 'zh-TW') ? 'Exported editable Word (.docx)' : '已导出高保真可编辑 Word (.docx)',
          'success',
        )
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        toast(`导出 Word 失败：${msg}`, 'error')
      }
    },
    [toast],
  )

  const printPdf = useCallback(() => {
    const p = paramsRef.current
    const body = p.previewRef.current?.paperHTML()
    if (!body) {
      toast('预览尚未渲染完成，请稍候再试', 'error')
      return
    }
    const showBrand = !p.isPro
    const w = window.open('', '_blank')
    if (!w) {
      toast('请允许浏览器弹出窗口以进行打印导出', 'error')
      return
    }
    const html = buildPrintHtml({
      origin: window.location.origin,
      title: p.title.trim() || p.meta?.name || `${BRAND.name} 简历`,
      skinPath: skinHref(p.meta?.slug ?? p.tplId),
      bodyHtml: body,
      showBrand,
      paperSize: resolvePaperSize(p.opts, { defaultPaper: p.meta?.defaultPaper }),
      extraCss: buildPaperExtraCss(p.opts),
    })
    w.document.open()
    w.document.write(html)
    w.document.close()
    trackFunnelEvent('export_pdf', locale)
    // 严格遵守 CSP script-src 'self'（无 inline script），等待样式/字体/图片就绪后再触发打印
    void waitForPrintDocumentReady(w).finally(() => {
      if (w.closed) return
      w.focus()
      w.print()
    })
  }, [toast])

  return { exporting, exportCloud, exportMarkdown, exportDocx, printPdf }
}
