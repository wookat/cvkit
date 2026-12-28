// 简历版本快照抽屉（Word 风格撤回 / 回放时间轴 + 自动演变回放 + 实时画布预览与差异对比）
import { useEffect, useMemo, useState } from 'react'
import type { ResumeVersion } from '../../../../shared/types'
import { getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { Badge, Button, Drawer, EmptyState, Icon } from '../../design-system'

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
              title="撤回到更早的一个版本快照在画布上预览"
              onClick={stepOlder}
            >
              撤回上一版
            </Button>
            <Button
              variant="secondary"
              size="sm"
              iconRight="skip-forward"
              disabled={!canStepNewer}
              title="向前查看更新的版本直至当前编辑稿"
              onClick={stepNewer}
            >
              回放下一版
            </Button>
            <Button
              variant={playing ? 'primary' : 'accent'}
              size="sm"
              icon={playing ? 'pause' : 'play'}
              disabled={versions.length === 0}
              title="按时间从早到晚在画布上自动逐版回放演变过程"
              onClick={togglePlayback}
            >
              {playing ? '暂停回放' : '自动回放'}
            </Button>
          </div>

          {activeVersion && (
            <div className="pt-1.5 border-t border-[var(--border-default)] flex items-center justify-between gap-2 flex-wrap">
              <div className="text-[11px] text-[var(--accent-fg)] font-medium">
                正在画布预览：第 {versions.length - previewIdx} / {versions.length} 版 ·{' '}
                {new Date(activeVersion.createdAt).toLocaleTimeString()}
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
                  返回当前稿
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setPlaying(false)
                    onRestore(activeVersion.id)
                  }}
                >
                  应用此版本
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
              <span className="text-xs font-semibold text-[var(--ink-primary)]">当前正在编辑的草稿</span>
              {previewIdx < 0 && <Badge tone="accent">当前显示</Badge>}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] truncate">
              {currentMd.replace(/[#*:|`>-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 68) || '（空白草稿）'}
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
              回到当前
            </Button>
          )}
        </div>

        {versions.length === 0 ? (
          <EmptyState
            icon="history"
            title="暂无历史快照"
            description="点击上方「立即保存快照」，或正常编辑保存 / AI 改稿后会自动留档，随时可撤回与回放。"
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
                      {v.preview || '（空白快照）'}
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
                      {isSelected ? '预览中' : '预览'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setPlaying(false)
                        onRestore(v.id)
                      }}
                    >
                      恢复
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
