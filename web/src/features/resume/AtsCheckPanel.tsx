// 内置实时 ATS 纯文本体检与 JD 关键词匹配雷达面板（Figma Studio UI3 扁平零阴影 · 零 AI 额度消耗）
import { useMemo, useState } from 'react'
import { useFeedback } from '../../components/Feedback'
import { fmtEditor, getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { Badge, Button, Icon } from '../../design-system'
import { analyzeResumeAts, extractPortalCopyBlocks, type AtsCheckItem } from './atsAnalyzer'
import type { PaperSize } from './renderContract'

function localizeAtsCheck(chk: AtsCheckItem, locale: string): { label: string; detail: string } {
  if (locale === 'zh' || locale === 'zh-TW') return { label: chk.labelZh, detail: chk.detailZh }
  const countMatch = /\((\d+)/.exec(chk.labelEn)
  const n = countMatch ? countMatch[1] : ''
  if (locale === 'ja') {
    if (chk.id === 'contact-info')
      return chk.status === 'pass'
        ? { label: '連絡先を正常に解析可能', detail: 'メール・電話番号をATSが自動認識できます。' }
        : { label: 'メールアドレスが未検出', detail: 'ATS登録のためメールアドレスを明記してください。' }
    if (chk.id === 'sections')
      return chk.status === 'pass'
        ? { label: `明確なセクション構成 (${n}個の見出し)`, detail: '標準見出しにより職務経歴・スキルを正確に分割できます。' }
        : { label: '標準見出し（##）が不足', detail: '## 職務経歴・## 学歴・## スキル の構成を推奨します。' }
    if (chk.id === 'quantified-metrics')
      return chk.status === 'pass'
        ? { label: `定量的な実績が充実 (${n || '3+'}件)`, detail: '数値による成果は書類選考の通過率を高めます。' }
        : { label: `定量データが不足 (${n || '0'}件)`, detail: '割合・規模・改善幅など3件以上の数値を記載してください。' }
    if (chk.id === 'length-density')
      return chk.status === 'pass'
        ? { label: `適切な情報量 (${n}語/文字)`, detail: '採用担当者が短時間で把握しやすいボリュームです。' }
        : { label: `情報量の調整を推奨 (${n})`, detail: '要点を簡潔にまとめ、重要な実績を際立たせてください。' }
    if (chk.id === 'photo-compliance')
      return chk.status === 'pass'
        ? { label: 'レイアウト規格に適合', detail: 'ATS解析を妨げる要素は検出されていません。' }
        : { label: 'US Letterで顔写真を検出', detail: '北米・英国向けは「顔写真非表示（ATSブラインド）」を推奨します。' }
    if (chk.id === 'page-fit')
      return chk.status === 'pass'
        ? { label: `ページ収まり良好 (${n || '1'}ページ)`, detail: '余白崩れや孤立行のない綺麗な改ページです。' }
        : { label: 'ページ超過または末尾はみ出し', detail: '余白・行間を調整して目標ページ数に収めてください。' }
  }
  if (locale === 'ko') {
    if (chk.id === 'contact-info')
      return chk.status === 'pass'
        ? { label: '연락처 자동 인식 가능', detail: '이메일·전화번호가 ATS 파서에 정상 인식됩니다.' }
        : { label: '표준 이메일 주소 누락', detail: 'ATS 후보자 등록을 위해 이메일 주소를 추가하세요.' }
    if (chk.id === 'sections')
      return chk.status === 'pass'
        ? { label: `명확한 섹션 구조 (${n}개 항목)`, detail: '표준 제목 구조로 경력·기술 섹션을 정확히 분류합니다.' }
        : { label: '표준 섹션 제목(##) 부족', detail: '## 경력, ## 학력, ## 보유 기술 구조를 권장합니다.' }
    if (chk.id === 'quantified-metrics')
      return chk.status === 'pass'
        ? { label: `정량 성과 지표 충분 (${n || '3+'}건)`, detail: '수치 기반 성과가 서류 통과율을 크게 높입니다.' }
        : { label: `정량 성과 지표 부족 (${n || '0'}건)`, detail: '비율·규모·개선 수치를 3건 이상 포함하세요.' }
    if (chk.id === 'length-density')
      return chk.status === 'pass'
        ? { label: `적절한 분량과 밀도 (${n})`, detail: '채용 담당자가 빠르게 스캔하기 좋은 길이입니다.' }
        : { label: `분량 조정 권장 (${n})`, detail: '핵심 성과 중심으로 항목을 다듬어 보세요.' }
    if (chk.id === 'photo-compliance')
      return chk.status === 'pass'
        ? { label: '용지·사진 규정 준수', detail: 'ATS 텍스트 추출을 방해하는 요소가 없습니다.' }
        : { label: 'US Letter에서 사진 감지됨', detail: '북미·영국 지원 시 사진 숨김(ATS 블라인드) 모드를 권장합니다.' }
    if (chk.id === 'page-fit')
      return chk.status === 'pass'
        ? { label: `페이지 맞춤 완료 (${n || '1'}페이지)`, detail: '불필요한 꼬리 넘침 없이 깔끔하게 배치되었습니다.' }
        : { label: '페이지 초과 또는 끝줄 넘침', detail: '자동 맞춤으로 목표 페이지에 깔끔하게 맞춰 보세요.' }
  }
  if (locale === 'de') {
    if (chk.id === 'contact-info')
      return chk.status === 'pass'
        ? { label: 'Kontaktdaten maschinenlesbar', detail: 'E-Mail und Telefon werden von ATS-Systemen sauber erkannt.' }
        : { label: 'E-Mail-Adresse fehlt', detail: 'Bitte gültige E-Mail für ATS-Zuordnung ergänzen.' }
    if (chk.id === 'sections')
      return chk.status === 'pass'
        ? { label: `Klare Abschnittshierarchie (${n} Rubriken)`, detail: 'Standard-Überschriften ermöglichen exakte ATS-Segmentierung.' }
        : { label: 'Standard-Überschriften (##) fehlen', detail: 'Nutzen Sie ## Berufserfahrung, ## Studium und ## Kenntnisse.' }
    if (chk.id === 'quantified-metrics')
      return chk.status === 'pass'
        ? { label: `${n || '3+'} messbare Kennzahlen erkannt`, detail: 'Quantifizierte Erfolge steigern die Einladungsquote deutlich.' }
        : { label: `Wenige Kennzahlen (${n || '0'} gefunden)`, detail: 'Ergänzen Sie Prozentwerte, Einsparungen oder Skalierung (Ziel: 3+).' }
    if (chk.id === 'length-density')
      return chk.status === 'pass'
        ? { label: `Ausgewogener Umfang (${n} Wörter)`, detail: 'Optimale Informationsdichte für den Recruiter-Scan.' }
        : { label: `Umfang prüfen (${n})`, detail: 'Fokussieren Sie sich auf die wirkungsvollsten Stationen.' }
    if (chk.id === 'photo-compliance')
      return chk.status === 'pass'
        ? { label: 'Layout entspricht den Vorgaben', detail: 'Keine problematischen Elemente für Text-Parser gefunden.' }
        : { label: 'Foto auf US-Letter erkannt', detail: 'Für US/UK-Bewerbungen empfiehlt sich „Ohne Foto (ATS)“.' }
    if (chk.id === 'page-fit')
      return chk.status === 'pass'
        ? { label: `Seitenumbruch sauber (${n || '1'} S.)`, detail: 'Kein ungewollter Überlauf auf eine leere Folgeseite.' }
        : { label: 'Seitenüberlauf erkannt', detail: 'Nutzen Sie „Auto-Anpassen“ oder kürzen Sie einzelne Punkte.' }
  }
  if (locale === 'fr') {
    if (chk.id === 'contact-info')
      return chk.status === 'pass'
        ? { label: 'Coordonnées lisibles par ATS', detail: 'E-mail et téléphone extraits proprement pour les recruteurs.' }
        : { label: 'Adresse e-mail manquante', detail: 'Ajoutez un e-mail valide pour l’indexation ATS.' }
    if (chk.id === 'sections')
      return chk.status === 'pass'
        ? { label: `Structure claire (${n} rubriques)`, detail: 'Les titres standards facilitent le découpage automatique.' }
        : { label: 'Titres de rubriques (##) manquants', detail: 'Utilisez ## Expériences, ## Formation et ## Compétences.' }
    if (chk.id === 'quantified-metrics')
      return chk.status === 'pass'
        ? { label: `${n || '3+'} résultats chiffrés détectés`, detail: 'Les indicateurs chiffrés renforcent fortement l’impact du CV.' }
        : { label: `Peu de chiffres (${n || '0'} trouvé)`, detail: 'Ajoutez pourcentages, volumes ou gains mesurables (objectif : 3+).' }
    if (chk.id === 'length-density')
      return chk.status === 'pass'
        ? { label: `Longueur équilibrée (${n} mots)`, detail: 'Densité idéale pour une lecture rapide en 6 secondes.' }
        : { label: `Densité à ajuster (${n})`, detail: 'Synthétisez les points secondaires pour plus de clarté.' }
    if (chk.id === 'photo-compliance')
      return chk.status === 'pass'
        ? { label: 'Format conforme aux normes', detail: 'Aucun élément visuel ne perturbe la lecture ATS.' }
        : { label: 'Photo détectée sur format US Letter', detail: 'Activez « Sans photo (ATS) » pour les candidatures US/UK.' }
    if (chk.id === 'page-fit')
      return chk.status === 'pass'
        ? { label: `Pagination maîtrisée (${n || '1'} p.)`, detail: 'Mise en page nette sans ligne orpheline en fin de page.' }
        : { label: 'Débordement de page détecté', detail: 'Utilisez l’ajustement auto ou condensez 1–2 lignes.' }
  }
  return { label: chk.labelEn, detail: chk.detailEn }
}

export default function AtsCheckPanel({
  md,
  pageCount,
  contentHeightPx,
  overflowPx,
  targetPages,
  paperSize,
  hasPhoto,
  atsBlind,
  onEnableAtsBlind,
  jdText: controlledJd,
  onJdChange,
  onAskAi,
}: {
  md: string
  pageCount?: number
  contentHeightPx?: number
  overflowPx?: number
  targetPages?: number | null
  paperSize: PaperSize
  hasPhoto: boolean
  atsBlind: boolean
  onEnableAtsBlind?: () => void
  jdText?: string
  onJdChange?: (jd: string) => void
  onAskAi?: (prompt: string) => void
}) {
  const { locale, t } = useI18n()
  const { toast } = useFeedback()
  const ec = getEditorCopy(locale)
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const [localJd, setLocalJd] = useState('')
  const jdText = controlledJd !== undefined ? controlledJd : localJd
  const setJdText = (next: string) => {
    if (onJdChange) onJdChange(next)
    else setLocalJd(next)
  }
  const [showPlainText, setShowPlainText] = useState(false)
  const [showPortalCopier, setShowPortalCopier] = useState(false)
  const [copiedBlockId, setCopiedBlockId] = useState<string | null>(null)
  const portalBlocks = useMemo(() => extractPortalCopyBlocks(md), [md])

  const copyPortalText = (id: string, label: string, text: string) => {
    if (!text) return
    void navigator.clipboard?.writeText(text).then(
      () => {
        setCopiedBlockId(id)
        toast(isZh ? `已复制「${label}」纯文本，可直接粘贴至网申表单` : `Copied plain text for "${label}"`, 'success')
        setTimeout(() => setCopiedBlockId(cur => (cur === id ? null : cur)), 1800)
      },
      () => toast(isZh ? '复制失败，请手动选中复制' : 'Copy failed', 'error'),
    )
  }

  const report = useMemo(
    () =>
      analyzeResumeAts(md, {
        jd: jdText,
        pageCount,
        contentHeightPx,
        overflowPx,
        targetPages,
        paperSize,
        hasPhoto,
        atsBlind,
      }),
    [md, jdText, pageCount, contentHeightPx, overflowPx, targetPages, paperSize, hasPhoto, atsBlind],
  )

  const scoreTone =
    report.score >= 85
      ? 'text-[var(--status-success-fg)]'
      : report.score >= 65
        ? 'text-[var(--accent-fg)]'
        : 'text-[var(--status-danger-fg)]'

  const scoreBarColor =
    report.score >= 85
      ? 'var(--status-success-fg)'
      : report.score >= 65
        ? 'var(--action-primary-bg)'
        : 'var(--status-danger-solid)'

  return (
    <div className="divide-y divide-[var(--border-default)] text-xs">
      {/* 1. 评分与基础指标 */}
      <div className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.scoreTitle')}</span>
          <span className={`font-studio-mono text-[15px] font-bold ${scoreTone}`}>{report.score}/100</span>
        </div>

        <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{ width: `${report.score}%`, backgroundColor: scoreBarColor }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-[var(--radius-lg)] bg-[var(--surface-sky)]">
            <div className="text-[10.5px] text-[var(--ink-muted)]">{t('ats.metricsCount')}</div>
            <div className="font-studio-mono text-[13px] font-semibold text-[var(--ink-primary)] mt-0.5">
              {report.metricsCount}
            </div>
          </div>
          <div className="p-2.5 rounded-[var(--radius-lg)] bg-[var(--surface-sky)]">
            <div className="text-[10.5px] text-[var(--ink-muted)]">{t('ats.wordCount')}</div>
            <div className="font-studio-mono text-[13px] font-semibold text-[var(--ink-primary)] mt-0.5">
              {report.wordCount}
            </div>
          </div>
        </div>

        {onAskAi && (report.score < 90 || report.checks.some(c => c.status !== 'pass')) && (
          <Button
            variant="accent"
            size="sm"
            icon="sparkles"
            className="w-full"
            onClick={() => {
              const issues = report.checks
                .filter(c => c.status !== 'pass')
                .map(c => (isZh ? `${c.labelZh}（${c.detailZh}）` : `${c.labelEn} (${c.detailEn})`))
                .join(isZh ? '；' : '; ')
              onAskAi(
                isZh
                  ? `当前 ATS 体检评分 ${report.score}/100（量化指标 ${report.metricsCount} 处）。待优化项：${
                      issues || '进一步提升量化表达与核心成果密度'
                    }。请直接动手修改简历解决这些问题，改完后执行 ATS 复检并汇报提升幅度。`
                  : `Current ATS score is ${report.score}/100 (${report.metricsCount} quantified metrics). Items to improve: ${
                      issues || 'increase quantified impact and concise XYZ wording'
                    }. Directly edit the resume to fix these issues, then re-run run_ats_audit and report the improvement.`,
              )
            }}
          >
            {ec.ats.fixWithAi}
          </Button>
        )}
      </div>

      {/* 2. 结构与合规检查清单 */}
      <div className="p-3 space-y-2">
        <div className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.checksTitle')}</div>
        <div className="space-y-1.5">
          {report.checks.map(chk => {
            const dotClass =
              chk.status === 'pass'
                ? 'bg-[var(--status-success-fg)]'
                : chk.status === 'warn'
                  ? 'bg-[var(--status-warning-fg)]'
                  : 'bg-[var(--status-danger-solid)]'
            return (
              <div
                key={chk.id}
                className="p-2.5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] space-y-1"
              >
                <div className="flex items-start gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${dotClass}`} />
                  <div className="min-w-0 flex-1">
                    {(() => {
                      const loc = localizeAtsCheck(chk, locale)
                      return (
                        <>
                          <div className="text-[11px] font-medium text-[var(--ink-primary)] leading-snug">
                            {loc.label}
                          </div>
                          <div className="text-[10px] text-[var(--ink-muted)] leading-relaxed mt-0.5">
                            {loc.detail}
                          </div>
                        </>
                      )
                    })()}
                  </div>
                </div>
                {chk.id === 'photo-compliance' && chk.status === 'warn' && onEnableAtsBlind && (
                  <Button variant="secondary" size="sm" className="w-full mt-1" onClick={onEnableAtsBlind}>
                    {t('inspector.atsBlindTitle')}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. 目标 JD 关键词匹配雷达（本地实时、0 AI 消耗） */}
      <div className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.jdTitle')}</span>
          {report.jdMatch && (
            <Badge
              tone={report.jdMatch.percent >= 70 ? 'success' : report.jdMatch.percent >= 40 ? 'accent' : 'warning'}
              className="font-studio-mono"
            >
              {report.jdMatch.percent}%
            </Badge>
          )}
        </div>

        <textarea
          aria-label={t('ats.jdTitle')}
          rows={4}
          value={jdText}
          onChange={e => setJdText(e.target.value)}
          placeholder={t('ats.jdPlaceholder')}
          className="w-full p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[11px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-y outline-none transition-colors"
        />

        {report.jdMatch && (
          <div className="space-y-2">
            {report.jdMatch.matched.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10.5px] font-medium text-[var(--status-success-fg)]">
                  {t('ats.jdMatched', { count: report.jdMatch.matched.length })}
                </div>
                <div className="flex flex-wrap gap-1">
                  {report.jdMatch.matched.map(kw => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] font-studio-mono text-[10px]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {report.jdMatch.missing.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10.5px] font-medium text-[var(--status-warning-fg)]">
                  {t('ats.jdMissing', { count: report.jdMatch.missing.length })}
                </div>
                <div className="flex flex-wrap gap-1">
                  {report.jdMatch.missing.map(kw => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] font-studio-mono text-[10px]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
                {onAskAi && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon="sparkles"
                    className="w-full mt-1.5"
                    onClick={() =>
                      onAskAi(
                        isZh
                          ? `对照我粘贴的目标岗位 JD，当前关键词命中率 ${report.jdMatch?.percent ?? 0}%，缺失关键词包括：${report.jdMatch?.missing
                              .slice(0, 12)
                              .join('、')}。请结合我的真实经历自然融入相关关键词、强化匹配表述（严禁捏造未做过的经历），改完后执行 ATS 复检汇报新命中率。`
                          : `Against my pasted target JD, current keyword match is ${report.jdMatch?.percent ?? 0}%. Missing keywords: ${report.jdMatch?.missing
                              .slice(0, 12)
                              .join(', ')}. Naturally weave genuinely relevant keywords into my real experience (never fabricate facts), then run run_ats_audit and report the updated match rate.`,
                      )
                    }
                  >
                    {fmtEditor(ec.ats.weaveKeywordsBtn, { count: report.jdMatch.missing.length })}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. 网申一键分块复制（零 Markdown 符号污染，适配校招网申与 Workday/Greenhouse） */}
      <div className="p-3 space-y-2">
        <button
          type="button"
          aria-expanded={showPortalCopier}
          onClick={() => setShowPortalCopier(v => !v)}
          className="w-full flex items-center justify-between text-left cursor-pointer"
        >
          <div>
            <div className="text-[11px] font-semibold text-[var(--ink-primary)]">
              {isZh ? '网申一键分块复制' : 'Portal Quick-Copy Fields'}
            </div>
            <div className="text-[10px] text-[var(--ink-muted)]">
              {isZh
                ? '剥离排版符号，一键粘贴到招聘官网 / Workday'
                : 'Clean plain-text blocks ready for Workday & Greenhouse'}
            </div>
          </div>
          <Icon
            name={showPortalCopier ? 'chevron-down' : 'chevron-right'}
            size={13}
            className="text-[var(--ink-muted)] shrink-0"
          />
        </button>

        {showPortalCopier && (
          <div className="space-y-2 pt-0.5">
            {portalBlocks.filter(b => b.kind === 'contact').length > 0 && (
              <div className="flex flex-wrap gap-1">
                {portalBlocks
                  .filter(b => b.kind === 'contact')
                  .map(b => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => copyPortalText(b.id, b.label, b.text)}
                      className="inline-flex items-center gap-1 h-6 px-2 rounded-full border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[10.5px] text-[var(--ink-primary)] cursor-pointer transition-colors"
                    >
                      <Icon name={copiedBlockId === b.id ? 'check' : 'copy'} size={10.5} />
                      <span className="max-w-[140px] truncate">{b.text}</span>
                    </button>
                  ))}
              </div>
            )}

            <div className="space-y-1.5">
              {portalBlocks
                .filter(b => b.kind === 'section')
                .map(b => (
                  <div
                    key={b.id}
                    className="p-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-medium text-[var(--ink-primary)] truncate">{b.label}</div>
                      <div className="text-[10px] text-[var(--ink-muted)] truncate">{b.text.slice(0, 72)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyPortalText(b.id, b.label, b.text)}
                      className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--ink-secondary)] cursor-pointer shrink-0 transition-colors"
                    >
                      <Icon name={copiedBlockId === b.id ? 'check' : 'copy'} size={11} />
                      <span>{copiedBlockId === b.id ? (isZh ? '已复制' : 'Copied') : isZh ? '复制' : 'Copy'}</span>
                    </button>
                  </div>
                ))}
            </div>

            {report.plainText && (
              <Button
                variant="secondary"
                size="sm"
                icon={copiedBlockId === 'all' ? 'check' : 'copy'}
                className="w-full"
                onClick={() =>
                  copyPortalText('all', isZh ? '整份纯文本简历' : 'Full plain-text resume', report.plainText)
                }
              >
                {copiedBlockId === 'all'
                  ? isZh
                    ? '已复制整份纯文本'
                    : 'Copied Full Plain Text'
                  : isZh
                    ? '一键复制整份纯文本'
                    : 'Copy Full Plain Text'}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* 5. ATS 纯文本线性提取视图 */}
      <div className="p-3 space-y-2">
        <button
          type="button"
          onClick={() => setShowPlainText(v => !v)}
          className="w-full flex items-center justify-between text-left cursor-pointer"
        >
          <div>
            <div className="text-[11px] font-semibold text-[var(--ink-primary)]">{t('ats.plainTextTitle')}</div>
            <div className="text-[10px] text-[var(--ink-muted)]">{t('ats.plainTextHint')}</div>
          </div>
          <Icon
            name={showPlainText ? 'chevron-down' : 'chevron-right'}
            size={13}
            className="text-[var(--ink-muted)] shrink-0"
          />
        </button>

        {showPlainText && (
          <pre className="max-h-56 overflow-auto p-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] font-studio-mono text-[10px] leading-[1.55] text-[var(--ink-secondary)] whitespace-pre-wrap break-words">
            {report.plainText || '—'}
          </pre>
        )}
      </div>
    </div>
  )
}
