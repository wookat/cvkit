// 弹窗/抽屉通用焦点陷阱、嵌套栈顶调度、引用计数滚动锁、Escape 关闭与焦点恢复 Hook
import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

const activeStack: symbol[] = []
let scrollLockCount = 0
let savedBodyOverflow = ''

export function hasActiveDialog(): boolean {
  return activeStack.length > 0
}

export function getFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(el => {
    if (el.tabIndex === -1) return false
    if (el.closest('[aria-hidden="true"]') || el.closest('[hidden]')) return false
    return true
  })
}

export function useDialogFocus(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const token = Symbol('dialog')
    activeStack.push(token)

    if (scrollLockCount === 0) {
      savedBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    scrollLockCount++

    const prevActive = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const container = containerRef.current

    if (container && !container.contains(document.activeElement)) {
      const list = getFocusables(container)
      if (list[0]) list[0].focus()
      else container.focus()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      // 仅允许栈顶弹窗响应 Escape 与 Tab，避免嵌套 Drawer + Dialog 同时被关闭或双焦点陷阱冲突
      if (activeStack[activeStack.length - 1] !== token) return

      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const box = containerRef.current
      if (!box) return
      const list = getFocusables(box)
      if (!list.length) {
        e.preventDefault()
        return
      }
      const first = list[0]
      const last = list[list.length - 1]
      const active = document.activeElement
      if (e.shiftKey) {
        if (active === first || !box.contains(active)) {
          e.preventDefault()
          last.focus()
        }
      } else if (active === last || !box.contains(active)) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      const idx = activeStack.lastIndexOf(token)
      if (idx >= 0) activeStack.splice(idx, 1)

      scrollLockCount = Math.max(0, scrollLockCount - 1)
      if (scrollLockCount === 0) {
        document.body.style.overflow = savedBodyOverflow
      }

      if (prevActive && prevActive.isConnected && activeStack.length === 0) {
        prevActive.focus()
      }
    }
  }, [open, containerRef])
}
