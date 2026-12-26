// 图文与纸张空间画框原语：统一 A4 / Letter / 竖版证件照 / 16:10 封面比例与 6 色柔和舞台（零投影、CLS=0）
import type { ReactNode } from 'react'

export type MediaRatio = 'a4' | 'letter' | 'portrait' | 'landscape' | 'square'
export type MediaStage = 'none' | 'blue' | 'purple' | 'green' | 'neutral' | 'coral' | 'amber'

export interface MediaFrameProps {
  ratio?: MediaRatio
  stage?: MediaStage
  interactive?: boolean
  className?: string
  children: ReactNode
}

const RATIO_CLS: Record<MediaRatio, string> = {
  a4: 'aspect-[210/297]',
  letter: 'aspect-[216/279]',
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[16/10]',
  square: 'aspect-square',
}

const STAGE_BG: Record<Exclude<MediaStage, 'none'>, string> = {
  blue: 'bg-[var(--stage-blue)]',
  purple: 'bg-[var(--stage-purple)]',
  green: 'bg-[var(--stage-green)]',
  neutral: 'bg-[var(--stage-neutral)]',
  coral: 'bg-[var(--stage-coral)]',
  amber: 'bg-[var(--stage-amber)]',
}

export function MediaFrame({
  ratio = 'a4',
  stage = 'none',
  interactive = false,
  className = '',
  children,
}: MediaFrameProps) {
  if (stage !== 'none') {
    return (
      <div
        className={`relative rounded-[var(--radius-xl)] p-3.5 pb-2.5 border-[1.5px] border-transparent transition-colors duration-100 ${STAGE_BG[stage]} ${
          interactive ? 'hover:border-[var(--brand-ring)] group-hover:border-[var(--brand-ring)]' : ''
        } ${className}`}
      >
        <div
          className={`w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--paper-bg)] ${RATIO_CLS[ratio]}`}
        >
          {children}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)] transition-colors duration-100 ${
        interactive ? 'hover:border-[var(--brand-ring)] group-hover:border-[var(--brand-ring)]' : ''
      } ${RATIO_CLS[ratio]} ${className}`}
    >
      {children}
    </div>
  )
}
