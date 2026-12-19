// cvkit 统一本地存储键（自动兼容迁移旧键，确保老用户无感平滑切换）
export const STORAGE_KEYS = {
  token: 'cvkit:token',
  inviter: 'cvkit:inviter',
  theme: 'cvkit:theme',
} as const

const LEGACY_KEYS: Record<keyof typeof STORAGE_KEYS, string> = {
  token: 'v2:token',
  inviter: 'v2:inviter',
  theme: 'v2:theme',
}

export function getStore(key: keyof typeof STORAGE_KEYS): string | null {
  const cur = localStorage.getItem(STORAGE_KEYS[key])
  if (cur !== null) return cur
  const legacy = localStorage.getItem(LEGACY_KEYS[key])
  if (legacy !== null) {
    localStorage.setItem(STORAGE_KEYS[key], legacy)
    localStorage.removeItem(LEGACY_KEYS[key])
    return legacy
  }
  return null
}

export function setStore(key: keyof typeof STORAGE_KEYS, value: string): void {
  localStorage.setItem(STORAGE_KEYS[key], value)
  localStorage.removeItem(LEGACY_KEYS[key])
}

export function removeStore(key: keyof typeof STORAGE_KEYS): void {
  localStorage.removeItem(STORAGE_KEYS[key])
  localStorage.removeItem(LEGACY_KEYS[key])
}
