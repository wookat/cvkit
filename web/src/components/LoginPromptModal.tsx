// 轻量登录引导弹窗：访客触发 AI / 分享 / 同步等云端功能时弹出，不中断本地编辑（全 7 语种白标）
import { useAuth } from '../core/auth'
import { useI18n } from '../core/i18n'
import { WORKSPACE_COPY } from '../core/workspaceCopy'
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
  const { locale } = useI18n()
  const lp = (WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en).loginPrompt
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={lp.title}
      description={reason || lp.desc}
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {lp.keepLocal}
          </Button>
          <Button variant="primary" size="sm" iconRight="arrow-right" onClick={() => login()}>
            {lp.signIn}
          </Button>
        </>
      }
    >
      <ul className="space-y-2.5 text-xs text-[var(--ink-secondary)] rounded-[var(--radius-lg)] bg-[var(--surface-sky)] p-4 border border-[var(--border-default)]">
        <li className="flex items-start gap-2">
          <Icon name="cloud" size={14} className="text-[var(--accent-fg)] mt-0.5 shrink-0" />
          <span>{lp.benefit1}</span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="sparkles" size={14} className="text-[var(--accent-fg)] mt-0.5 shrink-0" />
          <span>{lp.benefit2}</span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="wand" size={14} className="text-[var(--accent-fg)] mt-0.5 shrink-0" />
          <span>{lp.benefit3}</span>
        </li>
      </ul>
    </Dialog>
  )
}
