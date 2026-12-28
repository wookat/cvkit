// 纯白扁平 4 格密码强度评估条 + 实时合规校验提示（7 语种完整支持，零阴影）
import { useMemo } from 'react'
import { useI18n } from '../../core/i18n'
import { Icon } from '../../design-system'
import { AUTH_COPY } from './authCopy'
import { evaluatePasswordStrength, type PasswordStrengthLevel, type PasswordTipKey } from './passwordStrength'

const BAR_COLOR: Readonly<Record<Exclude<PasswordStrengthLevel, 'empty'>, string>> = {
  weak: 'bg-[var(--status-danger-solid)]',
  fair: 'bg-[var(--status-warning-fg)]',
  good: 'bg-[var(--action-primary-bg)]',
  strong: 'bg-[var(--status-success-fg)]',
}

const TEXT_COLOR: Readonly<Record<Exclude<PasswordStrengthLevel, 'empty'>, string>> = {
  weak: 'text-[var(--status-danger-fg)]',
  fair: 'text-[var(--status-warning-fg)]',
  good: 'text-[var(--accent-fg)]',
  strong: 'text-[var(--status-success-fg)]',
}

export default function PasswordStrengthMeter({
  password,
  email,
  name,
}: {
  password: string
  email?: string
  name?: string
}) {
  const { locale } = useI18n()
  const copy = AUTH_COPY[locale] ?? AUTH_COPY.en

  const result = useMemo(
    () => evaluatePasswordStrength(password, { email, name }),
    [password, email, name],
  )

  if (result.level === 'empty') return null

  const levelText: Record<Exclude<PasswordStrengthLevel, 'empty'>, string> = {
    weak: copy.pwdLevelWeak,
    fair: copy.pwdLevelFair,
    good: copy.pwdLevelGood,
    strong: copy.pwdLevelStrong,
  }

  const tipText: Record<Exclude<PasswordTipKey, 'empty'>, string> = {
    tooShort: copy.pwdTipTooShort,
    commonOrPersonal: copy.pwdTipCommon,
    addVariety: copy.pwdTipVariety,
    makeStronger: copy.pwdTipStronger,
    excellent: copy.pwdTipExcellent,
  }

  const activeBarColor = BAR_COLOR[result.level]
  const activeTextColor = TEXT_COLOR[result.level]
  const { checks } = result
  const hasBasicMix = checks.varietyCount >= 2
  const hasBonus = checks.hasCaseMix || checks.hasSymbol || checks.goodLength

  return (
    <div role="status" aria-live="polite" className="pt-1.5 space-y-2">
      {/* 4 格纯扁平强度进度条 */}
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map(seg => (
          <div
            key={seg}
            className={`h-1 rounded-full transition-colors duration-200 ${
              result.score >= seg ? activeBarColor : 'bg-[var(--border-default)]'
            }`}
          />
        ))}
      </div>

      {/* 强度等级 + 针对性建议 */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-[12px] leading-snug">
        <span className="text-[var(--ink-secondary)]">
          {copy.pwdStrengthLabel}
          <span className={`ml-1 font-semibold ${activeTextColor}`}>{levelText[result.level]}</span>
        </span>
        {result.tipKey !== 'empty' && (
          <span className="text-[11.5px] text-[var(--ink-muted)]">{tipText[result.tipKey]}</span>
        )}
      </div>

      {/* 3 项精简实时达标清单 */}
      <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-[11.5px]">
        <RuleChip ok={checks.minLength} label={copy.pwdRuleLen} />
        <RuleChip ok={hasBasicMix} label={copy.pwdRuleMix} />
        <RuleChip ok={hasBonus} label={copy.pwdRuleBonus} />
      </div>
    </div>
  )
}

function RuleChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 transition-colors ${
        ok ? 'text-[var(--status-success-fg)]' : 'text-[var(--ink-muted)]'
      }`}
    >
      {ok ? (
        <Icon name="check" size={11} className="shrink-0" />
      ) : (
        <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--border-strong)] shrink-0" />
      )}
      <span>{label}</span>
    </span>
  )
}
