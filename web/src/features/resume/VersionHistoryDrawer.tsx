// 简历历史快照抽屉（基于 Drawer 原语：焦点陷阱、Escape 关闭、本地 20 版 / 云端 30 版）
import type { ResumeVersion } from '../../../../shared/types'
import { isLocalId } from '../../core/localStore'
import { Button, Drawer, EmptyState } from '../../design-system'

export default function VersionHistoryDrawer({
  open,
  rid,
  versions,
  onRestore,
  onClose,
}: {
  open: boolean
  rid?: string
  versions: ResumeVersion[]
  onRestore: (vid: string) => void
  onClose: () => void
}) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="版本历史"
      description={isLocalId(rid) ? '本地保留最近 20 次编辑快照' : '云端保留最近 30 次编辑快照'}
      side="right"
      widthClass="w-full max-w-[420px]"
    >
      {versions.length === 0 ? (
        <EmptyState
          icon="history"
          title="暂无历史版本"
          description="每次保存或 AI 改稿后都会自动记录快照，随时可一键回溯。"
        />
      ) : (
        <div className="space-y-2.5">
          {versions.map(v => (
            <div
              key={v.id}
              className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-medium text-[var(--ink-primary)]">
                  {new Date(v.createdAt).toLocaleString()}
                </div>
                <p className="text-xs text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
                  {v.preview || '（空白快照）'}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => onRestore(v.id)}>
                恢复
              </Button>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  )
}
