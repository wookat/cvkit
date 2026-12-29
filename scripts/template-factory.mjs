// cvkit 旗舰模板生产工厂：声明式皮肤构建 + 常驻 Chrome CDP 真实分页/PDF 硬闸 + 纯语种/查重审计 + 2× WebP 封面渲染
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseHTML } from 'linkedom'
import { renderSkinCss } from './skin-engine.mjs'

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
const PUBLIC_DIR = resolve(ROOT, 'public')
const CSS_DIR = resolve(PUBLIC_DIR, 'css')
const TPL_DIR = resolve(PUBLIC_DIR, 'seeds/tpl')
const COVER_DIR = resolve(PUBLIC_DIR, 'covers')
const CATALOG_PATH = resolve(ROOT, 'web/src/features/templates/catalog.json')
const FUNC_CATALOG_PATH = resolve(ROOT, 'functions/_catalog.ts')

const PAPER_DIMS = {
  a4: { widthPx: 794, heightPx: 1123, cssPage: 'A4' },
  letter: { widthPx: 816, heightPx: 1056, cssPage: 'Letter' },
}

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
}

export function countPdfPages(pdfBuffer) {
  const txt = Buffer.isBuffer(pdfBuffer) ? pdfBuffer.toString('latin1') : String(pdfBuffer)
  const leafMatches = txt.match(/\/Type\s*\/Page\b(?!\s*s)/g)
  if (leafMatches && leafMatches.length > 0) return leafMatches.length
  const countMatch = txt.match(/\/Type\s*\/Pages[\s\S]{0,200}?\/Count\s+(\d+)/)
  return countMatch ? Number(countMatch[1]) : 0
}

export function evaluateLayoutMetrics(metrics, targetPages = 1) {
  const reasons = []
  const pages = Math.max(1, Number(targetPages) || 1)
  const ratios = Array.isArray(metrics.pageFillRatios) ? metrics.pageFillRatios : []
  const paperH = metrics.paperHeightPx || 1123

  if ((metrics.rawCvmdLeakCount ?? 0) > 0) {
    const sample = Array.isArray(metrics.rawCvmdLeaks) && metrics.rawCvmdLeaks.length
      ? ` [${metrics.rawCvmdLeaks.slice(0, 4).join(' | ')}]`
      : ''
    reasons.push(`rawCvmdLeakCount=${metrics.rawCvmdLeakCount}${sample}`)
  }
  if (metrics.brokenImageCount > 0) {
    reasons.push(`brokenImageCount=${metrics.brokenImageCount}`)
  }
  if (metrics.orphanHeadingCount > 0) {
    reasons.push(`orphanHeadingCount=${metrics.orphanHeadingCount}`)
  }
  if (metrics.pagedCount !== pages) {
    reasons.push(`pagedCount=${metrics.pagedCount} (expected ${pages})`)
  }
  if (metrics.pdfPageCount !== pages) {
    reasons.push(`pdfPageCount=${metrics.pdfPageCount} (expected ${pages})`)
  }

  let deltaPx = 0
  if (pages === 1) {
    const r0 = ratios[0] ?? 0
    if (r0 < 0.88) {
      deltaPx = Math.round((0.92 - r0) * paperH)
      reasons.push(`underfill page 1 fill=${(r0 * 100).toFixed(1)}% (<88%, need ~+${deltaPx}px)`)
    } else if (r0 > 0.975) {
      deltaPx = -Math.round((r0 - 0.94) * paperH)
      reasons.push(`overtight page 1 fill=${(r0 * 100).toFixed(1)}% (>97.5%, trim ~${Math.abs(deltaPx)}px)`)
    }
  } else {
    for (let i = 0; i < Math.min(pages - 1, ratios.length); i++) {
      if (ratios[i] < 0.86) {
        reasons.push(`intermediate page ${i + 1} fill=${(ratios[i] * 100).toFixed(1)}% (<86%)`)
      }
    }
    const lastIdx = pages - 1
    const rLast = ratios[lastIdx] ?? 0
    if (rLast < 0.85) {
      deltaPx = Math.round((0.91 - rLast) * paperH)
      reasons.push(`underfill final page ${pages} fill=${(rLast * 100).toFixed(1)}% (<85%, need ~+${deltaPx}px)`)
    } else if (rLast > 0.975) {
      deltaPx = -Math.round((rLast - 0.93) * paperH)
      reasons.push(`overtight final page ${pages} fill=${(rLast * 100).toFixed(1)}% (>97.5%, trim ~${Math.abs(deltaPx)}px)`)
    }
  }

  return {
    ok: reasons.length === 0,
    reasons,
    deltaPx,
  }
}

const LEGACY_LEAK_RE = /codecv|acmenlei|小C|掘金签约作者|xxxx|XX大学|XX公司|XXXX-XX/i
const SLOP_RE = /负责日常工作|精通\s*Office|熟练使用办公软件|性格开朗|抗压能力强|Responsible for daily tasks/i
const BILINGUAL_HEADING_RE = /^##\s+.+\s*\/\s*(?:Education|Work Experience|Experience|Projects|Skills|Summary|教育背景|工作经历|实习经历|项目经历|专业技能|个人简介)/gim
const ACADEMIC_CITATION_LINE_RE =
  /\[(?:[A-Z]\d+|\d+)\]|(?:^|\W)(?:DOI|arXiv|IEEE|ACM|NeurIPS|ICML|ICLR|CVPR|ECCV|ICCV|ACL|EMNLP|AAAI|Nature|Science|Cell|Lancet|NEJM|JAMA|SOSP|OSDI|SIGMOD|VLDB|PLDI|POPL|NSDI|Circulation|PNAS|JACM|TOCS|TOPLAS|TPAMI|TDSC|TMI|MICCAI|Bioinformatics|et\s+al\.|Proc\.|Trans\.|Vol\.|pp\.\s*\d)/i
const ACADEMIC_BIBLIO_LINE_RE =
  /(?:["“][^"”]{16,}["”]|\*[^*]{8,}\*|\b(?:19|20)\d{2}\b.*(?:\b[A-Z]\.\s+[A-Z][a-z]+|\b[A-Z][a-z]+,\s*[A-Z]\.))/
const SKILL_DOT_BAR_RE = /[●○★☆▓▒]{3,}/

const GATE_VISUAL_ARCHETYPES = new Set([
  'sidebar-dark-left',
  'sidebar-tint-left',
  'sidebar-right-rail',
  'editorial-magazine',
  'fr-cv-moderne',
  'dark-right-elegant',
  'diagonal-accent-eu',
  'industrial-nameplate',
  'banner-split-body',
  'cn-bento-card',
  'qiufeng-banner-split',
  'halftone-sand-split',
  'jp-rirekisho-grid',
  'kr-profile-table',
  'cn-official-table',
])

const GATE_STRICT_ARCHETYPES = new Set([
  'ivy-classic',
  'swiss-minimal',
  'dense-pro',
  'academic-latex',
  'scholar-clean',
  'medical-clinical',
  'corporate-double-rule',
  'silicon-mono',
  'readcv-editorial',
])

function resolveGateAtsTier(sp) {
  if (sp?.atsTier === 'strict' || sp?.atsTier === 'compatible' || sp?.atsTier === 'visual') {
    return sp.atsTier
  }
  if (sp?.ats === false) return 'visual'
  const arch = String(sp?.archetype || '').trim()
  if (arch) {
    if (GATE_VISUAL_ARCHETYPES.has(arch)) return 'visual'
    if (GATE_STRICT_ARCHETYPES.has(arch)) return 'strict'
    return 'compatible'
  }
  return sp?.ats === true ? 'strict' : 'compatible'
}

function isAcademicWhitelistContext(opts = {}) {
  return (
    opts.scenarioGroup === 'phd-academic' ||
    opts.scenarioGroup === 'grad-school' ||
    opts.industry === 'medical-edu-law'
  )
}

export function checkContentPurity(md, lang = 'zh', opts = {}) {
  const text = String(md || '')
  const reasons = []

  if (text.trim().length < 200) {
    reasons.push(`content too short (${text.trim().length} chars)`)
  }
  const legacyHit = text.match(LEGACY_LEAK_RE)
  if (legacyHit) {
    reasons.push(`legacy/placeholder leak: "${legacyHit[0]}"`)
  }
  const slopHit = text.match(SLOP_RE)
  if (slopHit) {
    reasons.push(`AI slop phrase: "${slopHit[0]}"`)
  }
  const bilingualHeadings = text.match(BILINGUAL_HEADING_RE) ?? []
  if (bilingualHeadings.length >= 2) {
    reasons.push(`bilingual dual-language headings detected (${bilingualHeadings.length})`)
  }

  // Strip URLs, image paths, code spans, and icon shortcodes before script checks
  const stripped = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`[^`]+`/g, ' ')
    .replace(/:[a-z0-9-]+:/gi, ' ')
    .replace(/:::\s*[a-z0-9\s%-]*/gi, ' ')
    .replace(/\{[0-9LCRJ\s]+\}/g, ' ')

  const hanCount = (stripped.match(/[\u4E00-\u9FFF]/g) ?? []).length
  const kanaCount = (stripped.match(/[\u3040-\u309F\u30A0-\u30FF]/g) ?? []).length
  const hangulCount = (stripped.match(/[\uAC00-\uD7AF]/g) ?? []).length

  if (lang === 'zh') {
    if (hanCount < 120) reasons.push(`zh template has too few Chinese chars (${hanCount})`)
    if (hangulCount > 5) reasons.push(`zh template contains Hangul (${hangulCount})`)
    // Catch disguised English resumes labeled zh while exempting authentic academic/medical publication citations
    const allowAcademic = isAcademicWhitelistContext(opts)
    const proseOnly = stripped
      .split(/\r?\n/)
      .filter(line => {
        if (ACADEMIC_CITATION_LINE_RE.test(line)) return false
        if (allowAcademic && ACADEMIC_BIBLIO_LINE_RE.test(line)) return false
        return true
      })
      .join('\n')
    const longEnSentences = proseOnly.match(/\b[A-Za-z]{3,}(?:\s+[A-Za-z]{2,}){10,}\b/g) ?? []
    if (longEnSentences.length >= 3) {
      reasons.push(`zh template contains ${longEnSentences.length} long English prose sentences`)
    }
  } else if (lang === 'en') {
    if (hanCount > 0 || kanaCount > 0 || hangulCount > 0) {
      reasons.push(`en template must be pure English (found han=${hanCount}, kana=${kanaCount}, hangul=${hangulCount})`)
    }
  } else if (lang === 'ja') {
    if (kanaCount < 30) reasons.push(`ja template lacks sufficient Kana (${kanaCount})`)
    if (hangulCount > 0) reasons.push(`ja template contains Hangul (${hangulCount})`)
  } else if (lang === 'ko') {
    if (hangulCount < 50) reasons.push(`ko template lacks sufficient Hangul (${hangulCount})`)
    if (kanaCount > 0) reasons.push(`ko template contains Japanese Kana (${kanaCount})`)
  } else if (lang === 'de' || lang === 'fr') {
    if (hanCount > 0 || kanaCount > 0 || hangulCount > 0) {
      reasons.push(`${lang} template contains CJK/Hangul chars`)
    }
  }

  return { ok: reasons.length === 0, reasons }
}

export function runContentGateV2(manifest = [], seedsMap = new Map()) {
  const readSeedContent = id => {
    const raw = seedsMap instanceof Map ? seedsMap.get(id) : seedsMap?.[id]
    if (typeof raw === 'string') return raw
    if (raw && typeof raw === 'object' && typeof raw.content === 'string') return raw.content
    return ''
  }

  const failures = []
  for (const sp of manifest) {
    const id = String(sp?.id || '')
    const lang = String(sp?.lang || 'zh')
    const reasons = []

    // (a) Non-CJK templates (en/de/fr) must NOT declare Noto Serif SC
    if (lang === 'en' || lang === 'de' || lang === 'fr') {
      const fonts = [sp.font, sp.bodyFont, sp.headingFont].filter(Boolean).join(' ')
      if (/Noto\s+Serif\s+SC/i.test(fonts)) {
        reasons.push(`non-CJK (${lang}) template declares Noto Serif SC`)
      }
    }

    // (b) Strict ATS or Western/CN templates must NOT contain Unicode dot/star/block skill bars
    const atsTier = resolveGateAtsTier(sp)
    const md = readSeedContent(id)
    if (
      md &&
      (atsTier === 'strict' || lang === 'en' || lang === 'de' || lang === 'fr' || lang === 'zh') &&
      SKILL_DOT_BAR_RE.test(md)
    ) {
      reasons.push(`contains Unicode dot/star skill bar (${atsTier}/${lang})`)
    }

    // (c) US, UK, or Japanese Shokumu-keirekisho templates must NOT default to hasPhoto: true
    // (Japanese Rirekisho legitimately requires 証明写真 even when rendered with clean jp-shokumu skin)
    const isJpShokumu =
      (sp.archetype === 'jp-shokumu' && !/rirekisho/i.test(id)) || /shokumu/i.test(id)
    if (
      sp.hasPhoto === true &&
      (sp.region === 'us' || /(?:^|_)uk(?:_|$)/i.test(id) || isJpShokumu)
    ) {
      reasons.push(`regional photo violation: hasPhoto=true not allowed for region=${sp.region || 'n/a'} archetype=${sp.archetype || 'n/a'}`)
    }

    if (reasons.length > 0) {
      failures.push({ id, reasons })
    }
  }

  return {
    ok: failures.length === 0,
    total: manifest.length,
    passed: manifest.length - failures.length,
    failures,
  }
}

function normalizeForShingles(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+/g, '')
    .replace(/:::\s*[a-z0-9\s%-]*/gi, '')
    .replace(/\{[0-9lcrj\s]+\}/g, '')
    .replace(/[\s#*_`|>\-•·.,:;!?()[\]{}"'\/\\]+/g, '')
}

export function buildShingles(text, n = 5) {
  const clean = normalizeForShingles(text)
  const set = new Set()
  for (let i = 0; i <= clean.length - n; i++) {
    set.add(clean.slice(i, i + n))
  }
  return set
}

export function computeNgramSimilarity(a, b, n = 5) {
  const sa = a instanceof Set ? a : buildShingles(a, n)
  const sb = b instanceof Set ? b : buildShingles(b, n)
  if (sa.size === 0 || sb.size === 0) return 0
  let inter = 0
  const [small, big] = sa.size <= sb.size ? [sa, sb] : [sb, sa]
  for (const s of small) {
    if (big.has(s)) inter++
  }
  return inter / (sa.size + sb.size - inter)
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean)
  const found = candidates.find(p => existsSync(p))
  if (!found) throw new Error('Chrome/Edge executable not found')
  return found
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl
    this.nextId = 1
    this.pending = new Map()
    this.events = new Map()
  }

  async connect() {
    await new Promise((resolveConn, rejectConn) => {
      const ws = new WebSocket(this.wsUrl)
      this.ws = ws
      ws.addEventListener('open', () => resolveConn())
      ws.addEventListener('error', err => rejectConn(err))
      ws.addEventListener('message', ev => {
        const msg = JSON.parse(String(ev.data))
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id)
          this.pending.delete(msg.id)
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)))
          else res(msg.result)
        } else if (msg.method && this.events.has(msg.method)) {
          const list = this.events.get(msg.method)
          this.events.delete(msg.method)
          for (const fn of list) fn(msg.params)
        }
      })
    })
  }

  send(method, params = {}) {
    const id = this.nextId++
    return new Promise((res, rej) => {
      this.pending.set(id, { resolve: res, reject: rej })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  waitForEvent(method, timeoutMs = 15_000) {
    return new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error(`CDP timeout waiting for ${method}`)), timeoutMs)
      const list = this.events.get(method) ?? []
      list.push(params => {
        clearTimeout(timer)
        res(params)
      })
      this.events.set(method, list)
    })
  }

  close() {
    try {
      this.ws?.close()
    } catch {}
  }
}

const PAGED_MEASURE_SCRIPT = `(paperH) => {
  const el = document.querySelector('.markdown-transform-html');
  if (!el) return { error: 'missing .markdown-transform-html' };
  const PAGE_GAP_PX = 16;
  const cs = window.getComputedStyle(el);
  const padTop = Math.max(16, Math.min(64, Number.parseFloat(cs.paddingTop) || 28));
  const padBottom = Math.max(16, Math.min(64, Number.parseFloat(cs.paddingBottom) || 28));
  const safeTop = Math.max(20, Math.min(56, padTop));
  const safeBottom = Math.max(20, Math.min(56, padBottom));
  const stride = paperH + PAGE_GAP_PX;
  const usablePageH = Math.max(240, paperH - safeTop - safeBottom);

  const imgs = Array.from(el.querySelectorAll('img'));
  const brokenImageCount = imgs.filter(img => !img.complete || img.naturalWidth === 0).length;

  // Hard gate: detect any leaked unparsed CVMD 1.0 directives outside <code>/<pre>
  const rawCvmdLeaks = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let tNode;
  while ((tNode = walker.nextNode())) {
    const parentEl = tNode.parentElement;
    if (parentEl && parentEl.closest('code, pre')) continue;
    const txt = tNode.nodeValue || '';
    if (!txt.trim()) continue;
    const checks = [
      /(?:^|\\n)\\s*:::(?:\\s+(?:header|main|cols|headStart|headEnd|mainStart|mainEnd|start|end)\\b|\\s*$)/m,
      /(?:^|\\n)\\s*\\|\\|\\|\\s*(?:\\n|$)/m,
      /\\{\\s*\\d{1,3}[LCRJ](?:\\s+\\d{1,3}[LCRJ])*\\s*\\}/,
      /\\s\\|\\|\\s/,
      /:(?:phone|email|mail|location|github|linkedin|globe|web|wechat|calendar|award|book|briefcase|star|user|graduation|school|building|link|spark):/,
    ];
    for (const re of checks) {
      const hit = txt.match(re);
      if (hit) {
        rawCvmdLeaks.push(hit[0].trim().slice(0, 32));
        if (rawCvmdLeaks.length >= 6) break;
      }
    }
    if (rawCvmdLeaks.length >= 6) break;
  }
  const rawCvmdLeakCount = rawCvmdLeaks.length;

  const collectAtomicBlocks = (root) => {
    const out = [];
    const walk = (parent) => {
      for (const child of Array.from(parent.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.getAttribute('data-cv-avatar') === '1' && child.style.position === 'absolute') continue;
        if (child.getAttribute('data-cv-layer') === 'watermark' || child.getAttribute('data-cv-layer') === 'floating') continue;
        const isBlockMain =
          child.classList.contains('main-layout') &&
          window.getComputedStyle(child).display === 'block';
        if (child.classList.contains('resume-module') || isBlockMain || child.tagName === 'UL' || child.tagName === 'OL' || child.tagName === 'TBODY') {
          walk(child);
        } else {
          out.push(child);
        }
      }
    };
    walk(root);
    return out;
  };

  const getRelBox = (node) => {
    const pr = el.getBoundingClientRect();
    const nr = node.getBoundingClientRect();
    return { top: nr.top - pr.top, bottom: nr.bottom - pr.top };
  };

  const pushToNextSlot = (node, nextSlotTop) => {
    const before = getRelBox(node);
    const delta = Math.ceil(nextSlotTop - before.top);
    if (delta <= 0) return;
    const curMt = Number.parseFloat(window.getComputedStyle(node).marginTop) || 0;
    let appliedMt = Math.round(curMt + delta);
    node.style.marginTop = appliedMt + 'px';
    const after = getRelBox(node);
    if (after.top < nextSlotTop - 1) {
      appliedMt += Math.ceil(nextSlotTop - after.top);
      node.style.marginTop = appliedMt + 'px';
    }
  };

  const blocks = collectAtomicBlocks(el);
  for (let i = 0; i < blocks.length; i++) {
    const node = blocks[i];
    const box = getRelBox(node);
    const elH = box.bottom - box.top;
    if (elH <= 0 || elH >= usablePageH) continue;
    const slot = Math.max(0, Math.floor(Math.max(0, box.top) / stride));
    const slotPrintableBottom = slot * stride + paperH - safeBottom;
    const nextSlotTop = (slot + 1) * stride + safeTop;

    if (box.bottom > slotPrintableBottom + 1) {
      pushToNextSlot(node, nextSlotTop);
      continue;
    }
    if ((node.tagName === 'H2' || node.tagName === 'H3') && i + 1 < blocks.length) {
      const nextBox = getRelBox(blocks[i + 1]);
      const combinedH = nextBox.bottom - box.top;
      if (nextBox.bottom > slotPrintableBottom + 1 && combinedH < usablePageH) {
        pushToNextSlot(node, nextSlotTop);
      }
    }
  }

  // Measure per-page max content bottom & detect any residual orphan headings
  const perPageMaxBottom = new Map();
  let maxBottomAll = 0;
  let orphanHeadingCount = 0;
  const finalBlocks = collectAtomicBlocks(el);
  for (let i = 0; i < finalBlocks.length; i++) {
    const node = finalBlocks[i];
    const box = getRelBox(node);
    if (box.bottom <= box.top) continue;
    if (box.bottom > maxBottomAll) maxBottomAll = box.bottom;
    const slot = Math.max(0, Math.floor(Math.max(0, box.top) / stride));
    const localBottom = box.bottom - slot * stride;
    const prev = perPageMaxBottom.get(slot) || 0;
    if (localBottom > prev) perPageMaxBottom.set(slot, localBottom);

    if ((node.tagName === 'H2' || node.tagName === 'H3') && i + 1 < finalBlocks.length) {
      const nextSlot = Math.max(0, Math.floor(Math.max(0, getRelBox(finalBlocks[i + 1]).top) / stride));
      if (nextSlot > slot) orphanHeadingCount++;
    }
  }

  const pagedCount = Math.max(1, Math.floor(Math.max(0, maxBottomAll + safeBottom - 1) / stride) + 1);
  const pageFillRatios = [];
  for (let p = 0; p < pagedCount; p++) {
    const b = perPageMaxBottom.get(p) || 0;
    const printableBottom = paperH - safeBottom;
    const ratio = printableBottom > 0 ? Math.min(1.2, b / printableBottom) : 0;
    pageFillRatios.push(Number(ratio.toFixed(4)));
  }

  return {
    pagedCount,
    pageFillRatios,
    orphanHeadingCount,
    brokenImageCount,
    rawCvmdLeakCount,
    rawCvmdLeaks,
    paperHeightPx: paperH,
    usablePageH,
    safeTop,
    safeBottom,
  };
}`

export async function withChromeCdp(fn) {
  let activeHtml = '<!doctype html><html><body></body></html>'
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    if (pathname.startsWith('/__render/')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
      res.end(activeHtml)
      return
    }
    const target = resolve(PUBLIC_DIR, pathname.replace(/^\/+/, ''))
    if (!target.startsWith(PUBLIC_DIR) || !existsSync(target)) {
      res.writeHead(404)
      res.end('not found')
      return
    }
    const mime = MIME_MAP[extname(target).toLowerCase()] || 'application/octet-stream'
    res.writeHead(200, { 'content-type': mime })
    res.end(readFileSync(target))
  })

  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const port = server.address().port
  const baseUrl = `http://127.0.0.1:${port}`

  const userDataDir = mkdtempSync(join(tmpdir(), 'cvkit-cdp-'))
  const chromeExe = findChromeBinary()
  const proc = spawn(
    chromeExe,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )

  let cdp = null
  let seq = 0
  try {
    const browserWsUrl = await new Promise((resolveWs, rejectWs) => {
      let buf = ''
      const timer = setTimeout(() => rejectWs(new Error('Chrome DevTools startup timeout')), 15_000)
      proc.stderr.on('data', chunk => {
        buf += chunk.toString('utf8')
        const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/)
        if (m) {
          clearTimeout(timer)
          resolveWs(m[1])
        }
      })
      proc.on('exit', code => {
        clearTimeout(timer)
        rejectWs(new Error(`Chrome exited prematurely (${code})`))
      })
    })

    const debugOrigin = browserWsUrl.replace(/^ws:\/\//, 'http://').replace(/\/devtools\/.*$/, '')
    const targets = await (await fetch(`${debugOrigin}/json/list`)).json()
    const pageTarget = targets.find(t => t.type === 'page') ?? targets[0]
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('No page WebSocket debugger URL found')
    }

    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl)
    await cdp.connect()
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')

    const navigateAndWait = async (html, widthPx, heightPx, dpr = 1) => {
      activeHtml = html
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: widthPx,
        height: heightPx,
        deviceScaleFactor: dpr,
        mobile: false,
      })
      const loadDone = cdp.waitForEvent('Page.loadEventFired', 20_000)
      await cdp.send('Page.navigate', { url: `${baseUrl}/__render/${++seq}` })
      await loadDone
      await cdp.send('Runtime.evaluate', {
        awaitPromise: true,
        expression: `(async () => {
          if (document.fonts && document.fonts.ready) await document.fonts.ready;
          await Promise.all(Array.from(document.images).map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; })));
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        })()`,
      })
    }

    const api = {
      baseUrl,
      async measureHtml({ html, paper = 'a4' }) {
        const dim = PAPER_DIMS[paper] ?? PAPER_DIMS.a4
        await navigateAndWait(html, dim.widthPx, dim.heightPx, 1)
        const pdfRes = await cdp.send('Page.printToPDF', {
          printBackground: true,
          preferCSSPageSize: true,
          marginTop: 0,
          marginBottom: 0,
          marginLeft: 0,
          marginRight: 0,
        })
        const pdfPageCount = countPdfPages(Buffer.from(pdfRes.data, 'base64'))

        const evalRes = await cdp.send('Runtime.evaluate', {
          returnByValue: true,
          expression: `(${PAGED_MEASURE_SCRIPT})(${dim.heightPx})`,
        })
        if (evalRes.exceptionDetails) {
          throw new Error(`PAGED_MEASURE_SCRIPT error: ${evalRes.exceptionDetails.exception?.description || evalRes.exceptionDetails.text}`)
        }
        const val = evalRes.result?.value ?? {}
        return { ...val, pdfPageCount }
      },

      async captureCover({ html, paper = 'a4', outWebpPath, dumpPngPath = null }) {
        const dim = PAPER_DIMS[paper] ?? PAPER_DIMS.a4
        await navigateAndWait(html, dim.widthPx, dim.heightPx, 2)
        const shot = await cdp.send('Page.captureScreenshot', {
          format: 'png',
          clip: { x: 0, y: 0, width: dim.widthPx, height: dim.heightPx, scale: 1 },
        })
        const pngBuf = Buffer.from(shot.data, 'base64')
        const tmpPng = dumpPngPath || join(userDataDir, `shot_${seq}.png`)
        writeFileSync(tmpPng, pngBuf)
        if (outWebpPath) {
          execFileSync(
            'ffmpeg',
            ['-y', '-loglevel', 'error', '-i', tmpPng, '-vf', 'scale=560:-1:flags=lanczos', '-c:v', 'libwebp', '-quality', '86', outWebpPath],
            { timeout: 15_000 },
          )
          const hdr = readFileSync(outWebpPath).subarray(0, 12)
          if (hdr.subarray(0, 4).toString('ascii') !== 'RIFF' || hdr.subarray(8, 12).toString('ascii') !== 'WEBP') {
            throw new Error(`Invalid WebP output: ${outWebpPath}`)
          }
        }
        if (!dumpPngPath) rmSync(tmpPng, { force: true })
      },
    }

    return await fn(api)
  } finally {
    cdp?.close()
    try {
      proc.kill()
    } catch {}
    server.close()
    // Brief delay before cleaning Chrome profile on Windows
    await new Promise(r => setTimeout(r, 150))
    try {
      rmSync(userDataDir, { recursive: true, force: true })
    } catch {}
  }
}

async function loadMthBundle() {
  mkdirSync(resolve(ROOT, '.cache'), { recursive: true })
  const bundlePath = resolve(ROOT, `.cache/mth-bundle-${process.pid}.mjs`)
  const esbuildBin = resolve(ROOT, 'node_modules/.bin/esbuild' + (process.platform === 'win32' ? '.cmd' : ''))
  if (process.platform === 'win32') {
    execFileSync(
      'cmd.exe',
      ['/c', esbuildBin, 'scripts/mth-entry.ts', '--bundle', '--format=esm', `--outfile=${bundlePath}`],
      { cwd: ROOT, stdio: 'pipe' },
    )
  } else {
    execFileSync(
      esbuildBin,
      ['scripts/mth-entry.ts', '--bundle', '--format=esm', `--outfile=${bundlePath}`],
      { cwd: ROOT, stdio: 'pipe' },
    )
  }
  const mod = await import(`${pathToFileURL(bundlePath).href}?v=${Date.now()}`)
  try { rmSync(bundlePath, { force: true }) } catch {}
  return mod
}

function buildTemplateDocumentHtml(spec, seedMd, createResumePaper) {
  const dim = PAPER_DIMS[spec.defaultPaper === 'letter' ? 'letter' : 'a4']
  const { document } = parseHTML('<!doctype html><html><body></body></html>')
  const paper = createResumePaper(seedMd, spec, {}, '', document)
  const paperHtml = paper.outerHTML
  return `<!doctype html><html lang="${spec.lang || 'zh'}"><head><meta charset="utf-8">
<style>*{margin:0;padding:0;box-sizing:border-box}</style>
<link rel="stylesheet" href="/fonts/resume-fonts.css">
<link rel="stylesheet" href="/common.css">
<link rel="stylesheet" href="/css/style_${spec.id}.css">
<style>@page{size:${dim.cssPage} portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.markdown-transform-html{--icon_height:1.3rem;--super-link:#4572e3;margin:0 auto;box-shadow:none}@media print{.markdown-transform-html{padding-bottom:0 !important;min-height:0 !important}.markdown-transform-html h2,.markdown-transform-html h3,.markdown-transform-html .flex-layout{break-after:avoid;page-break-after:avoid}.markdown-transform-html li,.markdown-transform-html tr{break-inside:avoid;page-break-inside:avoid}}</style>
</head><body>${paperHtml}</body></html>`
}

async function runCli() {
  const args = process.argv.slice(2)
  const cmd = args[0]
  if (!cmd) {
    console.error('Usage: node scripts/template-factory.mjs <build-skins|audit-layout|audit-content|render-covers> [--ids=...] [--css-only] [--json] [--dump-png=dir]')
    process.exit(1)
  }

  const idArg = args.find(a => a.startsWith('--ids='))
  const idFilter = idArg ? new Set(idArg.slice('--ids='.length).split(',').map(s => s.trim()).filter(Boolean)) : null
  const cssOnly = args.includes('--css-only')
  const jsonOut = args.includes('--json')
  const dumpPngArg = args.find(a => a.startsWith('--dump-png='))
  const dumpPngDir = dumpPngArg ? resolve(ROOT, dumpPngArg.slice('--dump-png='.length)) : null
  if (dumpPngDir) mkdirSync(dumpPngDir, { recursive: true })

  const { TEMPLATE_MANIFEST } = await import(pathToFileURL(resolve(ROOT, 'scripts/template-manifest.mjs')).href)
  const selected = idFilter ? TEMPLATE_MANIFEST.filter(m => idFilter.has(m.id)) : TEMPLATE_MANIFEST

  if (cmd === 'build-skins') {
    mkdirSync(CSS_DIR, { recursive: true })
    for (const sp of selected) {
      const css = renderSkinCss({
        id: sp.id,
        archetype: sp.archetype,
        accent: sp.primaryBgColor,
        ink: sp.primaryColor,
        muted: sp.mutedColor || '#52525B',
        bodyFont: sp.bodyFont,
        headingFont: sp.headingFont,
        density: sp.density || 'standard',
        lang: sp.lang,
      })
      writeFileSync(join(CSS_DIR, `style_${sp.id}.css`), css, 'utf8')
    }

    if (!cssOnly) {
      const nextCat = {}
      for (const sp of TEMPLATE_MANIFEST) {
        nextCat[sp.id] = {
          name: sp.name,
          nameEn: sp.nameEn,
          ...(sp.nameLocal ? { nameLocal: sp.nameLocal } : {}),
          slug: `cv-${sp.id}`,
          archetype: sp.archetype,
          tier: 'flagship',
          lang: sp.lang,
          region: sp.region,
          scenarioId: sp.scenarioId,
          scenarioGroup: sp.scenarioGroup,
          industry: sp.industry,
          style: sp.style,
          hasPhoto: Boolean(sp.hasPhoto),
          pages: sp.pages,
          ats: sp.ats !== false,
          ...(sp.atsTier ? { atsTier: sp.atsTier } : {}),
          ...(sp.qualityTier ? { qualityTier: sp.qualityTier } : {}),
          defaultPaper: sp.defaultPaper,
          primaryColor: sp.primaryColor,
          primaryBgColor: sp.primaryBgColor,
          font: sp.font,
          lineHeight: sp.lineHeight,
          recommendWeight: sp.recommendWeight,
          tags: sp.tags,
          ...(sp.tagsLocal ? { tagsLocal: sp.tagsLocal } : {}),
          desc: sp.desc,
          ...(sp.descEn ? { descEn: sp.descEn } : {}),
        }
      }
      writeFileSync(CATALOG_PATH, `${JSON.stringify(nextCat, null, 2)}\n`, 'utf8')
      const allIds = TEMPLATE_MANIFEST.map(m => m.id)
      writeFileSync(
        FUNC_CATALOG_PATH,
        `export const TPL_IDS = ${JSON.stringify(allIds)}\nexport const TPL_SET = new Set<string>(TPL_IDS)\n`,
        'utf8',
      )
    }
    console.log(`Built ${selected.length} flagship skins${cssOnly ? ' (css-only)' : ` + catalog (${TEMPLATE_MANIFEST.length})`}.`)
    return
  }

  if (cmd === 'audit-content') {
    const failureMap = new Map()
    const pushFailure = (id, reasons) => {
      const list = failureMap.get(id) ?? []
      list.push(...reasons)
      failureMap.set(id, list)
    }
    const shinglesMap = []
    const seedsMap = new Map()
    for (const sp of selected) {
      const seedFile = join(TPL_DIR, `${sp.id}.json`)
      if (!existsSync(seedFile)) {
        pushFailure(sp.id, ['missing seed file'])
        continue
      }
      const seed = JSON.parse(readFileSync(seedFile, 'utf8'))
      const md = String(seed.content || '')
      seedsMap.set(sp.id, md)
      const purity = checkContentPurity(md, sp.lang, {
        scenarioGroup: sp.scenarioGroup,
        industry: sp.industry,
      })
      if (!purity.ok) pushFailure(sp.id, purity.reasons)
      shinglesMap.push({ id: sp.id, shingles: buildShingles(md, 5) })
    }

    const gateV2 = runContentGateV2(selected, seedsMap)
    for (const gf of gateV2.failures) {
      pushFailure(gf.id, gf.reasons.map(r => `[gate-v2] ${r}`))
    }

    const failures = Array.from(failureMap.entries()).map(([id, reasons]) => ({ id, reasons }))

    // Pairwise n-gram duplicate check across selected seeds
    const dupPairs = []
    for (let i = 0; i < shinglesMap.length; i++) {
      for (let j = i + 1; j < shinglesMap.length; j++) {
        const sim = computeNgramSimilarity(shinglesMap[i].shingles, shinglesMap[j].shingles)
        if (sim >= 0.25) {
          dupPairs.push({ a: shinglesMap[i].id, b: shinglesMap[j].id, sim: Number(sim.toFixed(3)) })
        }
      }
    }

    const summary = {
      total: selected.length,
      passed: selected.length - failures.length,
      failures,
      gateV2: { passed: gateV2.passed, total: gateV2.total, failedCount: gateV2.failures.length },
      dupPairs,
    }
    if (jsonOut) console.log(JSON.stringify(summary, null, 2))
    else {
      console.log(`audit-content: ${summary.passed}/${summary.total} passed (gate-v2 failed=${gateV2.failures.length}), dupPairs=${dupPairs.length}`)
      for (const f of failures) console.log(`  FAIL ${f.id}: ${f.reasons.join('; ')}`)
      for (const d of dupPairs.slice(0, 20)) console.log(`  DUP  ${d.a} <-> ${d.b} (sim=${d.sim})`)
    }
    if (failures.length > 0 || dupPairs.length > 0) process.exit(1)
    return
  }

  if (cmd === 'audit-layout' || cmd === 'render-covers') {
    const { createResumePaper } = await loadMthBundle()
    mkdirSync(COVER_DIR, { recursive: true })
    const results = []
    await withChromeCdp(async cdp => {
      for (const sp of selected) {
        const seedFile = join(TPL_DIR, `${sp.id}.json`)
        if (!existsSync(seedFile)) {
          results.push({ id: sp.id, ok: false, reasons: ['missing seed file'] })
          continue
        }
        const seed = JSON.parse(readFileSync(seedFile, 'utf8'))
        const html = buildTemplateDocumentHtml(sp, seed.content || '', createResumePaper)
        if (cmd === 'audit-layout') {
          const m = await cdp.measureHtml({ html, paper: sp.defaultPaper })
          const verdict = evaluateLayoutMetrics(m, sp.pages)
          results.push({ id: sp.id, targetPages: sp.pages, ...m, ...verdict })
        } else {
          const outWebp = join(COVER_DIR, `cv-${sp.id.replace(/_/g, '-')}.webp`)
          const dumpPng = dumpPngDir ? join(dumpPngDir, `${sp.id}.png`) : null
          await cdp.captureCover({ html, paper: sp.defaultPaper, outWebpPath: outWebp, dumpPngPath: dumpPng })
          results.push({ id: sp.id, ok: true, cover: outWebp })
        }
      }
    })

    const failed = results.filter(r => !r.ok)
    if (jsonOut) console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed, results }, null, 2))
    else {
      console.log(`${cmd}: ${results.length - failed.length}/${results.length} passed`)
      for (const r of failed) {
        console.log(`  FAIL ${r.id} (p=${r.targetPages}, paged=${r.pagedCount}, pdf=${r.pdfPageCount}, fills=${JSON.stringify(r.pageFillRatios)}): ${r.reasons.join('; ')}`)
      }
    }
    if (failed.length > 0) process.exit(1)
    return
  }

  throw new Error(`Unknown command: ${cmd}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli().catch(err => {
    console.error(err)
    process.exit(1)
  })
}
