// 编辑器工作台模式状态持久化：默认对所有用户开放零门槛「填表编辑 (form)」，高阶模式（md / source）按需渐进展开
export type StudioEditMode = 'form' | 'canvas' | 'md' | 'source'

export const STUDIO_MODE_STORAGE_KEY = 'cvkit:studio_mode'

const VALID_MODES = new Set<StudioEditMode>(['form', 'canvas', 'md', 'source'])

export function resolveInitialStudioMode(stored: string | null | undefined): StudioEditMode {
  if (stored && VALID_MODES.has(stored as StudioEditMode)) {
    return stored as StudioEditMode
  }
  return 'form'
}

export function isProMode(mode: StudioEditMode): boolean {
  return mode === 'md' || mode === 'source'
}

export function readSavedStudioMode(): StudioEditMode {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STUDIO_MODE_STORAGE_KEY) : null
    return resolveInitialStudioMode(raw)
  } catch {
    return 'form'
  }
}

export function saveStudioMode(mode: StudioEditMode): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STUDIO_MODE_STORAGE_KEY, mode)
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
}
