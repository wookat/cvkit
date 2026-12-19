// cvkit 前后端共享领域类型（单一事实源，消除组件间重复定义）
export type SectionKey = 'education' | 'internship' | 'project' | 'award' | 'skill' | 'selfeval' | 'other'

export interface SelectionRef {
  itemId: string
  variantId: string | null
  ord: number
}

export interface SelItem extends SelectionRef {
  contentMd: string
  section: string
  title: string
}

export interface MasterSummary {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  storage?: 'local' | 'cloud'
}

export interface MasterItem {
  id: string
  masterId: string
  section: string
  title: string
  sort: number
  metaJson?: string
  createdAt?: number
  updatedAt?: number
}

export interface ItemVariant {
  id: string
  itemId: string
  label: string
  contentMd: string
  createdAt?: number
}

export interface MasterBundle {
  items: MasterItem[]
  variantsByItem: Record<string, ItemVariant[]>
}

export interface ResumeSummary {
  id: string
  masterId: string | null
  templateId: string
  title: string
  targetJd?: string
  contentMd?: string
  targetPages?: number | null
  shared?: boolean
  createdAt?: number
  updatedAt?: number
  storage?: 'local' | 'cloud'
}

export interface ProgressRecord {
  id: string
  name: string
  post: string
  workLocation: string
  status: string
  channel: string
  link: string
  mark: string
  resumeId: string | null
  update_time: number
  storage?: 'local' | 'cloud'
}

export interface ProgressEvent {
  id?: number
  status: string
  time: number
}
