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
        '登录后所有简历将自动全量同步至云端（测试期不限份数），并可免费一键领取测试期 Pro / Max 会员。'
      }
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            先继续免登录体验
          </Button>
          <Button variant="primary" size="sm" iconRight="arrow-right" onClick={() => login()}>
            前往 Zalize 账号登录
          </Button>
        </>
      }
    >
      <ul className="space-y-2.5 text-xs text-[var(--ink-secondary)] rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-3.5 border border-[var(--border-default)]">
        <li className="flex items-start gap-2">
          <Icon name="cloud" size={14} className="text-[var(--accent-fg)] mt-0.5" />
          <span>所有简历直接云端自动同步（公测阶段不限存储数量），多端实时漫游</span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="sparkles" size={14} className="text-[var(--accent-fg)] mt-0.5" />
          <span>公测期可免费一键领取 Pro / Max 体验会员：无限多模态 AI + 全格式无水印导出</span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="wand" size={14} className="text-[var(--accent-fg)] mt-0.5" />
          <span>一键接入 Codex / Claude Code / Cursor / Antigravity 与实时协作导演台</span>
        </li>
      </ul>
    </Dialog>
  )
}
