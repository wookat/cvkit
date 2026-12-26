// 自定义悬浮提示原语：基于 @base-ui/react/tooltip（零阴影高对比扁平气泡，替代浏览器原生延迟丑提示）
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import { isValidElement, type ReactElement, type ReactNode } from 'react'

export function TooltipProvider({ children, delay = 320 }: { children: ReactNode; delay?: number }) {
  return <BaseTooltip.Provider delay={delay}>{children}</BaseTooltip.Provider>
}

export interface TooltipProps {
  content: ReactNode
  side?: 'top' | 'bottom' | 'left' | 'right'
  disabled?: boolean
  children: ReactNode
}

export function Tooltip({ content, side = 'top', disabled = false, children }: TooltipProps) {
  if (disabled || !content) return <>{children}</>
  return (
    <BaseTooltip.Root>
      {isValidElement(children) ? (
        <BaseTooltip.Trigger render={children as ReactElement} />
      ) : (
        <BaseTooltip.Trigger>{children}</BaseTooltip.Trigger>
      )}
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={6} collisionPadding={8} className="z-[var(--z-tooltip)]">
          <BaseTooltip.Popup
            style={{ animation: 'studioFadeIn var(--dur-fast) ease' }}
            className="max-w-[240px] rounded-[var(--radius-md)] border border-[var(--border-floating)] bg-[var(--ink-primary)] text-[var(--surface-card)] px-2 py-1 text-[11px] font-medium leading-snug pointer-events-none"
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  )
}
