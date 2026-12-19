// Auth status transition guard: avoid silently downgrading signed-in users on transient network/5xx errors
export type AuthStatus = 'loading' | 'guest' | 'authenticated'

export function shouldDowngradeToGuest(prevStatus: AuthStatus, errStatus?: number): boolean {
  if (prevStatus !== 'authenticated') return true
  return errStatus === 401
}
