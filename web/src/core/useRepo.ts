// 统一混合仓库 Hook（替代 7 个页面重复书写 useMemo(() => createRepo(isAuthed))）
import { useMemo } from 'react'
import { useAuth } from './auth'
import { createRepo, type Repo } from './repo'

export function useRepo(): Repo {
  const { isAuthed } = useAuth()
  return useMemo(() => createRepo(isAuthed), [isAuthed])
}
