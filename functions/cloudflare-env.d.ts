// Minimal Cloudflare Pages / Workers runtime ambient types for root tsc --noEmit
interface D1Result<T = Record<string, unknown>> {
  results?: T[]
  success: boolean
  meta?: { changes?: number; duration?: number; last_row_id?: number }
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>
  raw<T = unknown[]>(): Promise<T[]>
  run(): Promise<D1Result>
}

interface D1Database {
  prepare(query: string): D1PreparedStatement
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>
}

interface KVNamespace {
  get(key: string, type?: 'text'): Promise<string | null>
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>
  get<T = unknown>(key: string, type: 'json'): Promise<T | null>
  put(key: string, value: string | ArrayBuffer | ArrayBufferView | ReadableStream, options?: { expirationTtl?: number }): Promise<void>
  delete(key: string): Promise<void>
}

interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void
  passThroughOnException(): void
  props: Record<string, unknown>
}

interface EventContext<Env = unknown, P extends string = string, Data = Record<string, unknown>> {
  request: Request
  env: Env
  params: Record<P, string | string[]>
  waitUntil(promise: Promise<unknown>): void
  passThroughOnException(): void
  next(input?: Request | string, init?: RequestInit): Promise<Response>
  data: Data
}

type PagesFunction<Env = unknown, Params extends string = string, Data extends Record<string, unknown> = Record<string, unknown>> = (
  context: EventContext<Env, Params, Data>,
) => Response | Promise<Response>
