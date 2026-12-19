// 明暗主题同步 Hook（单源持久化，Landing / App Shell / EditorToolbar 全局联动）
import { useCallback, useEffect, useState } from 'react'
import { getStore, setStore } from './storage'

const THEME_EVENT = 'cvkit:theme'

function readDark(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('cv-dark')) {
    return true
  }
  return getStore('theme') === 'dark'
}

export function applyTheme(dark: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('cv-dark', dark)
  }
  setStore('theme', dark ? 'dark' : 'light')
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: dark }))
  }
}

export function useTheme() {
  const [dark, setDarkState] = useState<boolean>(readDark)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('cv-dark', dark)
    }
    const onSync = (e: Event) => {
      const next = (e as CustomEvent<boolean>).detail
      if (typeof next === 'boolean') setDarkState(next)
    }
    window.addEventListener(THEME_EVENT, onSync)
    return () => window.removeEventListener(THEME_EVENT, onSync)
  }, [dark])

  const setDark = useCallback((next: boolean) => {
    setDarkState(next)
    applyTheme(next)
  }, [])

  const toggleDark = useCallback(() => {
    setDark(!readDark())
  }, [setDark])

  return { dark, setDark, toggleDark }
}
