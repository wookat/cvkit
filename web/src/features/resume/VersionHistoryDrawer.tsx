// 简历版本快照抽屉（Word 风格撤回 / 回放时间轴 + 自动演变回放 + 实时画布预览与差异对比）
import { useEffect, useMemo, useState } from 'react'
import type { ResumeVersion } from '../../../../shared/types'
import { getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { Badge, Button, Drawer, EmptyState, Icon } from '../../design-system'

function summarizeSnapshot(md: string | undefined, fallback: string | undefined, isZh: boolean): string {
  const src = String(md || '').trim()
  if (!src) {
    const cleanFb = String(fallback || '')
      .replace(/:::[^\n]*/g, ' ')
      .replace(/\|\|\|/g, ' ')
      .replace(/\{[^}]+\}/g, ' ')
      .replace(/[*#`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    return cleanFb || (isZh ? '（空白快照）' : '(Empty snapshot)')
  }
  const lines = src.split('\n').map(l => l.trim()).filter(Boolean)
  const h1 = lines.find(l => /^#\s+/.test(l))?.replace(/^#+\s+/, '').replace(/[*`]/g, '').trim()
  const sections = lines
    .filter(l => /^##\s+/.test(l))
    .map(l =>
      l
        .replace(/^##\s+/, '')
        .replace(/:[a-z0-9_]+:/gi, '')
        .replace(/icon:\w+/gi, '')
        .replace(/[*`]/g, '')
        .trim(),
    )
    .filter(Boolean)
    .slice(0, 4)
  const contentLines = lines.filter(l => !/^:::/i.test(l) && l !== '|||').length
  const parts: string[] = []
  if (h1) parts.push(h1)
  if (sections.length) parts.push(sections.join(' / '))
  parts.push(isZh ? `${contentLines} 行` : `${contentLines} lines`)
  return parts.join(' · ')
}

function computeLineDiffStats(baseMd: string, snapMd?: string): { added: number; removed: number } | null {
  if (typeof snapMd !== 'string') return null
  const curLines = new Set(baseMd.split('\n').map(l => l.trim()).filter(Boolean))
  const snapLines = new Set(snapMd.split('\n').map(l => l.trim()).filter(Boolean))
  let added = 0
  let removed = 0
  for (const l of snapLines) {
    if (!curLines.has(l)) added += 1
  }
  for (const l of curLines) {
    if (!snapLines.has(l)) removed += 1
  }
  return { added, removed }
}

export default function VersionHistoryDrawer({
  open,
  rid,
  currentMd,
  versions,
  previewVersionId,
  onPreviewVersion,
  onSaveSnapshot,
  onRestore,
  onClose,
}: {
  open: boolean
  rid?: string
  currentMd: string
  versions: ResumeVersion[]
  previewVersionId: string | null
  onPreviewVersion: (v: ResumeVersion | null) => void
  onSaveSnapshot?: () => Promise<void>
  onRestore: (vid: string) => void
  onClose: () => void
}) {
  const { locale } = useI18n()
  const ec = getEditorCopy(locale)
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const [playing, setPlaying] = useState(false)
  const [savingSnap, setSavingSnap] = useState(false)

  // versions 按时间倒序（index 0 为最近一次快照，length-1 为最早快照）；previewIdx === -1 代表「当前正在编辑的草稿」
  const previewIdx = useMemo(
    () => (previewVersionId ? versions.findIndex(v => v.id === previewVersionId) : -1),
    [versions, previewVersionId],
  )
  const activeVersion = previewIdx >= 0 ? versions[previewIdx] : null

  const canStepOlder = versions.length > 0 && previewIdx < versions.length - 1
  const canStepNewer = previewIdx >= 0

  const stepOlder = () => {
    setPlaying(false)
    if (!canStepOlder) return
    const nextIdx = previewIdx < 0 ? 0 : previewIdx + 1
    const target = versions[nextIdx]
    if (target) onPreviewVersion(target)
  }

  const stepNewer = () => {
    setPlaying(false)
    if (!canStepNewer) return
    if (previewIdx === 0) {
      onPreviewVersion(null)
    } else {
      const target = versions[previewIdx - 1]
      onPreviewVersion(target ?? null)
    }
  }

  const togglePlayback = () => {
    if (versions.length === 0) return
    if (playing) {
      setPlaying(false)
      return
    }
    // 从最早快照（或当前预览位置）沿时间线向最新稿逐帧自动回放
    if (previewIdx <= 0) {
      onPreviewVersion(versions[versions.length - 1])
    }
    setPlaying(true)
  }

  useEffect(() => {
    if (!open || !playing) return
    const timer = setTimeout(() => {
      if (previewIdx > 0) {
        onPreviewVersion(versions[previewIdx - 1])
      } else {
        onPreviewVersion(null)
        setPlaying(false)
      }
    }, 1150)
    return () => clearTimeout(timer)
  }, [open, playing, previewIdx, versions, onPreviewVersion])

  useEffect(() => {
    if (!open) {
      setPlaying(false)
    }
  }, [open])

  const handleClose = () => {
    setPlaying(false)
    onPreviewVersion(null)
    onClose()
  }

  const handleManualSnapshot = async () => {
    if (!onSaveSnapshot || savingSnap) return
    setSavingSnap(true)
    try {
      await onSaveSnapshot()
    } finally {
      setSavingSnap(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      title={ec.modals.historyTitle}
      description={isLocalId(rid) ? ec.modals.historyDescLocal : ec.modals.historyDescCloud}
      side="right"
      widthClass="w-full max-w-[440px]"
    >
      <div className="space-y-3">
        {/* Word 风格版本时间轴控制条：撤回上一版 / 回放下一版 / 自动回放 / 立即保存快照 */}
        <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5">
              <Icon name="history" size={14} className="text-[var(--accent-fg)]" />
              <span>{isZh ? '时间轴控制台' : 'Timeline Controls'}</span>
            </span>
            {onSaveSnapshot && (
              <Button
                variant="secondary"
                size="sm"
                icon="plus"
                loading={savingSnap}
                onClick={() => void handleManualSnapshot()}
              >
                {isZh ? '立即保存快照' : 'Save Snapshot'}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              icon="skip-back"
              disabled={!canStepOlder}
              title={isZh ? '撤回到更早的一个版本快照在画布上预览' : 'Preview older snapshot on canvas'}
              onClick={stepOlder}
            >
              {isZh ? '撤回上一版' : 'Older'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              iconRight="skip-forward"
              disabled={!canStepNewer}
              title={isZh ? '向前查看更新的版本直至当前编辑稿' : 'Preview newer snapshot'}
              onClick={stepNewer}
            >
              {isZh ? '回放下一版' : 'Newer'}
            </Button>
            <Button
              variant={playing ? 'primary' : 'accent'}
              size="sm"
              icon={playing ? 'pause' : 'play'}
              disabled={versions.length === 0}
              title={isZh ? '按时间从早到晚在画布上自动逐版回放演变过程' : 'Auto-play version timeline on canvas'}
              onClick={togglePlayback}
            >
              {playing ? (isZh ? '暂停回放' : 'Pause') : isZh ? '自动回放' : 'Replay'}
            </Button>
          </div>

          {activeVersion && (
            <div className="pt-1.5 border-t border-[var(--border-default)] flex items-center justify-between gap-2 flex-wrap">
              <div className="text-[11px] text-[var(--accent-fg)] font-medium">
                {isZh
                  ? `正在画布预览：第 ${versions.length - previewIdx} / ${versions.length} 版 · ${new Date(activeVersion.createdAt).toLocaleTimeString()}`
                  : `Previewing #${versions.length - previewIdx}/${versions.length} · ${new Date(activeVersion.createdAt).toLocaleTimeString()}`}
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPlaying(false)
                    onPreviewVersion(null)
                  }}
                >
                  {isZh ? '返回当前稿' : 'Back to Current'}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setPlaying(false)
                    onRestore(activeVersion.id)
                  }}
                >
                  {isZh ? '应用此版本' : 'Restore'}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* 当前编辑稿锚点 */}
        <div
          className={`rounded-[var(--radius-xl)] border p-3.5 flex items-center justify-between gap-2 transition-colors ${
            previewIdx < 0
              ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]'
              : 'border-[var(--border-default)] bg-[var(--surface-card)]'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                {isZh ? '当前正在编辑的草稿' : 'Current Working Draft'}
              </span>
              {previewIdx < 0 && <Badge tone="accent">{isZh ? '当前显示' : 'Active'}</Badge>}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] truncate">
              {summarizeSnapshot(currentMd, undefined, isZh)}
            </p>
          </div>
          {previewIdx >= 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setPlaying(false)
                onPreviewVersion(null)
              }}
            >
              {isZh ? '回到当前' : 'Current'}
            </Button>
          )}
        </div>

        {versions.length === 0 ? (
          <EmptyState
            icon="history"
            title={isZh ? '暂无历史快照' : 'No snapshots yet'}
            description={
              isZh
                ? '点击上方「立即保存快照」，或正常编辑保存 / AI 改稿后会自动留档，随时可撤回与回放。'
                : 'Click "Save Snapshot" above, or snapshots will be captured automatically when saving or applying AI edits.'
            }
          />
        ) : (
          <div className="space-y-2">
            {versions.map((v, idx) => {
              const isSelected = previewVersionId === v.id
              const versionNo = versions.length - idx
              const diff = computeLineDiffStats(currentMd, v.contentMd)
              return (
                <div
                  key={v.id}
                  className={`rounded-[var(--radius-xl)] border p-3.5 flex items-start justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-[var(--brand-ring)] bg-[var(--surface-sky)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 space-y-1 text-left cursor-pointer bg-transparent border-0 p-0"
                    onClick={() => {
                      setPlaying(false)
                      onPreviewVersion(isSelected ? null : v)
                    }}
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-studio-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-default)] text-[var(--ink-secondary)]">
                        #{versionNo}
                      </span>
                      <span className="text-xs font-medium text-[var(--ink-primary)]">
                        {new Date(v.createdAt).toLocaleString()}
                      </span>
                      {diff && (diff.added > 0 || diff.removed > 0) && (
                        <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                          <span className="text-[var(--status-success-fg)]">+{diff.added}</span>{' '}
                          <span className="text-[var(--status-danger-fg)]">-{diff.removed}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
                      {summarizeSnapshot(v.contentMd, v.preview, isZh)}
                    </p>
                  </button>
                  <div className="flex flex-col gap-1 shrink-0">
                    <Button
                      variant={isSelected ? 'accent' : 'ghost'}
                      size="sm"
                      onClick={() => {
                        setPlaying(false)
                        onPreviewVersion(isSelected ? null : v)
                      }}
                    >
                      {isSelected ? (isZh ? '预览中' : 'Viewing') : isZh ? '预览' : 'Preview'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setPlaying(false)
                        onRestore(v.id)
                      }}
                    >
                      {isZh ? '恢复' : 'Restore'}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Drawer>
  )
}
