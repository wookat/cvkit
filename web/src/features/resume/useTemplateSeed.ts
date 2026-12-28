import { useEffect, useState } from 'react'
import { DEFAULT_TEMPLATE_ID } from '../../../../shared/templateCatalogMeta'
import { CATALOG_MAP } from './composer'
import type { TemplateSeed } from './renderContract'

export type { TemplateSeed }

const seeds = new Map<string, Promise<TemplateSeed>>()

export function loadTemplateSeed(templateId: string): Promise<TemplateSeed> {
  const cleanId = templateId.replace(/^cv-/, '')
  const id = cleanId in CATALOG_MAP ? cleanId : DEFAULT_TEMPLATE_ID
  let pending = seeds.get(id)
  if (!pending) {
    pending = fetch(`/seeds/tpl/${encodeURIComponent(id)}.json`).then(async r => {
      if (!r.ok) throw new Error(`Template ${id} failed to load (${r.status})`)
      const ct = r.headers.get('content-type') || ''
      if (ct && !ct.toLowerCase().includes('json')) {
        throw new Error(`Template ${id} seed unavailable`)
      }
      return r.json() as Promise<TemplateSeed>
    }).catch(e => { seeds.delete(id); throw e })
    seeds.set(id, pending)
  }
  return pending
}

export function useTemplateSeed(id: string) {
  const [result, setResult] = useState<{ id: string; seed?: TemplateSeed; error?: string }>({ id })
  useEffect(() => {
    let active = true
    if (id) loadTemplateSeed(id).then(seed => {
      if (active) setResult({ id, seed })
    }).catch(e => {
      if (active) setResult({ id, error: String(e.message || e) })
    })
    return () => { active = false }
  }, [id])
  return result.id === id ? result : { id }
}
