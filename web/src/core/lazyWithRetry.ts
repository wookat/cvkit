import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

const RELOAD_STORAGE_KEY = 'cvkit_chunk_reload_at'
const RELOAD_COOLDOWN_MS = 30_000

export function isDynamicImportError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '')
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk \d+ failed|Unable to preload CSS/i.test(
    msg,
  )
}

/** 检测到站点刚发布新版本导致旧分块哈希失效时，安全触发一次静默重载（本地 localStorage 草稿零丢失） */
export function attemptStaleChunkReload(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const last = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || '0')
    const now = Date.now()
    if (Number.isFinite(last) && now - last < RELOAD_COOLDOWN_MS) {
      return false
    }
    sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now))
    window.location.reload()
    return true
  } catch {
    return false
  }
}

/** 带一次短重试 + 新版本分块失活自动恢复的 React.lazy 封装 */
export function lazyWithRetry<P>(
  loader: () => Promise<{ default: ComponentType<P> }>,
): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => {
    try {
      return await loader()
    } catch (firstErr) {
      if (!isDynamicImportError(firstErr)) throw firstErr
      // 短暂网络抖动先重试一次
      await new Promise(resolve => setTimeout(resolve, 250))
      try {
        return await loader()
      } catch (secondErr) {
        if (isDynamicImportError(secondErr) && attemptStaleChunkReload()) {
          // 浏览器即将重载，挂起 promise 避免 ErrorBoundary 闪现报错卡
          return await new Promise<{ default: ComponentType<P> }>(() => {})
        }
        throw secondErr
      }
    }
  })
}
