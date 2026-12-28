// 全局反馈原语：Sonner 零阴影扁平 Toast 通知 + Base UI Dialog Confirm / Prompt 弹窗
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Toaster, toast as sonnerToast } from 'sonner'
import { getEditorCopy } from '../core/editorCopy'
import { useI18n } from '../core/i18n'
import { Button, Dialog, Input } from '../design-system'

type ToastKind = 'info' | 'success' | 'error'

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

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { locale } = useI18n()
  const modalCopy = getEditorCopy(locale).modals
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const [dialog, setDialog] = useState<ConfirmReq | PromptReq | null>(null)
  const [inputVal, setInputVal] = useState('')

  const toast = useCallback((text: string, kind: ToastKind = 'info') => {
    if (kind === 'success') sonnerToast.success(text)
    else if (kind === 'error') sonnerToast.error(text)
    else sonnerToast(text)
  }, [])

  const confirm = useCallback(
    (message: string, opts?: { title?: string; danger?: boolean }) => {
      return new Promise<boolean>(resolve => {
        setDialog(prev => {
          if (prev) {
            if (prev.kind === 'confirm') prev.resolve(false)
            else prev.resolve(null)
          }
          return {
            kind: 'confirm',
            title: opts?.title || (isZh ? '请确认' : modalCopy.confirm),
            message,
            danger: opts?.danger,
            resolve,
          }
        })
      })
    },
    [isZh, modalCopy.confirm],
  )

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

      <Toaster
        position="bottom-center"
        offset={24}
        mobileOffset={68}
        style={{ zIndex: 'var(--z-toast)' }}
        toastOptions={{
          duration: 3200,
          style: {
            background: 'var(--surface-card)',
            color: 'var(--ink-primary)',
            border: '1px solid var(--border-floating)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'none',
            fontSize: '12px',
          },
        }}
      />

      <Dialog
        open={Boolean(dialog)}
        onClose={closeDialog}
        title={dialog?.title || ''}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={closeDialog}>
              {modalCopy.cancel}
            </Button>
            <Button
              variant={dialog?.kind === 'confirm' && dialog.danger ? 'danger' : 'primary'}
              size="sm"
              onClick={submitDialog}
            >
              {modalCopy.confirm}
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
