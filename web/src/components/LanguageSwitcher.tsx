// 7 语种顶栏语言切换器（扁平无阴影 · 简体中文 / 繁體中文 / English / 日本語 / 한국어 / Deutsch / Français）
import { LOCALE_META_MAP, SUPPORTED_LOCALES, useI18n } from '../core/i18n'
import { DropdownMenu, Icon } from '../design-system'

export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useI18n()
  const cur = LOCALE_META_MAP[locale]

  return (
    <div className={`shrink-0 ${className}`}>
      <DropdownMenu
        align="right"
        widthClass="min-w-[164px]"
        trigger={({ open }) => (
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="menu"
            title={t('nav.langSwitch')}
            aria-label={`${t('nav.langSwitch')}: ${cur.nativeLabel}`}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[12px] font-medium whitespace-nowrap text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
          >
            <Icon name="globe" size={13.5} className="shrink-0 opacity-80" />
            <span className="whitespace-nowrap">{cur.shortLabel}</span>
            <Icon name="chevron-down" size={11} className="shrink-0 opacity-60" />
          </button>
        )}
        items={SUPPORTED_LOCALES.map(item => ({
          id: item.code,
          label: item.nativeLabel,
          hint: item.code === locale ? '✓' : undefined,
          onSelect: () => setLocale(item.code),
        }))}
      />
    </div>
  )
}
