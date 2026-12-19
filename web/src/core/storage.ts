// cvkit 统一本地存储键（彻底去除旧 token/inviter 键）
export const STORAGE_KEYS = {
  theme: 'cvkit:theme',
  guest: 'cvkit:guest:v1',
} as const

export function getStore(key: keyof typeof STORAGE_KEYS): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS[key])
  } catch {
    return null
  }
}

export function setStore(key: keyof typeof STORAGE_KEYS, value: string): void {
  localStorage.setItem(STORAGE_KEYS[key], value)
}

export function removeStore(key: keyof typeof STORAGE_KEYS): void {
  try {
    localStorage.removeItem(STORAGE_KEYS[key])
  } catch {}
}
