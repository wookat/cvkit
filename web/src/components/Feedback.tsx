// 轻量零依赖全局反馈原语：Warm Paper Atelier Toast 队列 + 基于 Dialog 原语的 Confirm / Prompt 弹窗
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Button, Dialog, Icon, Input } from '../design-system'

type ToastKind = 'info' | 'success' | 'error'
interface ToastItem {
  id: number
  kind: ToastKind
  text: string
}

interface ConfirmReq {
  kind: 'confirm'
  title: string
  message: string
  danger?: boolean
  resolve: (ok: boolean) => void
}

interface PromptReq {
  kind: 'prompt'
  title: string
  defaultValue: string
  placeholder?: string
  resolve: (val: string | null) => void
}

export interface FeedbackApi {
  toast: (text: string, kind?: ToastKind) => void
  confirm: (message: string, opts?: { title?: string; danger?: boolean }) => Promise<boolean>
  prompt: (title: string, defaultValue?: string, placeholder?: string) => Promise<string | null>
}

const FeedbackCtx = createContext<FeedbackApi | null>(null)
let nextToastId = 1

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [dialog, setDialog] = useState<ConfirmReq | PromptReq | null>(null)
  const [inputVal, setInputVal] = useState('')

  const toast = useCallback((text: string, kind: ToastKind = 'info') => {
    const id = nextToastId++
    setToasts(prev => [...prev.slice(-3), { id, kind, text }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3400)
  }, [])

  const confirm = useCallback((message: string, opts?: { title?: string; danger?: boolean }) => {
    return new Promise<boolean>(resolve => {
      setDialog(prev => {
        if (prev) {
          if (prev.kind === 'confirm') prev.resolve(false)
          else prev.resolve(null)
        }
        return { kind: 'confirm', title: opts?.title || '请确认', message, danger: opts?.danger, resolve }
      })
    })
  }, [])

  const prompt = useCallback((title: string, defaultValue = '', placeholder = '') => {
    setInputVal(defaultValue)
    return new Promise<string | null>(resolve => {
      setDialog(prev => {
        if (prev) {
          if (prev.kind === 'confirm') prev.resolve(false)
          else prev.resolve(null)
        }
        return { kind: 'prompt', title, defaultValue, placeholder, resolve }
      })
    })
  }, [])

  const closeDialog = useCallback(() => {
    setDialog(prev => {
      if (!prev) return null
      if (prev.kind === 'confirm') prev.resolve(false)
      else prev.resolve(null)
      return null
    })
  }, [])

  const submitDialog = useCallback(() => {
    setDialog(prev => {
      if (!prev) return null
      if (prev.kind === 'confirm') prev.resolve(true)
      else prev.resolve(inputVal)
      return null
    })
  }, [inputVal])

  return (
    <FeedbackCtx.Provider value={{ toast, confirm, prompt }}>
      {children}

      {/* Toast 通知栈 */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-[var(--z-toast)] flex flex-col gap-2 items-center pointer-events-none px-4"
          aria-live="polite"
        >
          {toasts.map(t => (
            <div
              key={t.id}
              style={{ animation: 'atelierPopIn var(--dur-fast) var(--ease-out)' }}
              className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-lg)] shadow-[var(--shadow-md)] text-xs font-medium border max-w-md ${
                t.kind === 'error'
                  ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-border)]'
                  : t.kind === 'success'
                    ? 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border-[var(--status-success-border)]'
                    : 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] border-transparent'
              }`}
            >
              <Icon
                name={t.kind === 'error' ? 'alert-circle' : t.kind === 'success' ? 'check' : 'sparkles'}
                size={14}
              />
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* Confirm / Prompt 弹窗（基于 Dialog 原语：含焦点陷阱与回焦） */}
      <Dialog
        open={Boolean(dialog)}
        onClose={closeDialog}
        title={dialog?.title || ''}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={closeDialog}>
              取消
            </Button>
            <Button
              variant={dialog?.kind === 'confirm' && dialog.danger ? 'danger' : 'primary'}
              size="sm"
              onClick={submitDialog}
            >
              确定
            </Button>
          </>
        }
      >
        {dialog?.kind === 'confirm' ? (
          <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed whitespace-pre-wrap">
            {dialog.message}
          </p>
        ) : dialog?.kind === 'prompt' ? (
          <Input
            autoFocus
            aria-label={dialog.title}
            placeholder={dialog.placeholder}
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submitDialog()
              }
            }}
          />
        ) : null}
      </Dialog>
    </FeedbackCtx.Provider>
  )
}

export function useFeedback(): FeedbackApi {
  const ctx = useContext(FeedbackCtx)
  if (!ctx) throw new Error('useFeedback must be used inside FeedbackProvider')
  return ctx
}
