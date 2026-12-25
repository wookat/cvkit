// 画布区域框选分析与轻量多模态视觉截屏工具（精准提取框内源码行号、所属模块、DOM 选择器与计算样式，并生成局部视觉截图供多模态 Agent 直接看图）
import { getCachedSkinBundle } from './cssCache'
import { buildPaperExtraCss, type PaperOptions } from './renderContract'

export interface CapturedCanvasRegion {
  line?: number
  endLine?: number
  sectionTitle?: string
  text: string
  cssHint: string
  imageDataUrl?: string
}

function summarizeComputedStyles(el: HTMLElement): string {
  try {
    const cs = window.getComputedStyle(el)
    const parts = [
      `font:${Math.round(Number.parseFloat(cs.fontSize) || 14)}px/${cs.lineHeight}`,
      `color:${cs.color}`,
    ]
    const mt = Math.round(Number.parseFloat(cs.marginTop) || 0)
    const mb = Math.round(Number.parseFloat(cs.marginBottom) || 0)
    const pt = Math.round(Number.parseFloat(cs.paddingTop) || 0)
    const pb = Math.round(Number.parseFloat(cs.paddingBottom) || 0)
    if (mt || mb) parts.push(`margin:${mt}px/${mb}px`)
    if (pt || pb) parts.push(`padding:${pt}px/${pb}px`)
    if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') {
      parts.push(`bg:${cs.backgroundColor}`)
    }
    if (cs.borderBottomWidth && cs.borderBottomWidth !== '0px') {
      parts.push(`border-b:${cs.borderBottomWidth} ${cs.borderBottomColor}`)
    }
    if (cs.borderLeftWidth && cs.borderLeftWidth !== '0px') {
      parts.push(`border-l:${cs.borderLeftWidth} ${cs.borderLeftColor}`)
    }
    return parts.join(', ')
  } catch {
    return ''
  }
}

function selectorLabelFor(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase()
  const cls = Array.from(el.classList)
    .filter(c => !c.startsWith('cv-'))
    .slice(0, 2)
  return cls.length ? `${tag}.${cls.join('.')}` : tag
}

function rectsIntersect(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

function sanitizeCssForSvgForeignObject(rawCss: string): string {
  return rawCss
    .replace(/@import\s+[^;]+;/gi, '')
    .replace(/@font-face\s*\{[\s\S]*?\}/gi, '')
    .replace(/url\(\s*(['"]?)(?!data:)(?:https?:|\/\/|\/|\.\.?\/)[^)]*?\1\s*\)/gi, 'none')
    .replace(/<\/style>/gi, '')
    .replace(/\]\]>/g, '')
}

function inlineLiveImageToDataUrl(liveImg: HTMLImageElement): string | null {
  try {
    const src = (liveImg.getAttribute('src') || liveImg.src || '').trim()
    if (src.startsWith('data:image/')) return src
    if (!liveImg.complete || liveImg.naturalWidth <= 0 || liveImg.naturalHeight <= 0) return null
    const maxDim = 240
    const scale = Math.min(1, maxDim / Math.max(liveImg.naturalWidth, liveImg.naturalHeight))
    const w = Math.max(1, Math.round(liveImg.naturalWidth * scale))
    const h = Math.max(1, Math.round(liveImg.naturalHeight * scale))
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(liveImg, 0, 0, w, h)
    return c.toDataURL('image/png')
  } catch {
    return null
  }
}

async function renderRegionSnapshotDataUrl(
  paperEl: HTMLElement,
  skinCssUrl: string,
  opts: PaperOptions,
  rectPaper: { left: number; top: number; width: number; height: number },
): Promise<string | undefined> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return undefined
  const cropW = Math.max(40, Math.min(820, Math.round(rectPaper.width)))
  const cropH = Math.max(30, Math.min(900, Math.round(rectPaper.height)))
  const outScale = Math.min(1.25, 640 / cropW)
  const canvasW = Math.max(40, Math.round(cropW * outScale))
  const canvasH = Math.max(30, Math.round(cropH * outScale))

  try {
    const liveImgs = Array.from(paperEl.querySelectorAll('img'))
    const clone = paperEl.cloneNode(true) as HTMLElement
    const cloneImgs = Array.from(clone.querySelectorAll('img'))

    // 内联所有已加载图片为 data:image/png（避免 data:image/svg+xml 无法访问外链/相对路径或污染 Canvas）
    cloneImgs.forEach((clonedImg, idx) => {
      const live = liveImgs[idx]
      const inlined = live ? inlineLiveImageToDataUrl(live) : null
      if (inlined) {
        clonedImg.setAttribute('src', inlined)
      } else {
        const placeholder = document.createElement('span')
        const w = Math.max(24, Math.round(live?.getBoundingClientRect().width || 64))
        const h = Math.max(24, Math.round(live?.getBoundingClientRect().height || 64))
        placeholder.setAttribute(
          'style',
          `display:inline-block;width:${w}px;height:${h}px;background:#eef2f7;border-radius:4px;`,
        )
        clonedImg.replaceWith(placeholder)
      }
    })

    for (const node of Array.from(clone.querySelectorAll('*'))) {
      node.removeAttribute('contenteditable')
      node.removeAttribute('data-cv-editing')
    }

    let skinCss = getCachedSkinBundle(skinCssUrl) ?? ''
    if (!skinCss) {
      const root = paperEl.getRootNode()
      if (root && 'querySelectorAll' in root) {
        skinCss = Array.from((root as ShadowRoot | Document).querySelectorAll('style'))
          .map(s => s.textContent || '')
          .join('\n')
      }
    }
    const extraCss = buildPaperExtraCss(opts)
    const xhtml = new XMLSerializer().serializeToString(clone)
    const safeCss = sanitizeCssForSvgForeignObject(`*{box-sizing:border-box}\n${skinCss}\n${extraCss}`)
    const paperW = paperEl.offsetWidth || 794
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cropW}" height="${cropH}" viewBox="0 0 ${cropW} ${cropH}">
<foreignObject x="0" y="0" width="${cropW}" height="${cropH}">
<div xmlns="http://www.w3.org/1999/xhtml" style="width:${cropW}px;height:${cropH}px;overflow:hidden;background:#ffffff;position:relative;font-family:'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif;">
<style><![CDATA[${safeCss}]]></style>
<div style="position:absolute;left:${-Math.round(rectPaper.left)}px;top:${-Math.round(rectPaper.top)}px;width:${paperW}px;">
${xhtml}
</div>
</div>
</foreignObject>
</svg>`

    const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      const timer = setTimeout(() => reject(new Error('timeout')), 2500)
      el.onload = () => {
        clearTimeout(timer)
        resolve(el)
      }
      el.onerror = () => {
        clearTimeout(timer)
        reject(new Error('svg-load-failed'))
      }
      el.src = dataUri
    })
    const canvas = document.createElement('canvas')
    canvas.width = canvasW
    canvas.height = canvasH
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvasW, canvasH)
    ctx.drawImage(img, 0, 0, canvasW, canvasH)
    let jpeg = canvas.toDataURL('image/jpeg', 0.82)
    if (jpeg.length > 210_000) {
      jpeg = canvas.toDataURL('image/jpeg', 0.58)
    }
    if (jpeg.length > 220_000) return undefined
    return jpeg
  } catch {
    return undefined
  }
}

export async function captureCanvasBoxRegion(params: {
  paperEl: HTMLElement
  md: string
  skinCssUrl: string
  opts: PaperOptions
  zoom: number
  /** 画布纸张未缩放坐标系内的框选矩形 */
  rectPaper: { left: number; top: number; width: number; height: number }
}): Promise<CapturedCanvasRegion> {
  const { paperEl, md, skinCssUrl, opts, zoom, rectPaper } = params
  const paperRect = paperEl.getBoundingClientRect()
  const safeZoom = zoom > 0 ? zoom : 1
  const targetBox = {
    left: rectPaper.left,
    top: rectPaper.top,
    right: rectPaper.left + rectPaper.width,
    bottom: rectPaper.top + rectPaper.height,
  }

  const lineSet = new Set<number>()
  const moduleTitles = new Set<string>()
  const styleSamples: string[] = []
  const seenSelectors = new Set<string>()
  const textBits: string[] = []

  const candidates = Array.from(
    paperEl.querySelectorAll<HTMLElement>('[data-md-line], .resume-module, .head-layout, h1, h2, .flex-layout'),
  )

  for (const el of candidates) {
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) continue
    const rel = {
      left: (r.left - paperRect.left) / safeZoom,
      top: (r.top - paperRect.top) / safeZoom,
      right: (r.right - paperRect.left) / safeZoom,
      bottom: (r.bottom - paperRect.top) / safeZoom,
    }
    if (!rectsIntersect(targetBox, rel)) continue

    const rawLine = el.getAttribute('data-md-line')
    if (rawLine !== null) {
      const ln = Number(rawLine)
      if (Number.isInteger(ln) && ln >= 0) {
        lineSet.add(ln + 1) // 1-based
      }
    }
    const mod = el.classList.contains('resume-module') ? el : (el.closest('.resume-module') as HTMLElement | null)
    const modTitle =
      mod?.getAttribute('data-module-title')?.trim() || mod?.querySelector('h2')?.textContent?.trim() || ''
    if (modTitle) moduleTitles.add(modTitle)
    else if (el.classList.contains('head-layout') || el.closest('.head-layout')) moduleTitles.add('页眉区')

    const selLbl = selectorLabelFor(el)
    if (!seenSelectors.has(selLbl) && styleSamples.length < 6) {
      const summary = summarizeComputedStyles(el)
      if (summary) {
        seenSelectors.add(selLbl)
        styleSamples.push(`${selLbl} { ${summary} }`)
      }
    }
    if (rawLine !== null) {
      const txt = (el.textContent || '').trim()
      if (txt && textBits.length < 8) textBits.push(txt.slice(0, 120))
    }
  }

  const sortedLines = Array.from(lineSet).sort((a, b) => a - b)
  const minLine = sortedLines[0]
  const maxLine = sortedLines[sortedLines.length - 1]
  const mdLines = md.split('\n')
  const mdExcerpt =
    minLine && maxLine
      ? mdLines
          .slice(Math.max(0, minLine - 1), Math.min(mdLines.length, maxLine))
          .join('\n')
          .slice(0, 900)
      : textBits.join('\n').slice(0, 600)

  const sectionTitle = Array.from(moduleTitles).slice(0, 2).join(' / ') || '简历画布区域'
  const boxDesc = `区域坐标 (${Math.round(rectPaper.left)}, ${Math.round(rectPaper.top)}) · 尺寸 ${Math.round(
    rectPaper.width,
  )}×${Math.round(rectPaper.height)}px`
  const cssHint = [boxDesc, ...styleSamples].join('；')
  const imageDataUrl = await renderRegionSnapshotDataUrl(paperEl, skinCssUrl, opts, rectPaper)

  return {
    line: minLine,
    endLine: maxLine,
    sectionTitle,
    text: mdExcerpt || `【框选视觉区域：${sectionTitle}（${boxDesc}）】`,
    cssHint,
    imageDataUrl,
  }
}
