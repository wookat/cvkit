// RFC 9457 Problem Details 统一错误信封 + 结构化 JSON 日志（供 API 与渲染服务共用）
import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { ZodError } from 'zod'
import { BRAND } from '../../shared/brand'
import type { ApiProblem, ProblemFieldError } from '../../shared/types'

export type ErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'jwt_required'
  | 'token_required'
  | 'bridge_not_registered'
  | 'bridge_offline'
  | 'not_found'
  | 'validation_error'
  | 'payload_too_large'
  | 'unsupported_media_type'
  | 'quota_exceeded'
  | 'guest_quota_exceeded'
  | 'rate_limited'
  | 'llm_not_configured'
  | 'llm_upstream_error'
  | 'media_unavailable'
  | 'render_failed'
  | 'timeout'
  | 'internal_error'

const DEFAULT_TITLES: Record<ErrorCode, string> = {
  unauthorized: '未登录或会话已失效',
  forbidden: '无权执行此操作',
  jwt_required: '需要网页会话登录态',
  token_required: '需要个人 API 令牌鉴权',
  bridge_not_registered: '本地桥接设备尚未注册',
  bridge_offline: '本地桥接设备不在线',
  not_found: '请求的资源不存在',
  validation_error: '请求参数无效',
  payload_too_large: '文件体积超出限制',
  unsupported_media_type: '不支持的文件格式',
  quota_exceeded: '额度已达上限',
  guest_quota_exceeded: '免登录体验次数已用完',
  rate_limited: '操作过于频繁',
  llm_not_configured: 'AI 服务未配置',
  llm_upstream_error: 'AI 服务暂时不可用',
  media_unavailable: '图床服务暂不可用',
  render_failed: '渲染服务暂时不可用',
  timeout: '服务响应超时',
  internal_error: '服务内部错误',
}

export function zodFieldErrors(err: ZodError): ProblemFieldError[] {
  return err.issues.slice(0, 12).map(issue => ({
    field: issue.path.length ? issue.path.join('.') : 'body',
    message: issue.message,
  }))
}

export function problem(
  c: Context,
  status: ContentfulStatusCode,
  code: ErrorCode,
  detail: string,
  opts?: { title?: string; errors?: ProblemFieldError[] },
): Response {
  const requestId = (c.get('requestId') as string | undefined) || c.req.header('x-request-id') || `req_${crypto.randomUUID()}`
  const body: ApiProblem = {
    type: `${BRAND.defaultOrigin}/errors/${code}`,
    title: opts?.title || DEFAULT_TITLES[code],
    status,
    code,
    detail,
    requestId,
    ...(opts?.errors?.length ? { errors: opts.errors } : {}),
  }
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/problem+json; charset=utf-8',
      'x-request-id': requestId,
    },
  })
}

export function logJson(level: 'info' | 'warn' | 'error', event: string, fields: Record<string, unknown> = {}): void {
  const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log
  fn(JSON.stringify({ service: 'cvkit-api', level, event, ts: Date.now(), ...fields }))
}
