// 全局 ⌘K 命令面板：cmdk + Base UI Dialog，支持秒跳页面、检索个人简历与全部官方模板、切换浅/深画布（7 语种完整支持）
import { Command } from 'cmdk'
import { useEffect, useMemo, useState } from 'react'
import type { ResumeSummary } from '../../../shared/types'
import { useI18n, type I18nKey } from '../core/i18n'
import type { PageKey } from '../core/router'
import { WORKSPACE_COPY } from '../core/workspaceCopy'
import { Dialog, Icon } from '../design-system'
import { SORTED_CATALOG_ENTRIES, templateMeta } from '../features/resume/composer'

const NAV_COMMANDS: ReadonlyArray<{
  page: PageKey
  labelKey: I18nKey
  keywords: string
  icon: 'layout-grid' | 'file-text' | 'layers' | 'briefcase' | 'book-open' | 'user'
}> = [
  { page: 'templates', labelKey: 'nav.templates', keywords: '模板中心 templates gallery 範本 テンプレート 템플릿 Vorlagen Modèles', icon: 'layout-grid' },
  { page: 'resumes', labelKey: 'nav.resumes', keywords: '我的简历 resumes drafts 履歷 履歴書 이력서 Lebensläufe CV', icon: 'file-text' },
  { page: 'progress', labelKey: 'nav.progress', keywords: '投递进度 投递记录 applications job tracker phd 進度 応募 지원 Bewerbungen', icon: 'briefcase' },
  { page: 'master', labelKey: 'nav.master', keywords: '大简历母库 master cv archive 大履歷 マスター経歴庫 마스터 경력함 Master-CV', icon: 'layers' },
  { page: 'docs', labelKey: 'nav.docs', keywords: '使用指南 docs guides syntax mcp ガイド 가이드 Anleitung Guide', icon: 'book-open' },
  { page: 'community', labelKey: 'nav.community', keywords: '社区 面经 community playbooks 社群 コミュニティ 커뮤니티', icon: 'book-open' },
  { page: 'account', labelKey: 'nav.account', keywords: '账号 设置 会员 account settings plans byok アカウント 계정 Konto Compte', icon: 'user' },
]

export interface CommandPaletteProps {
  open: boolean
  dark: boolean
  onClose: () => void
  onNavigate: (page: PageKey) => void
  onPickTemplate: (templateId: string) => void
  loadResumes?: () => Promise<ResumeSummary[]>
  onOpenResume?: (resumeId: string) => void
  onStartWithAi?: () => void
  onToggleDark: () => void
}

export default function CommandPalette({
  open,
  dark,
  onClose,
  onNavigate,
  onPickTemplate,
  loadResumes,
  onOpenResume,
  onStartWithAi,
  onToggleDark,
}: CommandPaletteProps) {
  const { locale, t } = useI18n()
  const cp = (WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en).commandPalette
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const templates = useMemo(() => SORTED_CATALOG_ENTRIES, [])
  const [resumes, setResumes] = useState<ResumeSummary[]>([])

  useEffect(() => {
    if (!open || !loadResumes) return
    let active = true
    loadResumes()
      .then(list => {
        if (active) setResumes(list.slice(0, 40))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [open, loadResumes])

  const run = (fn: () => void) => {
    onClose()
    fn()
  }

  return (
    <Dialog open={open} onClose={onClose} title={cp.title} hideHeader size="md" bodyClassName="p-0">
      <Command label={cp.title} className="flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[var(--border-default)]">
          <Icon name="search" size={15} className="text-[var(--ink-muted)]" />
          <Command.Input
            autoFocus
            placeholder={cp.placeholder}
            className="flex-1 bg-transparent text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <kbd className="font-studio-mono text-[10.5px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
            ESC
          </kbd>
        </div>

        <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-2">
          <Command.Empty className="py-10 text-center text-xs text-[var(--ink-muted)]">{cp.empty}</Command.Empty>

          {resumes.length > 0 && onOpenResume && (
            <Command.Group
              heading={cp.groupResumes}
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
            >
              {resumes.map(r => {
                const tplName = templateMeta(r.templateId)?.name ?? r.templateId
                return (
                  <Command.Item
                    key={r.id}
                    value={`${r.title || tplName} ${tplName} ${r.id} resume 简历`}
                    onSelect={() => run(() => onOpenResume(r.id))}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
                  >
                    <Icon name="file-text" size={14} className="text-[var(--accent-fg)]" />
                    <span className="truncate font-medium">{r.title || tplName}</span>
                    <span className="ml-auto text-[11px] text-[var(--ink-muted)] shrink-0 truncate max-w-[140px]">
                      {tplName}
                    </span>
                  </Command.Item>
                )
              })}
            </Command.Group>
          )}

          <Command.Group
            heading={cp.groupNav}
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {NAV_COMMANDS.map(item => (
              <Command.Item
                key={item.page}
                value={`${t(item.labelKey)} ${item.page} ${item.keywords}`}
                onSelect={() => run(() => onNavigate(item.page))}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name={item.icon} size={14} />
                <span className="font-medium">{t(item.labelKey)}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group
            heading={cp.groupActions}
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {onStartWithAi && (
              <Command.Item
                value="AI 简历助手 Agent 对话生成 润色 定制 控页 agent copilot"
                onSelect={() => run(onStartWithAi)}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name="sparkles" size={14} className="text-[var(--accent-fg)]" />
                <span className="font-medium">{cp.aiAssistant}</span>
                <span className="ml-auto font-studio-mono text-[11px] text-[var(--ink-muted)]">{cp.noLogin}</span>
              </Command.Item>
            )}
            <Command.Item
              value={`theme 切换外观主题 ${dark ? 'Light 浅色' : 'Dark 深色'}`}
              onSelect={() => run(onToggleDark)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
            >
              <Icon name={dark ? 'sun' : 'moon'} size={14} />
              <span className="font-medium">{dark ? cp.switchLight : cp.switchDark}</span>
              <span className="ml-auto font-studio-mono text-[11px] text-[var(--ink-muted)]">
                {dark ? 'Light' : 'Dark'}
              </span>
            </Command.Item>
          </Command.Group>

          <Command.Group
            heading={cp.groupTemplates}
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {templates.map(([id, entry]) => (
              <Command.Item
                key={id}
                data-template-id={id}
                value={`${entry.name} ${entry.nameEn ?? ''} ${id} ${(entry.tags ?? []).join(' ')}`}
                onSelect={() => run(() => onPickTemplate(id))}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name="diamond" size={13} className="text-[var(--comp-fg)]" />
                <span className="truncate font-medium">{isEn && entry.nameEn ? entry.nameEn : entry.name}</span>
                <span className="ml-auto font-studio-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                  #{id}
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </Command>
    </Dialog>
  )
}
