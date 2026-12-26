// 用户头像与证件照原语：基于 @base-ui/react/avatar（自动降级确定性首字母色块，零破图）
import { Avatar as BaseAvatar } from '@base-ui/react/avatar'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg'

export interface AvatarProps {
  src?: string
  name: string
  size?: AvatarSize
  shape?: 'circle' | 'portrait'
  className?: string
}

const PALETTE = ['#0072E5', '#7B2CBF', '#0D7A40', '#C93312', '#0F766E', '#4F46E5'] as const

function colorFor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0
  return PALETTE[Math.abs(hash) % PALETTE.length]
}

const CIRCLE_SIZE: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[11px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-[13px]',
  lg: 'h-11 w-11 text-[15px]',
}

export function Avatar({ src, name, size = 'sm', shape = 'circle', className = '' }: AvatarProps) {
  const initial = (name.trim() || 'Z').slice(0, 1).toUpperCase()
  const bg = colorFor(name || 'cvkit')

  const boxCls =
    shape === 'portrait'
      ? 'w-[92px] h-[114px] rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]'
      : `rounded-full ${CIRCLE_SIZE[size]}`

  return (
    <BaseAvatar.Root
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 select-none font-semibold ${boxCls} ${className}`}
    >
      {src && (
        <BaseAvatar.Image
          src={src}
          alt={name || '头像'}
          className="h-full w-full object-cover object-top"
        />
      )}
      <BaseAvatar.Fallback
        className="flex h-full w-full items-center justify-center text-white"
        style={shape === 'portrait' ? undefined : { backgroundColor: bg }}
      >
        {shape === 'portrait' ? (
          <span className="text-[11px] font-medium text-[var(--ink-muted)]">{initial}</span>
        ) : (
          initial
        )}
      </BaseAvatar.Fallback>
    </BaseAvatar.Root>
  )
}
