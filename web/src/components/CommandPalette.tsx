// 全局 ⌘K 命令面板：cmdk + Base UI Dialog，支持秒跳页面、检索个人简历与全部 200 套官方旗舰模板、切换浅/深画布（中英双语）
import { Command } from 'cmdk'
import { useEffect, useMemo, useState } from 'react'
import type { ResumeSummary } from '../../../shared/types'
import { useI18n } from '../core/i18n'
import type { PageKey } from '../core/router'
import { Dialog, Icon } from '../design-system'
import { SORTED_CATALOG_ENTRIES, templateMeta } from '../features/resume/composer'

const TOTAL_TEMPLATES = SORTED_CATALOG_ENTRIES.length

const NAV_COMMANDS: ReadonlyArray<{
  page: PageKey
  labelZh: string
  labelEn: string
  hintZh: string
  hintEn: string
  icon: 'layout-grid' | 'file-text' | 'layers' | 'briefcase' | 'book-open' | 'user'
}> = [
  { page: 'templates', labelZh: '模板中心', labelEn: 'Templates', hintZh: `浏览 ${TOTAL_TEMPLATES} 套官方旗舰模板`, hintEn: `Browse ${TOTAL_TEMPLATES} flagship templates`, icon: 'layout-grid' },
  { page: 'resumes', labelZh: '我的简历', labelEn: 'My Resumes', hintZh: '草稿列表与云端同步', hintEn: 'Drafts & cloud sync', icon: 'file-text' },
  { page: 'progress', labelZh: '投递记录', labelEn: 'Applications', hintZh: '求职与申博投递进度追踪', hintEn: 'Job & PhD application tracker', icon: 'briefcase' },
  { page: 'master', labelZh: '大简历母库', labelEn: 'Master CV Library', hintZh: '个人大简历管理与按 JD 派生', hintEn: 'Master resume & JD tailoring', icon: 'layers' },
  { page: 'docs', labelZh: '使用指南与语法手册', labelEn: 'Docs & Guides', hintZh: '排版语法 / 插图水印 / Agent 接入', hintEn: 'Syntax, media & MCP Agent setup', icon: 'book-open' },
  { page: 'community', labelZh: '社区与面经', labelEn: 'Community', hintZh: '面经与求职交流', hintEn: 'Interview notes & discussion', icon: 'book-open' },
  { page: 'account', labelZh: '账号与设置', labelEn: 'Account & Settings', hintZh: '会员权益 / AI 接入 / 备份', hintEn: 'Plan, MCP / BYOK & backup', icon: 'user' },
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
  const { locale } = useI18n()
  const isEn = locale === 'en'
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
    <Dialog open={open} onClose={onClose} title={isEn ? 'Command Palette' : '全局命令面板'} hideHeader size="md" bodyClassName="p-0">
      <Command label={isEn ? 'Command Palette' : '全局命令面板'} className="flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
        <div className="flex items-center gap-2 px-3.5 h-11 border-b border-[var(--border-default)]">
          <Icon name="search" size={14} className="text-[var(--ink-muted)]" />
          <Command.Input
            autoFocus
            placeholder={
              isEn
                ? `Search pages, your resumes, or ${TOTAL_TEMPLATES} templates…`
                : `搜索页面、我的简历或 ${TOTAL_TEMPLATES} 套官方模板…`
            }
            className="flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <kbd className="font-studio-mono text-[10px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
            ESC
          </kbd>
        </div>

        <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-2">
          <Command.Empty className="py-10 text-center text-xs text-[var(--ink-muted)]">
            {isEn ? 'No matching commands, resumes, or templates' : '未找到匹配的命令、个人简历或模板'}
          </Command.Empty>

          {resumes.length > 0 && onOpenResume && (
            <Command.Group
              heading={isEn ? 'My Resumes' : '我的简历（直达编辑）'}
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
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
            heading={isEn ? 'Navigation' : '工作区导航'}
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {NAV_COMMANDS.map(item => (
              <Command.Item
                key={item.page}
                value={`${item.labelZh} ${item.labelEn} ${item.hintZh} ${item.hintEn}`}
                onSelect={() => run(() => onNavigate(item.page))}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name={item.icon} size={14} />
                <span className="font-medium">{isEn ? item.labelEn : item.labelZh}</span>
                <span className="ml-auto text-[11px] text-[var(--ink-muted)]">{isEn ? item.hintEn : item.hintZh}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group
            heading={isEn ? 'Quick Actions' : '快速操作'}
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {onStartWithAi && (
              <Command.Item
                value="AI 简历助手 Agent 对话生成 润色 定制 控页 agent copilot"
                onSelect={() => run(onStartWithAi)}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name="sparkles" size={14} className="text-[var(--accent-fg)]" />
                <span className="font-medium">{isEn ? 'AI Resume Assistant · Chat & Tailor' : 'AI 简历助手 · 对话做简历 / 实时改稿'}</span>
                <span className="ml-auto font-studio-mono text-[11px] text-[var(--ink-muted)]">{isEn ? 'No login' : '免登录可用'}</span>
              </Command.Item>
            )}
            <Command.Item
              value={`切换外观主题 ${dark ? '浅色画布 Light' : '深色画布 Dark'}`}
              onSelect={() => run(onToggleDark)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
            >
              <Icon name={dark ? 'sun' : 'moon'} size={14} />
              <span className="font-medium">
                {isEn ? (dark ? 'Switch to Light Theme' : 'Switch to Dark Theme') : dark ? '切换至浅色画布' : '切换至深色画布'}
              </span>
              <span className="ml-auto font-studio-mono text-[11px] text-[var(--ink-muted)]">
                {dark ? 'Light' : 'Dark'}
              </span>
            </Command.Item>
          </Command.Group>

          <Command.Group
            heading={isEn ? 'Templates (Quick Start)' : '模板快启（直接进入工作台）'}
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
