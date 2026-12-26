import { describe, expect, it } from 'vitest'
import {
  emptyMasterProfile,
  parseHeaderMdToProfile,
  redactHeaderForAi,
  serializeMasterProfileToHeaderMd,
  stripSensitiveHeaderForResume,
  summarizeMasterProfile,
} from './masterProfile'

describe('masterProfile bidirectional Markdown serializer & parser', () => {
  it('round-trips full personal archive fields, avatar, extra images, and custom fields without job intent', () => {
    const input = {
      ...emptyMasterProfile(),
      name: '陈知行',
      gender: '男',
      birthDate: '1998.06',
      ethnicity: '汉族',
      politicalStatus: '中共党员',
      hometown: '浙江杭州',
      maritalStatus: '未婚',
      phone: '138-0571-8826',
      email: 'spanpasscom@gmail.com',
      wechat: 'chenzhixing_dev',
      city: '上海',
      address: '上海市浦东新区科苑路 88 号',
      idCard: '33010619980615001X',
      github: 'github.com/spanpass',
      website: 'https://spanpass.com',
      linkedin: 'linkedin.com/in/chenzhixing',
      avatarUrl: '/i/abc123def456.webp',
      extraImages: [
        { caption: '软件设计师证书', url: '/i/cert00112233.webp' },
        { caption: '微信二维码', url: '/i/qr9988776655.png' },
      ],
      customFields: [
        { label: '英语水平', value: 'CET-6 (612)' },
        { label: '驾照', value: 'C1' },
      ],
    }

    const md = serializeMasterProfileToHeaderMd(input)
    expect(md).toContain('::: header')
    expect(md).toContain('# 陈知行')
    expect(md).toContain('![个人头像](/i/abc123def456.webp)')
    expect(md).toContain('政治面貌：中共党员')
    expect(md).toContain('家庭地址：上海市浦东新区科苑路 88 号')
    expect(md).toContain('身份证号：33010619980615001X')
    expect(md).toContain('![软件设计师证书](/i/cert00112233.webp)')
    expect(md).toContain('![微信二维码](/i/qr9988776655.png)')
    expect(md).toContain('英语水平：CET-6 (612)')
    expect(md).not.toContain('求职意向')

    const parsed = parseHeaderMdToProfile(md)
    expect(parsed.name).toBe('陈知行')
    expect(parsed.gender).toBe('男')
    expect(parsed.birthDate).toBe('1998.06')
    expect(parsed.ethnicity).toBe('汉族')
    expect(parsed.politicalStatus).toBe('中共党员')
    expect(parsed.hometown).toBe('浙江杭州')
    expect(parsed.maritalStatus).toBe('未婚')
    expect(parsed.phone).toBe('138-0571-8826')
    expect(parsed.email).toBe('spanpasscom@gmail.com')
    expect(parsed.wechat).toBe('chenzhixing_dev')
    expect(parsed.city).toBe('上海')
    expect(parsed.address).toBe('上海市浦东新区科苑路 88 号')
    expect(parsed.idCard).toBe('33010619980615001X')
    expect(parsed.github).toBe('github.com/spanpass')
    expect(parsed.website).toBe('https://spanpass.com')
    expect(parsed.linkedin).toBe('linkedin.com/in/chenzhixing')
    expect(parsed.avatarUrl).toBe('/i/abc123def456.webp')
    expect(parsed.extraImages).toEqual([
      { caption: '软件设计师证书', url: '/i/cert00112233.webp' },
      { caption: '微信二维码', url: '/i/qr9988776655.png' },
    ])
    expect(parsed.customFields).toEqual([
      { label: '英语水平', value: 'CET-6 (612)' },
      { label: '驾照', value: 'C1' },
    ])
  })

  it('parses legacy pipe-separated headerMd cleanly without losing contact details', () => {
    const legacy = '# 林见微\n:phone: 138-0000-0000 | :email: lin@example.com | :github: github.com/lin'
    const parsed = parseHeaderMdToProfile(legacy)
    expect(parsed.name).toBe('林见微')
    expect(parsed.phone).toBe('138-0000-0000')
    expect(parsed.email).toBe('lin@example.com')
    expect(parsed.github).toBe('github.com/lin')
    expect(parsed.avatarUrl).toBe('')
    expect(parsed.extraImages).toEqual([])
  })

  it('strips sensitive ID card and master attachment gallery when deriving an external job resume', () => {
    const md = serializeMasterProfileToHeaderMd({
      ...emptyMasterProfile(),
      name: '陈知行',
      gender: '男',
      politicalStatus: '中共党员',
      phone: '138-0571-8826',
      email: 'spanpasscom@gmail.com',
      city: '上海',
      address: '上海市浦东新区科苑路 88 号',
      idCard: '33010619980615001X',
      avatarUrl: '/images/avatars/tech-m.webp',
      extraImages: [{ caption: '证书扫描', url: '/i/cert00112233.webp' }],
    })

    const safe = stripSensitiveHeaderForResume(md)
    expect(safe).toContain('# 陈知行')
    expect(safe).toContain('138-0571-8826')
    expect(safe).toContain('spanpasscom@gmail.com')
    expect(safe).toContain('政治面貌：中共党员')
    expect(safe).toContain('![个人头像](/images/avatars/tech-m.webp)')
    expect(safe).not.toContain('33010619980615001X')
    expect(safe).not.toContain('身份证号')
    expect(safe).not.toContain('上海市浦东新区科苑路 88 号')
    expect(safe).not.toContain('家庭地址')
    expect(safe).toContain('现居城市：上海')
    expect(safe).not.toContain('个人图片与附件')
    expect(safe).not.toContain('/i/cert00112233.webp')
  })

  it('escapes masked asterisks in idCard so Markdown preview preserves **** and round-trips cleanly', () => {
    const md = serializeMasterProfileToHeaderMd({
      ...emptyMasterProfile(),
      name: '张敏',
      idCard: '320102199604****1234',
    })
    expect(md).toContain('320102199604\\*\\*\\*\\*1234')
    const parsed = parseHeaderMdToProfile(md)
    expect(parsed.idCard).toBe('320102199604****1234')
  })

  it('redacts idCard and detailed street address before sending headerMd to external LLM / BYOK models', () => {
    const md = serializeMasterProfileToHeaderMd({
      ...emptyMasterProfile(),
      name: '张敏',
      gender: '女',
      politicalStatus: '中共党员',
      phone: '138-0000-0000',
      city: '上海',
      address: '上海市浦东新区张江路 188 号 3 栋 402',
      idCard: '320102199604151234',
      avatarUrl: '/images/avatars/medical-f.webp',
    })
    const safeForAi = redactHeaderForAi(md)
    expect(safeForAi).toContain('张敏')
    expect(safeForAi).toContain('现居城市：上海')
    expect(safeForAi).toContain('中共党员')
    expect(safeForAi).not.toContain('320102199604151234')
    expect(safeForAi).not.toContain('张江路 188 号')
    expect(safeForAi).not.toContain('家庭地址')
  })

  it('produces concise profile summary with avatar and extra image count', () => {
    const md = serializeMasterProfileToHeaderMd({
      ...emptyMasterProfile(),
      name: '陈知行',
      gender: '男',
      politicalStatus: '中共党员',
      phone: '138-0571-8826',
      avatarUrl: '/images/avatars/tech-m.webp',
      extraImages: [{ caption: '证书', url: '/i/a1b2c3d4e5f6.webp' }],
    })
    const summary = summarizeMasterProfile(md)
    expect(summary).toContain('陈知行')
    expect(summary).toContain('男')
    expect(summary).toContain('中共党员')
    expect(summary).toContain('头像')
    expect(summary).toContain('1 张图片')
  })
})
