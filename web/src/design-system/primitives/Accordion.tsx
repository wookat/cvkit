// 手风琴折叠面板原语：基于 @base-ui/react/accordion（用于经验 FAQ、折叠章节与分组信息）
import { Accordion as BaseAccordion } from '@base-ui/react/accordion'
import type { ReactNode } from 'react'
import { Badge } from './Badge'
import { Icon } from './Icon'

export interface AccordionItemData {
  id: string
  title: ReactNode
  badge?: string | number
  content: ReactNode
}

export interface AccordionProps {
  items: ReadonlyArray<AccordionItemData>
  multiple?: boolean
  defaultOpenIds?: string[]
  className?: string
}

export function Accordion({
  items,
  multiple = true,
  defaultOpenIds = [],
  className = '',
}: AccordionProps) {
  return (
    <BaseAccordion.Root
      multiple={multiple}
      defaultValue={defaultOpenIds}
      className={`rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] divide-y divide-[var(--border-default)] overflow-hidden ${className}`}
    >
      {items.map(item => (
        <BaseAccordion.Item key={item.id} value={item.id}>
          <BaseAccordion.Header className="m-0">
            <BaseAccordion.Trigger className="group flex w-full items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left text-[13.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer">
              <span className="flex items-center gap-2 min-w-0">
                <span className="leading-snug">{item.title}</span>
                {item.badge !== undefined && <Badge tone="neutral">{item.badge}</Badge>}
              </span>
              <Icon
                name="chevron-down"
                size={14}
                className="shrink-0 text-[var(--ink-muted)] transition-transform duration-150 group-data-[panel-open]:rotate-180"
              />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="px-5 pb-4 pt-0.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            {item.content}
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  )
}
