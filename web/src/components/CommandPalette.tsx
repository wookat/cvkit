// 全局 ⌘K 命令面板：cmdk + Base UI Dialog，支持秒跳页面、检索全部全行业模板、切换浅/深画布（按需懒加载）
import { Command } from 'cmdk'
import { useMemo } from 'react'
import type { PageKey } from '../core/router'
import { Dialog, Icon } from '../design-system'
import { SORTED_CATALOG_ENTRIES } from '../features/resume/composer'

const TOTAL_TEMPLATES = SORTED_CATALOG_ENTRIES.length

const NAV_COMMANDS: ReadonlyArray<{ page: PageKey; label: string; hint: string; icon: 'layout-grid' | 'file-text' | 'layers' | 'briefcase' | 'book-open' | 'user' }> = [
  { page: 'templates', label: '模板中心', hint: `浏览 ${TOTAL_TEMPLATES} 套全行业模板`, icon: 'layout-grid' },
  { page: 'resumes', label: '我的简历', hint: '草稿列表与云端同步', icon: 'file-text' },
  { page: 'progress', label: '投递记录', hint: '8 阶段投递进度追踪', icon: 'briefcase' },
  { page: 'master', label: '大简历母库', hint: '个人大简历管理与按 JD 派生', icon: 'layers' },
  { page: 'docs', label: '使用指南与语法手册', hint: 'CVMD 1.0 语法 / 插图水印 / Agent 接入', icon: 'book-open' },
  { page: 'community', label: '社区与面经', hint: '面经与求职交流', icon: 'book-open' },
  { page: 'account', label: '账号与本地备份', hint: '账号权益 / AI 助手接入 / JSON 备份', icon: 'user' },
]

export interface CommandPaletteProps {
  open: boolean
  dark: boolean
  onClose: () => void
  onNavigate: (page: PageKey) => void
  onPickTemplate: (templateId: string) => void
  onStartWithAi?: () => void
  onToggleDark: () => void
}

export default function CommandPalette({
  open,
  dark,
  onClose,
  onNavigate,
  onPickTemplate,
  onStartWithAi,
  onToggleDark,
}: CommandPaletteProps) {
  const templates = useMemo(() => SORTED_CATALOG_ENTRIES, [])

  const run = (fn: () => void) => {
    onClose()
    fn()
  }

  return (
    <Dialog open={open} onClose={onClose} title="全局命令面板" hideHeader size="md" bodyClassName="p-0">
      <Command label="全局命令面板" className="flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)]">
        <div className="flex items-center gap-2 px-3.5 h-11 border-b border-[var(--border-default)]">
          <Icon name="search" size={14} className="text-[var(--ink-muted)]" />
          <Command.Input
            autoFocus
            placeholder={`搜索页面、操作或 ${TOTAL_TEMPLATES} 套全行业简历模板…`}
            className="flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <kbd className="font-studio-mono text-[10px] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
            ESC
          </kbd>
        </div>

        <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-2">
          <Command.Empty className="py-10 text-center text-xs text-[var(--ink-muted)]">
            未找到匹配的命令或模板
          </Command.Empty>

          <Command.Group
            heading="工作区导航"
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {NAV_COMMANDS.map(item => (
              <Command.Item
                key={item.page}
                value={`${item.label} ${item.hint}`}
                onSelect={() => run(() => onNavigate(item.page))}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name={item.icon} size={14} />
                <span className="font-medium">{item.label}</span>
                <span className="ml-auto text-[11px] text-[var(--ink-muted)]">{item.hint}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group
            heading="快速操作"
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {onStartWithAi && (
              <Command.Item
                value="AI 简历 Agent 对话生成 润色 定制 控页 agent copilot"
                onSelect={() => run(onStartWithAi)}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name="sparkles" size={14} className="text-[var(--accent-fg)]" />
                <span className="font-medium">AI 简历 Agent · 对话做简历 / 实时改稿</span>
                <span className="ml-auto font-studio-mono text-[11px] text-[var(--ink-muted)]">免登录可用</span>
              </Command.Item>
            )}
            <Command.Item
              value={`切换外观主题 ${dark ? '浅色画布 Light' : '深色画布 Dark'}`}
              onSelect={() => run(onToggleDark)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
            >
              <Icon name={dark ? 'sun' : 'moon'} size={14} />
              <span className="font-medium">{dark ? '切换至浅色画布' : '切换至深色画布'}</span>
              <span className="ml-auto font-studio-mono text-[11px] text-[var(--ink-muted)]">
                {dark ? 'Light' : 'Dark'}
              </span>
            </Command.Item>
          </Command.Group>

          <Command.Group
            heading="模板快启（直接进入工作台）"
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--ink-muted)]"
          >
            {templates.map(([id, entry]) => (
              <Command.Item
                key={id}
                data-template-id={id}
                value={`${entry.name} ${id} ${(entry.tags ?? []).join(' ')}`}
                onSelect={() => run(() => onPickTemplate(id))}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-[var(--radius-md)] text-[12.5px] cursor-pointer text-[var(--ink-primary)] data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--accent-fg)]"
              >
                <Icon name="diamond" size={13} className="text-[var(--comp-fg)]" />
                <span className="truncate font-medium">{entry.name}</span>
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
