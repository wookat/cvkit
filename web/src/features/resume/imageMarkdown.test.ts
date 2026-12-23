import { describe, expect, it } from 'vitest'
import {
  findMarkdownImages,
  hasInlineAvatarMarkdown,
  insertMarkdownImage,
  removeMarkdownImageAt,
  replaceMarkdownImageAt,
} from './imageMarkdown'

describe('imageMarkdown helpers', () => {
  const sample29 = [
    '::: headStart',
    '::: start',
    '![学校](/images/school-badge-placeholder.svg)',
    ':::',
    '### 清华大学实习生',
    ':::',
    '![个人头像](/images/avatar-placeholder.svg)',
    '::: end',
    '::: headEnd',
  ].join('\n')

  it('finds all markdown images and detects inline avatar accurately', () => {
    const imgs = findMarkdownImages(sample29)
    expect(imgs).toHaveLength(2)
    expect(imgs[0]).toMatchObject({ alt: '学校', src: '/images/school-badge-placeholder.svg' })
    expect(imgs[1]).toMatchObject({ alt: '个人头像', src: '/images/avatar-placeholder.svg' })

    expect(hasInlineAvatarMarkdown(sample29)).toBe(true)
    expect(hasInlineAvatarMarkdown('![学校](/images/school-badge-placeholder.svg)')).toBe(false)
    expect(hasInlineAvatarMarkdown('## 无图片简历\n- 内容')).toBe(false)
  })

  it('replaces and removes a specific inline markdown image without corrupting surrounding syntax', () => {
    const replaced = replaceMarkdownImageAt(
      sample29,
      '/images/school-badge-placeholder.svg',
      '学校',
      0,
      'data:image/png;base64,AAAA',
    )
    expect(replaced).toContain('![学校](data:image/png;base64,AAAA)')
    expect(replaced).toContain('![个人头像](/images/avatar-placeholder.svg)')

    const removed = removeMarkdownImageAt(sample29, '/images/school-badge-placeholder.svg', '学校', 0)
    expect(removed).not.toContain('school-badge-placeholder.svg')
    expect(removed).toContain('![个人头像](/images/avatar-placeholder.svg)')
    expect(removed).toContain('::: headStart')
  })

  it('inserts an image cleanly at cursor offset or end of markdown', () => {
    const resMid = insertMarkdownImage('## 项目经历\n内容描述', 'data:image/jpeg;base64,BBBB', '作品截图', 7)
    expect(resMid.md).toContain('![作品截图](data:image/jpeg;base64,BBBB)')
    expect(resMid.md.indexOf('![作品截图]')).toBeGreaterThan(resMid.md.indexOf('## 项目经历'))
    expect(resMid.md.indexOf('内容描述')).toBeGreaterThan(resMid.md.indexOf('![作品截图]'))

    const resEnd = insertMarkdownImage('## 项目经历', 'data:image/jpeg;base64,CCCC')
    expect(resEnd.md.endsWith('![插图](data:image/jpeg;base64,CCCC)\n')).toBe(true)
  })
})
