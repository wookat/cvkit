// 轻量登录引导弹窗：访客触发 AI / 分享 / 同步等云端功能时弹出，不中断本地编辑
import { useAuth } from '../core/auth'
import { Button, Dialog, Icon } from '../design-system'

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
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="登录 Zalize 账号继续"
      description={
        reason ||
        '该功能需要连接云端服务。登录后你的本地简历草稿会自动保留，并支持一键同步到云端多端漫游。'
      }
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            先继续本地编辑
          </Button>
          <Button variant="primary" size="sm" iconRight="arrow-right" onClick={() => login()}>
            前往 Zalize 账号登录
          </Button>
        </>
      }
    >
      <ul className="space-y-2.5 text-xs text-[var(--ink-secondary)] rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-3.5 border border-[var(--border-default)]">
        <li className="flex items-start gap-2">
          <Icon name="sparkles" size={14} className="text-[var(--accent-fg)] mt-0.5" />
          <span>新用户立享 10 次免费 AI（每日签到再领 +3 次）</span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="wand" size={14} className="text-[var(--accent-fg)] mt-0.5" />
          <span>按岗位 JD 智能选条目、一键成稿、评分与润色</span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="cloud" size={14} className="text-[var(--accent-fg)] mt-0.5" />
          <span>云端保存多份简历、生成公开分享链接与 MCP 直连</span>
        </li>
      </ul>
    </Dialog>
  )
}
