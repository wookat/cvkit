// cvkit 统一本地存储键
export const STORAGE_KEYS = {
  token: 'cvkit:token',
  inviter: 'cvkit:inviter',
  theme: 'cvkit:theme',
} as const

export function getStore(key: keyof typeof STORAGE_KEYS): string | null {
  return localStorage.getItem(STORAGE_KEYS[key])
}

export function setStore(key: keyof typeof STORAGE_KEYS, value: string): void {
  localStorage.setItem(STORAGE_KEYS[key], value)
}

export function removeStore(key: keyof typeof STORAGE_KEYS): void {
  localStorage.removeItem(STORAGE_KEYS[key])
}
