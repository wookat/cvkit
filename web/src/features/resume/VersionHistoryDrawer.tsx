// 简历历史快照抽屉（本地 20 版 / 云端 30 版）
import { isLocalId } from '../../core/localStore'

export default function VersionHistoryDrawer({
  rid,
  versions,
  onRestore,
  onClose,
}: {
  rid?: string
  versions: Array<{ id: string; preview: string; created_at: number }>
  onRestore: (vid: string) => void
  onClose: () => void
}) {
  return (
    <div className="cv-light-zone border-b bg-white px-3 py-2 max-h-40 overflow-auto">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold">
          版本历史（{isLocalId(rid) ? '本地保留最近 20 次改动' : '云端保留最近 30 次改动'}）
        </span>
        <button className="text-xs text-neutral-400 cursor-pointer" onClick={onClose}>关闭</button>
      </div>
      {versions.length === 0 && <div className="text-xs text-neutral-400">暂无历史版本，编辑后会自动存快照</div>}
      {versions.map(v => (
        <div key={v.id} className="flex items-center gap-2 text-xs py-0.5">
          <span className="text-neutral-400 w-36 shrink-0">{new Date(v.created_at).toLocaleString()}</span>
          <span className="flex-1 truncate text-neutral-500">{v.preview}…</span>
          <button className="text-blue-600 cursor-pointer" onClick={() => onRestore(v.id)}>
            恢复此版本
          </button>
        </div>
      ))}
    </div>
  )
}
