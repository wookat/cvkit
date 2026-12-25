// ErrorBoundary 运行时异常保护边界：柔和的 Figma Studio 恢复卡片（识别发版旧分块失效并友好引导重载）
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { isDynamicImportError } from '../../core/lazyWithRetry'
import { Button } from './Button'
import { Icon } from './Icon'

interface Props {
  children: ReactNode
  fallbackTitle?: string
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[cvkit:ErrorBoundary]', error.message, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    const isChunkStale = isDynamicImportError(this.state.error)
    return (
      <div className="min-h-[320px] flex items-center justify-center p-6 bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
        <div className="max-w-md w-full rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                isChunkStale
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]'
              }`}
            >
              <Icon name={isChunkStale ? 'refresh' : 'alert-circle'} size={20} />
            </div>
            <div>
              <h2 className="text-base font-semibold">
                {isChunkStale ? '站点已更新至最新版本' : this.props.fallbackTitle || '页面渲染遇到意外错误'}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                {isChunkStale
                  ? '当前页面仍在使用旧版资源，刷新即可加载最新功能，你的本地简历草稿已安全保留。'
                  : '你的本地简历草稿已安全保留，不会丢失。'}
              </p>
            </div>
          </div>
          {!isChunkStale && (
            <p className="text-xs font-studio-mono text-[var(--ink-muted)] bg-[var(--surface-subtle)] rounded-[var(--radius-md)] p-3 break-all">
              {this.state.error.message || 'Unknown error'}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            {!isChunkStale && (
              <Button variant="secondary" size="sm" onClick={() => this.setState({ error: null })}>
                重试当前视图
              </Button>
            )}
            <Button variant="primary" size="sm" icon="refresh" onClick={() => location.reload()}>
              {isChunkStale ? '立即加载最新版' : '刷新页面'}
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
