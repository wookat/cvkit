// 轻量零依赖全局反馈原语：Toast 队列 + 非阻塞 Confirm / Prompt 弹窗（取代原生 alert/confirm/prompt）
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

type ToastKind = 'info' | 'success' | 'error'
interface ToastItem { id: number; kind: ToastKind; text: string }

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
    }, 3200)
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

  useEffect(() => {
    if (!dialog) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeDialog()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog, closeDialog])

  return (
    <FeedbackCtx.Provider value={{ toast, confirm, prompt }}>
      {children}

      {/* Toast 栈 */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] flex flex-col gap-2 items-center pointer-events-none" aria-live="polite">
          {toasts.map(t => (
            <div
              key={t.id}
              className={`pointer-events-auto px-3.5 py-2 rounded-lg shadow-lg text-xs font-medium border max-w-md ${
                t.kind === 'error'
                  ? 'bg-red-600 text-white border-red-700'
                  : t.kind === 'success'
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-neutral-900 text-white border-neutral-800'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}

      {/* Confirm / Prompt 弹窗 */}
      {dialog && (
        <div
          className="cv-modal-mask z-[65]"
          role="dialog"
          aria-modal="true"
          onClick={closeDialog}
          onKeyDown={e => e.key === 'Escape' && closeDialog()}
        >
          <div className="cv-card w-[400px] max-w-[92vw] p-5 space-y-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold text-base">{dialog.title}</h3>
            {dialog.kind === 'confirm' ? (
              <p className="text-xs cv-sub leading-relaxed whitespace-pre-wrap">{dialog.message}</p>
            ) : (
              <input
                autoFocus
                className="cv-input w-full text-sm"
                placeholder={dialog.placeholder}
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    dialog.resolve(inputVal)
                    setDialog(null)
                  }
                }}
              />
            )}
            <div className="flex justify-end gap-2">
              <button className="cv-btn cv-btn-ghost text-xs" onClick={closeDialog}>取消</button>
              <button
                className={`cv-btn text-xs ${dialog.kind === 'confirm' && dialog.danger ? 'bg-red-600 text-white hover:bg-red-700' : 'cv-btn-primary'}`}
                onClick={() => {
                  if (dialog.kind === 'confirm') dialog.resolve(true)
                  else dialog.resolve(inputVal)
                  setDialog(null)
                }}
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackCtx.Provider>
  )
}

export function useFeedback(): FeedbackApi {
  const ctx = useContext(FeedbackCtx)
  if (!ctx) throw new Error('useFeedback must be used inside FeedbackProvider')
  return ctx
}
