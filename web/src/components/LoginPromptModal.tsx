// 轻量登录引导弹窗：访客触发 AI / 分享 / 同步等云端功能时弹出，不中断本地编辑（全双语白标）
import { useAuth } from '../core/auth'
import { useI18n } from '../core/i18n'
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
  const isEn = locale === 'en'
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEn ? 'Sign in to continue' : '登录账号继续'}
      description={
        reason ||
        (isEn
          ? 'Sign in to sync all resumes and Master CV archives across devices (unlimited during free beta) and unlock complimentary Beta Pro / Max perks.'
          : '登录后所有简历与大简历母库将自动全量同步至云端（公测期不限份数），并可免费一键领取公测期 Pro / Max 体验会员。')
      }
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {isEn ? 'Keep editing locally' : '先继续免登录体验'}
          </Button>
          <Button variant="primary" size="sm" iconRight="arrow-right" onClick={() => login()}>
            {isEn ? 'Sign in' : '前往登录'}
          </Button>
        </>
      }
    >
      <ul className="space-y-2.5 text-xs text-[var(--ink-secondary)] rounded-[var(--radius-lg)] bg-[var(--surface-sky)] p-4 border border-[var(--border-default)]">
        <li className="flex items-start gap-2">
          <Icon name="cloud" size={14} className="text-[var(--accent-fg)] mt-0.5 shrink-0" />
          <span>
            {isEn
              ? 'Automatic cloud sync across devices (unlimited storage during free public beta)'
              : '所有简历直接云端自动同步（公测阶段不限存储数量），多端实时漫游'}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="sparkles" size={14} className="text-[var(--accent-fg)] mt-0.5 shrink-0" />
          <span>
            {isEn
              ? 'Free 1-click Beta Pro / Max access: multimodal AI polish and watermark-free export'
              : '公测期可免费一键领取 Pro / Max 体验会员：无限多模态 AI + 全格式无水印导出'}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <Icon name="wand" size={14} className="text-[var(--accent-fg)] mt-0.5 shrink-0" />
          <span>
            {isEn
              ? 'One-line 39-tool MCP connection for Claude Code, Codex, Cursor & Antigravity'
              : '一键接入 Codex / Claude Code / Cursor / Antigravity 与实时协作导演台'}
          </span>
        </li>
      </ul>
    </Dialog>
  )
}
