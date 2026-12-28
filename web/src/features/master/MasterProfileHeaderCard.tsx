// 大简历母库「个人档案名片」双模编辑器（结构化全量个人+学术字段 + 头像上传 + 多张附件图片 + 常用自定义字段 + Markdown 源码双向同步；不含求职意向）
import { useEffect, useMemo, useRef, useState } from 'react'
import { getProfileNormForLocale } from '../../../../shared/localeRegion'
import {
  CUSTOM_FIELD_PRESETS,
  DEGREE_PRESETS,
  emptyMasterProfile,
  parseHeaderMdToProfile,
  POLITICAL_STATUS_PRESETS,
  serializeMasterProfileToHeaderMd,
  summarizeMasterProfile,
  type MasterProfileData,
} from '../../../../shared/masterProfile'
import { useFeedback } from '../../components/Feedback'
import { useI18n } from '../../core/i18n'
import { WORKSPACE_COPY } from '../../core/workspaceCopy'
import { Badge, Button, Icon, Input, Tabs, Textarea } from '../../design-system'
import { uploadImageFile } from '../resume/useResumeExport'

const REGION_PLACEHOLDERS: Readonly<
  Record<
    string,
    { phone: string; city: string; langAuth: string; degree: string; exp: string; cert: string }
  >
> = {
  cn: {
    phone: '如 138-0000-0000',
    city: '如 上海 / 北京 / 深圳',
    langAuth: 'CET-6 / IELTS 7.5',
    degree: '如 硕士研究生 / 博士在读',
    exp: '如 2026 届应届 / 5 年工作经验',
    cert: 'CPA / 中级工程师 / PMP',
  },
  'zh-tw': {
    phone: '0912-345-678',
    city: '台北市 / 新竹市 / 香港',
    langAuth: 'TOEIC 900 / IELTS 7.5',
    degree: '碩士 / 學士 / 博士',
    exp: '應屆畢業 / 5 年經驗',
    cert: 'AWS / PMP / CPA',
  },
  jp: {
    phone: '090-1234-5678',
    city: '東京都渋谷区',
    langAuth: 'TOEIC 880 / JLPT N1',
    degree: '修士 / 学士 / 博士',
    exp: '実務経験 5 年',
    cert: '応用情報技術者 / AWS',
  },
  kr: {
    phone: '010-1234-5678',
    city: '서울특별시 강남구',
    langAuth: 'TOEIC 920 / OPIc IH',
    degree: '석사 / 학사 / 박사',
    exp: '경력 5년',
    cert: '정보처리기사 / AWS',
  },
  eu: {
    phone: '+49 170 1234567',
    city: 'Berlin / Paris / Zurich',
    langAuth: 'EU Work Permit / C1 English',
    degree: 'M.Sc. / B.Sc. / Ph.D.',
    exp: '5+ years',
    cert: 'AWS / PMP / CFA',
  },
  intl: {
    phone: '+1 (555) 000-0000',
    city: 'San Francisco, CA / London',
    langAuth: 'US Citizen / Authorized to work',
    degree: 'M.S. / B.S. / Ph.D.',
    exp: '5+ years',
    cert: 'CPA / AWS / PMP',
  },
}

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
  const { locale, isZh } = useI18n()
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const pf = wc.profile
  const regionNorm = getProfileNormForLocale(locale)
  const regionPh = REGION_PLACEHOLDERS[regionNorm] ?? REGION_PLACEHOLDERS.intl
  const isMainlandCn = regionNorm === 'cn'
  const isPhotoFreeDefault = regionNorm === 'intl'
  const visaLabel = isZh ? '工作许可 / 签证状态' : 'Work Authorization / Visa'
  const visaPlaceholder = isMainlandCn ? '如 中国公民 / 港澳通行 / 可办工签' : regionPh.langAuth
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const extraImgInputRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(defaultOpen)
  const [mode, setMode] = useState<'form' | 'markdown'>('form')
  const [profile, setProfile] = useState<MasterProfileData>(() => parseHeaderMdToProfile(headerMd))
  const [rawMd, setRawMd] = useState(headerMd)
  const [dirty, setDirty] = useState(false)
  const [showIdCard, setShowIdCard] = useState(false)
  const [showAvatarUrlInput, setShowAvatarUrlInput] = useState(false)
  const [showRegionalExtra, setShowRegionalExtra] = useState(false)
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
      ? isZh
        ? '邮箱格式看起来不太完整，请核对'
        : 'Email format looks incomplete'
      : undefined
  const phoneWarn =
    profile.phone.trim() && profile.phone.replace(/\D/g, '').length < 7
      ? isZh
        ? '号码位数偏短，请核对'
        : 'Phone number looks too short'
      : undefined
  const idCardWarn =
    profile.idCard.trim() &&
    !/^(?:\d{17}[\dXx]|\d{6,14}\*{2,8}[\dXx]{2,4})$/.test(profile.idCard.replace(/\s+/g, ''))
      ? isZh
        ? '建议使用 18 位标准身份证号或中间打星号脱敏格式（如 320102199604****1234）'
        : 'Use standard ID format or masked digits'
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
    <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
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
        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {profile.avatarUrl && (
            <img
              src={profile.avatarUrl}
              alt={pf.badge}
              className="w-7 h-7 rounded-full object-cover object-top border border-[var(--border-default)] shrink-0"
            />
          )}
          <Badge tone="accent">{pf.badge}</Badge>
          <span className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
            {summaryText || pf.summaryEmpty}
          </span>
          {dirty && <Badge tone="warning">{wc.common.unsaved}</Badge>}
        </div>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} className="text-[var(--ink-muted)] shrink-0" />
      </button>

      {open && (
        <div className="p-4 sm:p-6 border-t border-[var(--border-default)] space-y-5 sm:space-y-6 bg-[var(--surface-card)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
                <Icon name="lock" size={12.5} className="shrink-0" />
                <span>{pf.privacyNote}</span>
              </div>
              <p className="text-[11.5px] text-[var(--ink-secondary)] leading-relaxed">{pf.regionNormNote}</p>
            </div>
            <div className="shrink-0 self-start sm:self-center">
              <Tabs
                size="sm"
                ariaLabel={pf.badge}
                value={mode}
                onChange={handleModeChange}
                options={[
                  { value: 'form', label: pf.modeForm },
                  { value: 'markdown', label: pf.modeMarkdown },
                ]}
              />
            </div>
          </div>

          {mode === 'form' ? (
            <div className="space-y-6">
              {/* 1. 头像（按地区合规规范：欧美默认收起，中日韩台欧按惯例展示） + 基础身份与学历 */}
              <div
                className={
                  !isPhotoFreeDefault || showRegionalExtra
                    ? 'grid grid-cols-1 lg:grid-cols-[196px_minmax(0,1fr)] gap-5 sm:gap-6 items-start'
                    : 'space-y-3.5'
                }
              >
                {(!isPhotoFreeDefault || showRegionalExtra) && (
                  <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/55 p-4 flex flex-col items-center gap-3">
                    <div className="w-[104px] h-[130px] rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden flex items-center justify-center">
                      {profile.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={pf.badge}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-[var(--ink-muted)] px-2 text-center">
                          <Icon name="user" size={24} />
                          <span className="text-[11px]">{pf.noPhoto}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 w-full">
                      <Button
                        variant="accent"
                        size="sm"
                        icon="upload"
                        className="flex-1"
                        loading={uploadingAvatar}
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        {profile.avatarUrl ? pf.replacePhoto : pf.uploadPhoto}
                      </Button>
                      {profile.avatarUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon="trash"
                          aria-label={wc.common.delete}
                          onClick={() => patchProfile(prev => ({ ...prev, avatarUrl: '' }))}
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAvatarUrlInput(v => !v)}
                      className="text-[11px] text-[var(--ink-muted)] hover:text-[var(--accent-fg)] cursor-pointer transition-colors"
                    >
                      {showAvatarUrlInput ? pf.hidePhotoUrl : pf.pastePhotoUrl}
                    </button>
                    {showAvatarUrlInput && (
                      <Input
                        controlSize="sm"
                        aria-label={pf.pastePhotoUrl}
                        placeholder="https://... / /i/..."
                        value={profile.avatarUrl.startsWith('data:') ? '' : profile.avatarUrl}
                        onChange={e => patchProfile(prev => ({ ...prev, avatarUrl: e.target.value }))}
                      />
                    )}
                  </div>
                )}

                {/* 基础身份与学历概览 */}
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Icon name="user" size={14} className="text-[var(--accent-fg)]" />
                      <span className="text-[13px] font-semibold text-[var(--ink-primary)]">{pf.sectionBasic}</span>
                    </div>
                    {!isMainlandCn && (
                      <button
                        type="button"
                        onClick={() => setShowRegionalExtra(v => !v)}
                        className="text-[11.5px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer"
                      >
                        {showRegionalExtra ? pf.hideExtraFields : pf.showExtraFields}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <Input
                      controlSize="sm"
                      label={pf.name}
                      placeholder={pf.namePh}
                      value={profile.name}
                      onChange={e => patchProfile(prev => ({ ...prev, name: e.target.value }))}
                    />
                    <Input
                      controlSize="sm"
                      label={pf.altName}
                      placeholder={pf.altNamePh}
                      value={profile.englishName}
                      onChange={e => patchProfile(prev => ({ ...prev, englishName: e.target.value }))}
                    />
                    {(!isPhotoFreeDefault || showRegionalExtra) && (
                      <div className="space-y-1.5">
                        <Input
                          controlSize="sm"
                          label={pf.gender}
                          placeholder={isMainlandCn ? '男 / 女' : ''}
                          value={profile.gender}
                          onChange={e => patchProfile(prev => ({ ...prev, gender: e.target.value }))}
                        />
                        {isMainlandCn && (
                          <div className="flex items-center gap-1.5">
                            {GENDER_PRESETS.map(g => (
                              <button
                                key={g}
                                type="button"
                                aria-pressed={profile.gender === g}
                                onClick={() => patchProfile(prev => ({ ...prev, gender: g }))}
                                className={`px-2.5 py-0.5 rounded-full text-[11px] cursor-pointer transition-colors ${
                                  profile.gender === g
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                                }`}
                              >
                                {g}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {(!isPhotoFreeDefault || showRegionalExtra) && (
                      <Input
                        controlSize="sm"
                        label={pf.birthDate}
                        placeholder="1998-06"
                        value={profile.birthDate}
                        onChange={e => patchProfile(prev => ({ ...prev, birthDate: e.target.value }))}
                      />
                    )}
                    {(isMainlandCn || showRegionalExtra) && (
                      <>
                        <Input
                          controlSize="sm"
                          label={pf.ethnicity}
                          placeholder={isMainlandCn ? '如 汉族' : ''}
                          value={profile.ethnicity}
                          onChange={e => patchProfile(prev => ({ ...prev, ethnicity: e.target.value }))}
                        />
                        <Input
                          controlSize="sm"
                          label={pf.hometown}
                          placeholder={isMainlandCn ? '如 浙江杭州' : ''}
                          value={profile.hometown}
                          onChange={e => patchProfile(prev => ({ ...prev, hometown: e.target.value }))}
                        />
                        <Input
                          controlSize="sm"
                          label={pf.hukou}
                          placeholder={isMainlandCn ? '上海 / 北京' : ''}
                          value={profile.hukou}
                          onChange={e => patchProfile(prev => ({ ...prev, hukou: e.target.value }))}
                        />
                        <Input
                          controlSize="sm"
                          label={pf.marital}
                          placeholder={isMainlandCn ? '未婚 / 已婚' : ''}
                          value={profile.maritalStatus}
                          onChange={e => patchProfile(prev => ({ ...prev, maritalStatus: e.target.value }))}
                        />
                        <Input
                          controlSize="sm"
                          label={pf.health}
                          placeholder={isMainlandCn ? '健康' : ''}
                          value={profile.healthStatus}
                          onChange={e => patchProfile(prev => ({ ...prev, healthStatus: e.target.value }))}
                        />
                      </>
                    )}
                    <div className="space-y-1.5">
                      <Input
                        controlSize="sm"
                        label={pf.highestDegree}
                        placeholder={regionPh.degree}
                        value={profile.highestDegree}
                        onChange={e => patchProfile(prev => ({ ...prev, highestDegree: e.target.value }))}
                      />
                      {isMainlandCn && (
                        <div className="flex items-center gap-1 flex-wrap">
                          {DEGREE_PRESETS.map(d => (
                            <button
                              key={d}
                              type="button"
                              aria-pressed={profile.highestDegree === d}
                              onClick={() => patchProfile(prev => ({ ...prev, highestDegree: d }))}
                              className={`px-2 py-0.5 rounded-full text-[10.5px] cursor-pointer transition-colors ${
                                profile.highestDegree === d
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <Input
                      controlSize="sm"
                      label={pf.school}
                      placeholder={isMainlandCn ? '如 浙江大学' : ''}
                      value={profile.graduationSchool}
                      onChange={e => patchProfile(prev => ({ ...prev, graduationSchool: e.target.value }))}
                    />
                    <Input
                      controlSize="sm"
                      label={pf.major}
                      placeholder={isMainlandCn ? '如 计算机科学与技术' : ''}
                      value={profile.major}
                      onChange={e => patchProfile(prev => ({ ...prev, major: e.target.value }))}
                    />
                    <Input
                      controlSize="sm"
                      label={pf.experienceYears}
                      placeholder={regionPh.exp}
                      value={profile.experienceYears}
                      onChange={e => patchProfile(prev => ({ ...prev, experienceYears: e.target.value }))}
                    />
                    <Input
                      controlSize="sm"
                      label={pf.titleCert}
                      placeholder={regionPh.cert}
                      wrapperClassName="sm:col-span-2"
                      value={profile.professionalTitle}
                      onChange={e => patchProfile(prev => ({ ...prev, professionalTitle: e.target.value }))}
                    />
                  </div>

                  {/* 政治面貌（中国大陆规范默认显示，其他地区收起至可选扩展） */}
                  {(isMainlandCn || showRegionalExtra) && (
                    <div className="space-y-1.5 pt-0.5">
                      <Input
                        controlSize="sm"
                        label={pf.political}
                        placeholder={isMainlandCn ? '如 中共党员 / 共青团员 / 群众 / 民主党派' : ''}
                        value={profile.politicalStatus}
                        onChange={e => patchProfile(prev => ({ ...prev, politicalStatus: e.target.value }))}
                      />
                      {isMainlandCn && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {POLITICAL_STATUS_PRESETS.map(p => (
                            <button
                              key={p}
                              type="button"
                              aria-pressed={profile.politicalStatus === p}
                              onClick={() => patchProfile(prev => ({ ...prev, politicalStatus: p }))}
                              className={`px-2.5 py-0.5 rounded-full text-[11px] cursor-pointer transition-colors ${
                                profile.politicalStatus === p
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 2. 联系方式与地址（中国大陆显示微信/QQ/身份证，其他地区默认隐藏以免不合规） */}
              <div className="pt-5 border-t border-[var(--border-default)] space-y-3">
                <div className="flex items-center gap-2">
                  <Icon name="shield" size={14} className="text-[var(--accent-fg)]" />
                  <span className="text-[13px] font-semibold text-[var(--ink-primary)]">{pf.sectionContact}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Input
                    controlSize="sm"
                    label={pf.phone}
                    hint={phoneWarn}
                    placeholder={regionPh.phone}
                    value={profile.phone}
                    onChange={e => patchProfile(prev => ({ ...prev, phone: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.email}
                    hint={emailWarn}
                    placeholder="name@example.com"
                    value={profile.email}
                    onChange={e => patchProfile(prev => ({ ...prev, email: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.city}
                    placeholder={regionPh.city}
                    value={profile.city}
                    onChange={e => patchProfile(prev => ({ ...prev, city: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={visaLabel}
                    placeholder={visaPlaceholder}
                    value={profile.visaStatus}
                    onChange={e => patchProfile(prev => ({ ...prev, visaStatus: e.target.value }))}
                  />
                  {(isMainlandCn || showRegionalExtra) && (
                    <>
                      <Input
                        controlSize="sm"
                        label={pf.wechat}
                        placeholder="WeChat ID"
                        value={profile.wechat}
                        onChange={e => patchProfile(prev => ({ ...prev, wechat: e.target.value }))}
                      />
                      <Input
                        controlSize="sm"
                        label={pf.qq}
                        placeholder="88261024"
                        value={profile.qq}
                        onChange={e => patchProfile(prev => ({ ...prev, qq: e.target.value }))}
                      />
                    </>
                  )}
                  <Input
                    controlSize="sm"
                    label={pf.address}
                    title={pf.privacyNote}
                    placeholder={isMainlandCn ? '详细通讯地址' : ''}
                    wrapperClassName="sm:col-span-2"
                    value={profile.address}
                    onChange={e => patchProfile(prev => ({ ...prev, address: e.target.value }))}
                  />
                  {(isMainlandCn || showRegionalExtra) && (
                    <div className="sm:col-span-2 lg:col-span-4 flex items-end gap-2">
                      <Input
                        controlSize="sm"
                        type={showIdCard ? 'text' : 'password'}
                        label={pf.idCard}
                        title={pf.privacyNote}
                        hint={isMainlandCn ? idCardWarn : undefined}
                        placeholder={isMainlandCn ? '18 位身份证号' : ''}
                        wrapperClassName="flex-1 min-w-0"
                        value={profile.idCard}
                        onChange={e => patchProfile(prev => ({ ...prev, idCard: e.target.value }))}
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={showIdCard ? 'eye-off' : 'eye'}
                        aria-label={pf.idCard}
                        className={isMainlandCn && idCardWarn ? 'mb-5 shrink-0' : 'shrink-0'}
                        onClick={() => setShowIdCard(v => !v)}
                      >
                        {showIdCard ? wc.common.close : '•••'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* 3. 学术与科研档案 */}
              <div className="pt-5 border-t border-[var(--border-default)] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Icon name="book-open" size={14} className="text-[var(--accent-fg)]" />
                    <span className="text-[13px] font-semibold text-[var(--ink-primary)]">{pf.sectionAcademic}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <Input
                    controlSize="sm"
                    label={pf.researchFocus}
                    placeholder="Distributed Systems · Document AI"
                    value={profile.researchInterests}
                    onChange={e => patchProfile(prev => ({ ...prev, researchInterests: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.advisorLab}
                    placeholder={isMainlandCn ? '如 浙江大学 CAD&CG 国家重点实验室 · 张教授' : 'e.g. CSAIL / Prof. Jane Doe'}
                    value={profile.labAffiliation}
                    onChange={e => patchProfile(prev => ({ ...prev, labAffiliation: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.languages}
                    placeholder="IELTS 7.5 · TOEFL 108 · GRE 328"
                    value={profile.languageScores}
                    onChange={e => patchProfile(prev => ({ ...prev, languageScores: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.googleScholar}
                    placeholder="scholar.google.com/citations?user=..."
                    value={profile.googleScholar}
                    onChange={e => patchProfile(prev => ({ ...prev, googleScholar: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.orcid}
                    placeholder="0000-0002-1234-5678"
                    value={profile.orcid}
                    onChange={e => patchProfile(prev => ({ ...prev, orcid: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="ResearchGate / arXiv / DBLP"
                    placeholder="researchgate.net/profile/..."
                    value={profile.researchGate}
                    onChange={e => patchProfile(prev => ({ ...prev, researchGate: e.target.value }))}
                  />
                </div>
              </div>

              {/* 4. 主页、代码与作品集链接 */}
              <div className="pt-5 border-t border-[var(--border-default)] space-y-3">
                <div className="flex items-center gap-2">
                  <Icon name="link" size={14} className="text-[var(--accent-fg)]" />
                  <span className="text-[13px] font-semibold text-[var(--ink-primary)]">{pf.sectionLinks}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Input
                    controlSize="sm"
                    label={pf.github}
                    placeholder="github.com/username"
                    value={profile.github}
                    onChange={e => patchProfile(prev => ({ ...prev, github: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.website}
                    placeholder="https://your-site.com"
                    value={profile.website}
                    onChange={e => patchProfile(prev => ({ ...prev, website: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label={pf.linkedin}
                    placeholder="linkedin.com/in/..."
                    value={profile.linkedin}
                    onChange={e => patchProfile(prev => ({ ...prev, linkedin: e.target.value }))}
                  />
                  <Input
                    controlSize="sm"
                    label="Portfolio / Kaggle"
                    placeholder="behance.net/... / kaggle.com/..."
                    value={profile.portfolio}
                    onChange={e => patchProfile(prev => ({ ...prev, portfolio: e.target.value }))}
                  />
                </div>
              </div>

              {/* 5. 自定义扩展字段（带快捷预设胶囊） */}
              <div className="pt-5 border-t border-[var(--border-default)] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                    {isZh ? '更多自定义字段' : 'Custom Fields'}
                  </span>
                  <Button
                    variant="accent"
                    size="sm"
                    icon="plus"
                    onClick={() =>
                      patchProfile(prev => ({
                        ...prev,
                        customFields: [...prev.customFields, { label: '', value: '' }],
                      }))
                    }
                  >
                    {isZh ? '添加自定义行' : 'Add Custom Field'}
                  </Button>
                </div>

                {/* 快捷一键添常用字段 */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-[var(--ink-muted)]">{isZh ? '快捷添加：' : 'Quick add:'}</span>
                  {(isZh
                    ? CUSTOM_FIELD_PRESETS
                    : ([
                        { label: 'Availability', placeholder: 'e.g. Immediate / 2 weeks notice' },
                        { label: 'Security Clearance', placeholder: 'e.g. Public Trust / None' },
                        { label: 'Pronouns', placeholder: 'e.g. they/them' },
                        { label: 'Relocation', placeholder: 'e.g. Open to relocation / Remote' },
                      ] as const)
                  ).map(preset => {
                    const exists = profile.customFields.some(f => f.label === preset.label)
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={exists}
                        onClick={() =>
                          patchProfile(prev => ({
                            ...prev,
                            customFields: [...prev.customFields, { label: preset.label, value: '' }],
                          }))
                        }
                        className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium transition-colors ${
                          exists
                            ? 'bg-[var(--surface-subtle)] text-[var(--ink-muted)] opacity-60 cursor-default'
                            : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-fg)] cursor-pointer'
                        }`}
                      >
                        + {preset.label}
                      </button>
                    )
                  })}
                </div>

                {profile.customFields.length > 0 && (
                  <div className="space-y-2">
                    {profile.customFields.map((field, idx) => {
                      const presetHint = CUSTOM_FIELD_PRESETS.find(p => p.label === field.label)?.placeholder
                      return (
                        <div key={idx} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] gap-2 items-center">
                          <Input
                            controlSize="sm"
                            aria-label={isZh ? `自定义字段名称 ${idx + 1}` : `Custom field name ${idx + 1}`}
                            placeholder={isZh ? '字段名，如 到岗时间' : 'Field name, e.g. Availability'}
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
                            aria-label={isZh ? `自定义字段内容 ${idx + 1}` : `Custom field value ${idx + 1}`}
                            placeholder={presetHint || (isZh ? '填写对应内容' : 'Enter value')}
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
                            aria-label={wc.common.delete}
                            onClick={() =>
                              patchProfile(prev => ({
                                ...prev,
                                customFields: prev.customFields.filter((_, i) => i !== idx),
                              }))
                            }
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* 6. 其他图片（生活照 / 证书 / 奖状 / 二维码 / 作品图） */}
              <div className="pt-5 border-t border-[var(--border-default)] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                      {isZh
                        ? '个人图片与附件（证书 / 奖状 / 校徽 / 二维码 / 作品图）'
                        : 'Additional Images & Attachments (Certificates / Badges / QR / Portfolio)'}
                    </div>
                    <p className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                      {isZh
                        ? '在大简历预览中自动按规范缩略图排版展示，不会撑爆页面（派生投递简历默认不带入附件图）；请勿上传身份证原件照片。'
                        : 'Displayed neatly as thumbnails in Full Preview and excluded by default from tailored job resumes. Do not upload government ID photos.'}
                    </p>
                  </div>
                  <Button
                    variant="accent"
                    size="sm"
                    icon="image"
                    loading={uploadingExtra}
                    onClick={() => extraImgInputRef.current?.click()}
                  >
                    {isZh ? '上传图片' : 'Upload Images'}
                  </Button>
                </div>

                {profile.extraImages.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {profile.extraImages.map((img, idx) => (
                      <div
                        key={`${img.url}-${idx}`}
                        className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/45 p-3 space-y-2.5"
                      >
                        <div className="h-32 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-default)] overflow-hidden flex items-center justify-center p-2">
                          <img src={img.url} alt={img.caption || (isZh ? '个人图片' : 'Attachment')} className="max-h-full max-w-full object-contain" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Input
                            controlSize="sm"
                            aria-label={isZh ? `图片说明 ${idx + 1}` : `Image caption ${idx + 1}`}
                            placeholder={isZh ? '图片标题/说明' : 'Caption'}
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
                            aria-label={wc.common.delete}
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
                  <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border-default)] bg-[var(--surface-sky)]/50 px-4 py-4 text-[12px] text-[var(--ink-muted)] flex items-center justify-between gap-2">
                    <span>
                      {isZh
                        ? '暂未添加其他图片，可随时上传荣誉证书、校徽、作品截图或微信二维码。'
                        : 'No extra images yet. Upload certificates, school crests, portfolio shots, or QR codes anytime.'}
                    </span>
                    <Button variant="accent" size="sm" icon="plus" onClick={() => extraImgInputRef.current?.click()}>
                      {isZh ? '选择图片' : 'Add Images'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Textarea
              label={
                isZh
                  ? '个人档案名片 Markdown（CVMD 1.0 源码，支持 :phone: / :email: / :wechat: / :home: / ![个人头像](/i/...)）'
                  : 'Personal Archive Markdown (CVMD 1.0 source supporting :phone: / :email: / :github: / ![Avatar](/i/...))'
              }
              className="h-48 font-studio-mono text-xs"
              placeholder={serializeMasterProfileToHeaderMd(
                isZh
                  ? {
                      ...emptyMasterProfile(),
                      name: '陈知行',
                      gender: '男',
                      politicalStatus: '中共党员',
                      phone: '138-0000-0000',
                      email: 'name@example.com',
                      qq: '88261024',
                      address: '上海市浦东新区…',
                    }
                  : {
                      ...emptyMasterProfile(),
                      name: 'Alex Morgan',
                      phone: '+1 (555) 000-0000',
                      email: 'alex@example.com',
                      city: 'San Francisco, CA',
                      github: 'github.com/alexmorgan',
                    },
              )}
              value={rawMd}
              onChange={e => {
                setRawMd(e.target.value)
                setDirty(true)
              }}
            />
          )}

          {/* 底部保存操作 */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-4 border-t border-[var(--border-default)]">
            <span className="text-[12px] text-[var(--ink-muted)]">
              {dirty ? wc.common.unsaved : pf.privacyNote}
            </span>
            <div className="flex items-center gap-2">
              {dirty && (
                <Button variant="secondary" size="sm" onClick={handleReset}>
                  {pf.resetBtn}
                </Button>
              )}
              <Button variant="primary" size="md" loading={saving} onClick={() => void handleSaveClick()}>
                {pf.saveBtn}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
