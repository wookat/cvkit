// 顶栏站内通知铃铛（红笔批注提醒、建议被采纳发放额度提醒等）
import { useCallback, useEffect, useRef, useState } from 'react'
import type { UserNotificationItem } from '../../../shared/types'
import { api } from '../core/api/client'
import { useI18n } from '../core/i18n'

export default function NotificationBell({ isAuthed }: { isAuthed: boolean }) {
  const { isZh } = useI18n()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<UserNotificationItem[]>([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const refresh = useCallback(async () => {
    if (!isAuthed) {
      setItems([])
      setUnread(0)
      return
    }
    setLoading(true)
    try {
      const data = await api.notifications(20)
      setItems(data.items ?? [])
      setUnread(Number(data.unreadCount ?? 0))
    } catch {
      // silent fallback
    } finally {
      setLoading(false)
    }
  }, [isAuthed])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [open])

  if (!isAuthed) return null

  const markAllRead = async () => {
    try {
      await api.markNotificationsRead()
      setUnread(0)
      setItems(prev => prev.map(x => ({ ...x, readAt: x.readAt ?? Date.now() })))
    } catch {}
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        aria-label={isZh ? '站内通知' : 'Notifications'}
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) void refresh()
        }}
        className="relative inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-md)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--status-danger-fg)] text-white text-[10px] font-semibold flex items-center justify-center leading-none">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-[320px] max-w-[90vw] rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] shadow-lg z-50 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-subtle)]">
            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {isZh ? '站内通知' : 'Notifications'}
            </span>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-[11.5px] font-medium text-[var(--action-primary-bg)] hover:underline cursor-pointer"
              >
                {isZh ? '全部标为已读' : 'Mark all read'}
              </button>
            )}
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {loading && items.length === 0 ? (
              <div className="p-4 text-center text-[12px] text-[var(--ink-muted)]">
                {isZh ? '加载中…' : 'Loading…'}
              </div>
            ) : items.length === 0 ? (
              <div className="p-5 text-center text-[12.5px] text-[var(--ink-muted)]">
                {isZh ? '暂无新通知（收到画布红笔批注或建议被采纳时会提醒你）' : 'No notifications yet.'}
              </div>
            ) : (
              items.map(it => (
                <a
                  key={it.id}
                  href={it.linkUrl || '/community/clinic'}
                  onClick={() => {
                    if (it.readAt == null) void api.markNotificationsRead([it.id]).catch(() => {})
                    setOpen(false)
                  }}
                  className={`block px-3.5 py-2.5 hover:bg-[var(--surface-subtle)] transition-colors ${
                    it.readAt == null ? 'bg-[var(--accent-soft)]/30' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[12.5px] font-medium text-[var(--ink-primary)] leading-snug">
                      {it.title}
                    </span>
                    {it.readAt == null && (
                      <span className="w-2 h-2 rounded-full bg-[var(--action-primary-bg)] mt-1 shrink-0" />
                    )}
                  </div>
                  {it.body && (
                    <p className="text-[11.5px] text-[var(--ink-secondary)] mt-0.5 line-clamp-2">{it.body}</p>
                  )}
                </a>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
