// 创作者自定义模板投稿弹窗：一键把当前排版样式 + 自定义 CSS + 示例内容投稿至官方模板库，审核通过后上架并署名
import { useEffect, useState } from 'react'
import type { CommunityTemplateItem } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { Alert, Badge, Button, Dialog, Icon, Input, Textarea } from '../../design-system'
import { serializePaperOpts } from './paperOpts'
import type { PaperOptions } from './renderContract'

const CATEGORIES = ['互联网技术', '产品运营', '金融商科', '学术考研', '设计创意', '体制国企', '海外外企', '通用'] as const

export default function TemplateSubmitDialog({
  open,
  onClose,
  baseTemplateId,
  defaultName,
  md,
  opts,
  primaryColor,
}: {
  open: boolean
  onClose: () => void
  baseTemplateId: string
  defaultName: string
  md: string
  opts: PaperOptions
  primaryColor: string
}) {
  const { isAuthed, login } = useAuth()
  const { toast } = useFeedback()

  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [category, setCategory] = useState<string>('通用')
  const [tagsRaw, setTagsRaw] = useState('原创, 极简')
  const [lang, setLang] = useState<'zh' | 'en' | 'bilingual'>('zh')
  const [submitting, setSubmitting] = useState(false)
  const [myList, setMyList] = useState<CommunityTemplateItem[]>([])

  useEffect(() => {
    if (!open) return
    setName(defaultName ? `${defaultName.slice(0, 24)} · 定制版` : '我的原创简历皮肤')
    if (isAuthed) {
      api
        .myTemplateSubmissions()
        .then(setMyList)
        .catch(() => {})
    }
  }, [open, defaultName, isAuthed])

  const handleSubmit = async () => {
    if (!isAuthed) {
      login()
      return
    }
    if (name.trim().length < 2) {
      toast('请填写至少 2 个字的模板名称', 'info')
      return
    }
    if (md.trim().length < 20) {
      toast('请先在编辑器中准备一份脱敏的示例简历正文再投稿', 'info')
      return
    }
    setSubmitting(true)
    try {
      const tags = tagsRaw
        .split(/[,，\s、]+/)
        .map(x => x.trim())
        .filter(Boolean)
        .slice(0, 6)
      const created = await api.submitCommunityTemplate({
        name: name.trim(),
        description: desc.trim(),
        baseTemplateId,
        category,
        tags,
        lang,
        paperSize: opts.paperSize === 'letter' ? 'letter' : 'a4',
        primaryColor,
        customCss: opts.customCss || '',
        sampleMd: md,
        paperOptsJson: serializePaperOpts(opts),
      })
      setMyList(prev => [created, ...prev])
      toast('投稿已提交！管理员审核通过后将自动上架「模板中心 · 社区原创」并展示你的署名', 'success')
      setDesc('')
    } catch (e: unknown) {
      toast(`投稿失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="投稿自定义模板至官方模板库"
      description="打包你当前的底层样式、配色、排版参数、自定义 CSS 与脱敏示例正文；审核通过后将上架模板广场并署名。"
      size="lg"
    >
      <div className="space-y-4 text-xs">
        {!isAuthed ? (
          <Alert tone="info" title="需要登录 Zalize 账号投稿">
            <div className="mt-2 flex items-center justify-between gap-3 flex-wrap">
              <span>登录后即可提交原创皮肤，并随时追踪审核进度与模板使用人数。</span>
              <Button variant="primary" size="sm" onClick={() => login()}>
                立即登录
              </Button>
            </div>
          </Alert>
        ) : (
          <div className="space-y-3">
            <Alert tone="warning" title="投稿前隐私提醒">
              当前编辑器的正文将作为该模板的公开示例内容展示给其他用户，请确保已将姓名、手机号、邮箱替换为脱敏示例（如「林知夏 · 138-0000-0000」）。
            </Alert>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">模板名称 *</label>
                <Input
                  value={name}
                  maxLength={48}
                  placeholder="如：青瓷极简算法校招版"
                  onChange={e => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">适用方向</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface-card)] text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--brand-ring)]"
                >
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">标签（逗号分隔，最多 6 个）</label>
                <Input
                  value={tagsRaw}
                  placeholder="极简, 校招, 单栏, 蓝灰"
                  onChange={e => setTagsRaw(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">语言版本</label>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]">
                  {(
                    [
                      ['zh', '中文'],
                      ['en', '英文'],
                      ['bilingual', '双语'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={lang === val}
                      onClick={() => setLang(val)}
                      className={`h-7 rounded-[4px] text-[11px] font-medium cursor-pointer ${
                        lang === val
                          ? 'bg-[var(--surface-card)] text-[var(--accent-fg)] border border-[var(--brand-ring)]/60'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--ink-secondary)]">设计说明（可选）</label>
              <Textarea
                rows={2}
                maxLength={300}
                placeholder="简述排版亮点、适合的人群或你写的自定义 CSS 特色…"
                value={desc}
                onChange={e => setDesc(e.target.value)}
              />
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-secondary)]">
              <span className="flex items-center gap-2 flex-wrap">
                <span>基底皮肤：<strong className="font-studio-mono text-[var(--ink-primary)]">{baseTemplateId}</strong></span>
                <span>·</span>
                <span>纸张：<strong>{opts.paperSize === 'letter' ? 'US Letter' : 'A4'}</strong></span>
                <span>·</span>
                <span>自定义 CSS：<strong>{opts.customCss ? `${opts.customCss.length} 字符` : '无'}</strong></span>
              </span>
              <Button variant="primary" size="sm" icon="upload" loading={submitting} onClick={() => void handleSubmit()}>
                提交审核入库
              </Button>
            </div>
          </div>
        )}

        {isAuthed && myList.length > 0 && (
          <div className="pt-3 border-t border-[var(--border-default)] space-y-2">
            <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">我的投稿记录（{myList.length}）</div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {myList.map(item => (
                <div
                  key={item.id}
                  className="px-2.5 py-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[var(--ink-primary)] truncate">{item.name}</span>
                      <Badge
                        tone={
                          item.status === 'approved'
                            ? 'success'
                            : item.status === 'rejected'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {item.status === 'approved' ? '已上架' : item.status === 'rejected' ? '未通过' : '审核中'}
                      </Badge>
                    </div>
                    {item.reviewNote && (
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">审核备注：{item.reviewNote}</div>
                    )}
                  </div>
                  {item.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteTemplateSubmission(item.id).catch(() => {})
                        setMyList(prev => prev.filter(x => x.id !== item.id))
                        toast('已撤回投稿')
                      }}
                      className="text-[11px] text-[var(--status-danger-fg)] hover:underline cursor-pointer shrink-0 inline-flex items-center gap-0.5"
                    >
                      <Icon name="trash" size={11.5} />
                      <span>撤回</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  )
}
