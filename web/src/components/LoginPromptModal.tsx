// 轻量登录引导弹窗：访客触发 AI / 分享 / 同步等云端功能时弹出，不中断本地编辑
import { useAuth } from '../core/auth'

export default function LoginPromptModal({
  open,
  reason,
  onClose,
}: {
  open: boolean
  reason?: string
  onClose: () => void
}) {
  const { login } = useAuth()
  if (!open) return null
  return (
    <div
      className="cv-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-label="登录 Zalize 账号"
      onClick={onClose}
    >
      <div
        className="cv-card p-6 w-[min(420px,92vw)] space-y-4 bg-white"
        onClick={e => e.stopPropagation()}
      >
        <div>
          <h3 className="text-base font-bold">登录 Zalize 账号继续</h3>
          <p className="text-xs cv-sub mt-1.5 leading-relaxed">
            {reason || '该功能需要连接云端服务。登录后你的本地简历草稿会自动保留，并支持一键同步到云端多端漫游。'}
          </p>
        </div>
        <ul className="text-xs cv-sub space-y-1 bg-neutral-50 rounded-lg p-3">
          <li>• 新用户立享 10 次免费 AI（每日签到再领 +3 次）</li>
          <li>• 按岗位 JD 智能选条目、一键成稿、评分与润色</li>
          <li>• 云端保存多份简历、生成公开分享链接与 MCP 直连</li>
        </ul>
        <div className="flex gap-2 justify-end pt-1">
          <button className="cv-btn cv-btn-ghost" onClick={onClose}>先继续本地编辑</button>
          <button className="cv-btn cv-btn-primary" onClick={() => login()}>
            前往 Zalize 账号登录 →
          </button>
        </div>
      </div>
    </div>
  )
}
