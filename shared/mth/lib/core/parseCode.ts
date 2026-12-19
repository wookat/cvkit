import { ITransformOptions, TemplateList } from './parseToHTML'

/**
 * 解析围栏代码块
 */
export function parseCode(
  templates: TemplateList,
  i: number,
  templateLength: number,
  options: ITransformOptions
) {
  let result = ''
  const language = templates[i].slice(3).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '')
  ++i
  while (i < templateLength && !templates[i].startsWith('```')) {
    result += templates[i] + '\n'
    i++
  }
  templates[i] = ''
  const highlight = options.highlight ? `language-${language}` : ''
  const lineNumber = options.lineNumber ? 'line-numbers' : ''
  const classes = [highlight, lineNumber].filter(Boolean).join(' ')
  result = `<pre><code ${classes && `class='${classes}'`}>${result}</code></pre>`
  return { startIdx: i, result }
}
