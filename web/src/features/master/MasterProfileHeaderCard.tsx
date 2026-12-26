// 大简历母库「个人档案名片」双模编辑器（结构化全量个人字段 + 头像上传 + 多张附件图片 + 自定义字段 + Markdown 源码双向同步；不含求职意向）
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  emptyMasterProfile,
  parseHeaderMdToProfile,
  POLITICAL_STATUS_PRESETS,
  serializeMasterProfileToHeaderMd,
  summarizeMasterProfile,
  type MasterProfileData,
} from '../../../../shared/masterProfile'
import { useFeedback } from '../../components/Feedback'
import { useI18n } from '../../core/i18n'
import { Badge, Button, Icon, Input, Tabs, Textarea } from '../../design-system'
import { uploadImageFile } from '../resume/useResumeExport'

const GENDER_PRESETS = ['男', '女'] as const

export default function MasterProfileHeaderCard({
  masterId,
  headerMd,
  saving,
  onSave,
  defaultOpen = false,
}: {
  masterId: string
  headerMd: string
  saving: boolean
  onSave: (nextHeaderMd: string) => Promise<void>
  defaultOpen?: boolean
}) {
  const { toast } = useFeedback()
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const extraImgInputRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(defaultOpen)
  const [mode, setMode] = useState<'form' | 'markdown'>('form')
  const [profile, setProfile] = useState<MasterProfileData>(() => parseHeaderMdToProfile(headerMd))
  const [rawMd, setRawMd] = useState(headerMd)
  const [dirty, setDirty] = useState(false)
  const [showIdCard, setShowIdCard] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [uploadingExtra, setUploadingExtra] = useState(false)

  useEffect(() => {
    setProfile(parseHeaderMdToProfile(headerMd))
    setRawMd(headerMd)
    setDirty(false)
  }, [masterId, headerMd])

  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const emailWarn =
    profile.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())
      ? '邮箱格式看起来不太完整，请核对'
      : undefined
  const phoneWarn =
    profile.phone.trim() && profile.phone.replace(/\D/g, '').length < 7
      ? '号码位数偏短，请核对'
      : undefined
  const idCardWarn =
    profile.idCard.trim() &&
    !/^(?:\d{17}[\dXx]|\d{6,14}\*{2,8}[\dXx]{2,4})$/.test(profile.idCard.replace(/\s+/g, ''))
      ? '建议使用 18 位标准身份证号或中间打星号脱敏格式（如 320102199604****1234）'
      : undefined

  const summaryText = useMemo(() => summarizeMasterProfile(headerMd), [headerMd])

  const patchProfile = (updater: (prev: MasterProfileData) => MasterProfileData) => {
    setProfile(prev => {
      const next = updater(prev)
      setRawMd(serializeMasterProfileToHeaderMd(next))
      return next
    })
    setDirty(true)
  }

  const handleModeChange = (nextMode: 'form' | 'markdown') => {
    if (nextMode === mode) return
    if (nextMode === 'markdown') {
      if (dirty) setRawMd(serializeMasterProfileToHeaderMd(profile))
    } else {
      setProfile(parseHeaderMdToProfile(rawMd))
    }
    setMode(nextMode)
  }

  const handleUploadAvatar = async (file: File) => {
    setUploadingAvatar(true)
    try {
      const { src, hosted } = await uploadImageFile(file, 'avatar')
      if (!hosted && src.length > 8_000) {
        toast('图床当前不可达，图片离线数据过大，请恢复网络后重新上传头像', 'error')
        return
      }
      patchProfile(prev => ({ ...prev, avatarUrl: src }))
      toast('头像已上传，记得点击「保存个人档案」', 'success')
    } catch (e: unknown) {
      toast(`头像上传失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleUploadExtraImages = async (files: FileList) => {
    const list = Array.from(files).slice(0, 8)
    if (!list.length) return
    setUploadingExtra(true)
    try {
      const uploaded: Array<{ caption: string; url: string }> = []
      let skippedOffline = 0
      for (const file of list) {
        const { src, hosted } = await uploadImageFile(file, 'inline')
        if (!hosted && src.length > 8_000) {
          skippedOffline++
          continue
        }
        const baseName = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 32) || '个人图片'
        uploaded.push({ caption: baseName, url: src })
      }
      if (uploaded.length > 0) {
        patchProfile(prev => ({
          ...prev,
          extraImages: [...prev.extraImages, ...uploaded].slice(0, 12),
        }))
        toast(`已添加 ${uploaded.length} 张图片，记得点击「保存个人档案」`, 'success')
      }
      if (skippedOffline > 0) {
        toast(`有 ${skippedOffline} 张图片因图床暂时不可达未能写入档案，请检查网络后重试`, 'error')
      }
    } catch (e: unknown) {
      toast(`图片上传失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    } finally {
      setUploadingExtra(false)
    }
  }

  const handleSaveClick = async () => {
    const nextMd = mode === 'form' ? serializeMasterProfileToHeaderMd(profile) : rawMd
    await onSave(nextMd)
    setRawMd(nextMd)
    setProfile(parseHeaderMdToProfile(nextMd))
    setDirty(false)
  }

  const handleReset = () => {
    setProfile(parseHeaderMdToProfile(headerMd))
    setRawMd(headerMd)
    setDirty(false)
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={async e => {
          const f = e.target.files?.[0]
          if (f) await handleUploadAvatar(f)
          e.target.value = ''
        }}
      />
      <input
        ref={extraImgInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={async e => {
          if (e.target.files?.length) await handleUploadExtraImages(e.target.files)
          e.target.value = ''
        }}
      />

      {/* 顶部折叠栏 */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          {profile.avatarUrl && (
            <img
              src={profile.avatarUrl}
              alt="个人头像"
              className="w-6 h-6 rounded-full object-cover border border-[var(--border-default)] shrink-0"
            />
          )}
          <Badge tone="success">{isEn ? 'Personal Profile' : '通用个人档案'}</Badge>
          <span className="text-[12.5px] font-medium text-[var(--ink-primary)] truncate">
            {summaryText ||
              (isEn
                ? 'Click to edit personal details (name, contact, links, avatar & photos; target role is set per derived resume)'
                : '点击补充个人基础档案（姓名、性别、手机号、党派、家庭地址、身份证、头像与图片；求职意向在派生简历时再填）')}
          </span>
          {dirty && <Badge tone="warning">{isEn ? 'Unsaved' : '未保存'}</Badge>}
        </div>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} className="text-[var(--ink-muted)] shrink-0" />
      </button>

      {open && (
        <div className="p-4 sm:p-5 pt-4 border-t border-[var(--border-default)] space-y-4 bg-[var(--surface-subtle)]/55">
          {/* 模式切换 + 无求职意向说明 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-[11.5px] text-[var(--ink-secondary)]">
              {isEn ? (
                <>
                  Store your full personal profile & photos here; <strong>target job objective varies per role and is excluded here</strong> — customize it when deriving a resume.
                </>
              ) : (
                <>
                  大简历存放你的全量个人基础信息与照片；<strong>求职意向随目标岗位而变，无需写在这里</strong>，按 JD 派生简历时再按岗位定制。
                </>
              )}
            </p>
            <Tabs
              size="sm"
              ariaLabel={isEn ? 'Profile edit mode' : '个人档案编辑模式'}
              value={mode}
              onChange={handleModeChange}
              options={[
                { value: 'form', label: isEn ? 'Profile Form' : '档案表单' },
                { value: 'markdown', label: isEn ? 'Markdown' : 'Markdown 源码' },
              ]}
            />
          </div>

          {mode === 'form' ? (
            <div className="space-y-4">
              {/* 1. 头像 + 基础身份 */}
              <div className="grid grid-cols-1 lg:grid-cols-[176px_minmax(0,1fr)] gap-4">
                {/* 个人头像上传卡 */}
                <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-3 flex flex-col items-center gap-2.5">
                  <div className="w-[92px] h-[114px] rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] overflow-hidden flex items-center justify-center">
                    {profile.avatarUrl ? (
                      <img src={profile.avatarUrl} alt="个人头像预览" className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[var(--ink-muted)]">
                        <Icon name="user" size={22} />
                        <span className="text-[10.5px]">未上传头像</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 w-full">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon="upload"
                      className="flex-1"
                      loading={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {profile.avatarUrl ? '更换头像' : '上传头像'}
                    </Button>
                    {profile.avatarUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon="trash"
                        aria-label="移除头像"
                        onClick={() => patchProfile(prev => ({ ...prev, avatarUrl: '' }))}
                      />
                    )}
                  </div>
                  <Input
                    controlSize="sm"
                    aria-label="头像图片地址"
                    placeholder="或粘贴图片链接（支持 https://）"
                    value={profile.avatarUrl.startsWith('data:') ? '' : profile.avatarUrl}
                    onChange={e => patchProfile(prev => ({ ...prev, avatarUrl: e.target.value }))}
                  />
                </div>

                {/* 基础身份字段组 */}
                <div className="space-y-3">
                  <div className="text-[12px] font-semibold text-[var(--ink-primary)]">基础身份信息</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    <Input
                      controlSize="sm"
                      label="姓名"
                      placeholder="如 陈知行"
                      value={profile.name}
                      onChange={e => patchProfile(prev => ({ ...prev, name: e.target.value }))}
                    />
                    <div className="space-y-1">
                      <Input
                        controlSize="sm"
                        label="性别"
                        placeholder="男 / 女"
                        value={profile.gender}
                        onChange={e => patchProfile(prev => ({ ...prev, gender: e.target.value }))}
                      />
                      <div className="flex items-center gap-1">
                        {GENDER_PRESETS.map(g => (
                          <button
                            key={g}
                            type="button"
                            aria-pressed={profile.gender === g}
                            onClick={() => patchProfile(prev => ({ ...prev, gender: g }))}
                            className={`px-2 py-0.5 rounded-[var(--radius-sm)] text-[10.5px] cursor-pointer transition-colors ${
                              profile.gender === g
                                ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                                : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      controlSize="sm"
                      label="出生年月"
                      placeholder="如 1998.06"
                      value={profile.birthDate}
                      onChange={e => patchProfile(prev => ({ ...prev, birthDate: e.target.value }))}
                    />
                    <Input
                      controlSize="sm"
                      label="民族"
                      placeholder="如 汉族"
                      value={profile.ethnicity}
                      onChange={e => patchProfile(prev => ({ ...prev, ethnicity: e.target.value }))}
                    />
                    <Input
                      controlSize="sm"
                      label="籍贯"
                      placeholder="如 浙江杭州"
                      value={profile.hometown}
                      onChange={e => patchProfile(prev => ({ ...prev, hometown: e.target.value }))}
                    />
                    <Input
                      controlSize="sm"
                      label="婚姻状况（可选）"
                      placeholder="如 未婚 / 已婚"
                      value={profile.maritalStatus}
                      onChange={e => patchProfile(prev => ({ ...prev, maritalStatus: e.target.value }))}
                    />
                  </div>

                  {/* 党派 / 政治面貌 + 快捷选择 */}
                  <div className="space-y-1.5">
                    <Input
                      controlSize="sm"
                      label="党派 / 政治面貌"
                      placeholder="如 中共党员 / 共青团员 / 群众 / 民主党派"
                      value={profile.politicalStatus}
                      onChange={e => patchProfile(prev => ({ ...prev, politicalStatus: e.target.value }))}
                    />
                    <div className="flex items-center gap-1 flex-wrap">
                      {POLITICAL_STATUS_PRESETS.map(p => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={profile.politicalStatus === p}
                          onClick={() => patchProfile(prev => ({ ...prev, politicalStatus: p }))}
                          className={`px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] cursor-pointer transition-colors ${
                            profile.politicalStatus === p
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                              : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. 联系方式、家庭地址与证件 */}
              <div className="pt-3 border-t border-[var(--border-default)] space-y-2.5">
                <div className="text-[12px] font-semibold text-[var(--ink-primary)]">联系方式、家庭地址与证件</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  <Input
                    controlSize="sm"
                    label="手机号"
                    hint={phoneWarn}
                    placeholder="如 138-0000-0000"
                    value={profile.phone}
                    onChange={e => patchProfile(prev => ({ ...prev, phone: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="电子邮箱"
                    hint={emailWarn}
                    placeholder="name@example.com"
                    value={profile.email}
                    onChange={e => patchProfile(prev => ({ ...prev, email: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="微信号"
                    placeholder="微信 ID"
                    value={profile.wechat}
                    onChange={e => patchProfile(prev => ({ ...prev, wechat: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="现居城市"
                    placeholder="如 上海 / 北京 / 深圳"
                    value={profile.city}
                    onChange={e => patchProfile(prev => ({ ...prev, city: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="家庭地址（仅存个人大简历，派生投递简历默认仅保留城市）"
                    placeholder="详细家庭或通讯地址"
                    wrapperClassName="sm:col-span-2 lg:col-span-2"
                    value={profile.address}
                    onChange={e => patchProfile(prev => ({ ...prev, address: e.target.value }))}
                  />
                  <div className="sm:col-span-2 lg:col-span-3 flex items-end gap-2">
                    <Input
                      controlSize="sm"
                      type={showIdCard ? 'text' : 'password'}
                      label="身份证号（仅存个人大简历，派生简历与 AI 对话自动脱敏隐藏）"
                      hint={idCardWarn}
                      placeholder="18 位身份证号（可留空或打星号脱敏填写）"
                      wrapperClassName="flex-1 min-w-0"
                      value={profile.idCard}
                      onChange={e => patchProfile(prev => ({ ...prev, idCard: e.target.value }))}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={showIdCard ? 'eye-off' : 'eye'}
                      aria-label={showIdCard ? '隐藏身份证号' : '显示身份证号'}
                      className={idCardWarn ? 'mb-5 shrink-0' : 'shrink-0'}
                      onClick={() => setShowIdCard(v => !v)}
                    >
                      {showIdCard ? '隐藏' : '明文'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* 3. 主页与社交链接 */}
              <div className="pt-3 border-t border-[var(--border-default)] space-y-2.5">
                <div className="text-[12px] font-semibold text-[var(--ink-primary)]">主页与社交链接</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <Input
                    controlSize="sm"
                    label="GitHub"
                    placeholder="github.com/username"
                    value={profile.github}
                    onChange={e => patchProfile(prev => ({ ...prev, github: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="个人主页 / 博客"
                    placeholder="https://your-site.com"
                    value={profile.website}
                    onChange={e => patchProfile(prev => ({ ...prev, website: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="LinkedIn / 学术主页"
                    placeholder="linkedin.com/in/... 或 Google Scholar"
                    value={profile.linkedin}
                    onChange={e => patchProfile(prev => ({ ...prev, linkedin: e.target.value }))}
                  />
                </div>
              </div>

              {/* 4. 自定义扩展字段 */}
              <div className="pt-3 border-t border-[var(--border-default)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[var(--ink-primary)]">自定义个人字段（驾照 / 英语等级 / 邮编 / 紧急联系人等）</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="plus"
                    onClick={() =>
                      patchProfile(prev => ({
                        ...prev,
                        customFields: [...prev.customFields, { label: '', value: '' }],
                      }))
                    }
                  >
                    添加字段
                  </Button>
                </div>
                {profile.customFields.length > 0 && (
                  <div className="space-y-2">
                    {profile.customFields.map((field, idx) => (
                      <div key={idx} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] gap-2 items-center">
                        <Input
                          controlSize="sm"
                          aria-label={`自定义字段名称 ${idx + 1}`}
                          placeholder="字段名，如 驾照"
                          value={field.label}
                          onChange={e =>
                            patchProfile(prev => ({
                              ...prev,
                              customFields: prev.customFields.map((f, i) => (i === idx ? { ...f, label: e.target.value } : f)),
                            }))
                          }
                        />
                        <Input
                          controlSize="sm"
                          aria-label={`自定义字段内容 ${idx + 1}`}
                          placeholder="内容，如 C1"
                          value={field.value}
                          onChange={e =>
                            patchProfile(prev => ({
                              ...prev,
                              customFields: prev.customFields.map((f, i) => (i === idx ? { ...f, value: e.target.value } : f)),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon="trash"
                          aria-label="删除该字段"
                          onClick={() =>
                            patchProfile(prev => ({
                              ...prev,
                              customFields: prev.customFields.filter((_, i) => i !== idx),
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 5. 其他图片（生活照 / 证书 / 奖状 / 二维码 / 作品图） */}
              <div className="pt-3 border-t border-[var(--border-default)] space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="text-[12px] font-semibold text-[var(--ink-primary)]">
                      其他图片（个人生活照 / 资格证书 / 奖状 / 微信二维码 / 作品展示图）
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      图片将随大简历一同展示与归档（派生投递简历默认不带入附件图）；图床为公开短链，请勿上传真实身份证原件照片。
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="image"
                    loading={uploadingExtra}
                    onClick={() => extraImgInputRef.current?.click()}
                  >
                    上传图片
                  </Button>
                </div>

                {profile.extraImages.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {profile.extraImages.map((img, idx) => (
                      <div
                        key={`${img.url}-${idx}`}
                        className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 space-y-2"
                      >
                        <div className="h-28 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--border-default)] overflow-hidden flex items-center justify-center">
                          <img src={img.url} alt={img.caption || '个人图片'} className="max-h-full max-w-full object-contain" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Input
                            controlSize="sm"
                            aria-label={`图片说明 ${idx + 1}`}
                            placeholder="图片标题/说明"
                            value={img.caption}
                            onChange={e =>
                              patchProfile(prev => ({
                                ...prev,
                                extraImages: prev.extraImages.map((item, i) =>
                                  i === idx ? { ...item, caption: e.target.value } : item,
                                ),
                              }))
                            }
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            icon="trash"
                            aria-label="删除图片"
                            onClick={() =>
                              patchProfile(prev => ({
                                ...prev,
                                extraImages: prev.extraImages.filter((_, i) => i !== idx),
                              }))
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--border-default)] px-3 py-3 text-[11.5px] text-[var(--ink-muted)] flex items-center justify-between gap-2">
                    <span>暂未添加其他图片，可随时上传荣誉证书、校徽、作品截图或微信二维码。</span>
                    <Button variant="ghost" size="sm" icon="plus" onClick={() => extraImgInputRef.current?.click()}>
                      选择图片
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Textarea
              label="个人档案名片 Markdown（CVMD 1.0 源码，支持 :phone: / :email: / :wechat: / :home: / ![个人头像](/i/...)）"
              className="h-44 font-studio-mono text-xs"
              placeholder={serializeMasterProfileToHeaderMd({
                ...emptyMasterProfile(),
                name: '陈知行',
                gender: '男',
                politicalStatus: '中共党员',
                phone: '138-0000-0000',
                email: 'name@example.com',
                address: '上海市浦东新区…',
              })}
              value={rawMd}
              onChange={e => {
                setRawMd(e.target.value)
                setDirty(true)
              }}
            />
          )}

          {/* 底部保存操作 */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[var(--border-default)]">
            <span className="text-[11px] text-[var(--ink-muted)]">
              {dirty ? '有未保存的个人档案改动' : '保存后将即时同步至大简历预览与时间线'}
            </span>
            <div className="flex items-center gap-2">
              {dirty && (
                <Button variant="secondary" size="sm" onClick={handleReset}>
                  撤销修改
                </Button>
              )}
              <Button variant="primary" size="sm" loading={saving} onClick={() => void handleSaveClick()}>
                保存个人档案
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
