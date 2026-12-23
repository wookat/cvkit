import { genTemplateStringOfNodes, processFormat } from '../../utils/index'
import { TemplateList } from './parseToHTML'

export interface IListItem {
  value: string
  children: Array<IListItem>
  level: number
  parent: IListItem | null
  line?: number
}

export function parseNoOrderList(
  templates: TemplateList,
  i: number,
  templateLength: number,
  lineMap?: number[],
) {
  let result = ''
  const matched: Array<{ raw: string; line: number }> = []
  for (; i < templateLength; i++) {
    if (!templates[i].trim()) {
      continue
    }
    if (templates[i].trim()[0] === '-' && templates[i].indexOf('-') != -1) {
      result += templates[i] + '\n'
      if (lineMap) matched.push({ raw: templates[i], line: lineMap[i] })
    } else {
      break
    }
  }
  result = lineMap ? processNoOrderListMapped(matched) : processNoOrderList(result)
  return { startIdx: i, result }
}

function processNoOrderListMapped(items: Array<{ raw: string; line: number }>) {
  const valid = items.filter(x => /^\s*-\s+(.+)/.test(x.raw))
  if (!valid.length) return items.map(x => x.raw).join('\n')
  const results: IListItem[] = []
  const stack: IListItem[] = []
  for (const item of valid) {
    const level = item.raw.indexOf('- ')
    const node: IListItem = {
      children: [],
      value: item.raw.slice(level + 2),
      level,
      parent: null,
      line: item.line,
    }
    if (!stack.length) {
      results.push(node)
      stack.push(node)
      continue
    }
    const topLevel = stack[stack.length - 1].level
    let parent: IListItem | null
    if (topLevel === level) {
      parent = stack[stack.length - 1].parent
    } else if (topLevel > level) {
      while (stack.length > 1 && stack[stack.length - 1].level > level) {
        stack.pop()
      }
      parent = stack[stack.length - 1].level === level ? stack[stack.length - 1].parent : stack[stack.length - 1]
    } else {
      parent = stack[stack.length - 1]
    }
    node.parent = parent
    parent ? parent.children.push(node) : results.push(node)
    stack.push(node)
  }
  return genTemplateStringOfNodes(results, false)
}

function processNoOrderList(template: string) {
  const list: Array<string> | null = template.match(/(\s?)*-\s(.+)/g)
  if (!list) {
    return template
  }
  processFormat(list)
  const nodes = genListHelper(list)
  const root = genTemplateStringOfNodes(nodes, false)
  return root
}

function genListHelper(list: string[]) {
  const results: IListItem[] = [],
    currentOperStack: IListItem[] = [],
    n = list.length

  for (let i = 0; i < n; i++) {
    const level = list[i].indexOf('- ')
    const listItem: IListItem = {
      children: [],
      value: list[i].slice(level + 2),
      level,
      parent: null
    }
    if (!currentOperStack.length) {
      results.push(listItem)
      currentOperStack.push(listItem)
      continue
    }
    const topLevel = currentOperStack[currentOperStack.length - 1].level
    const curLevel = list[i].indexOf('-')
    let parent: IListItem | null

    if (topLevel === curLevel) {
      parent = currentOperStack[currentOperStack.length - 1].parent
    } else {
      if (topLevel > curLevel) {
        while (currentOperStack[currentOperStack.length - 1].level > curLevel) {
          currentOperStack.pop()
        }
        parent = currentOperStack[currentOperStack.length - 1].parent
      } else {
        parent = currentOperStack[currentOperStack.length - 1]
      }
    }
    listItem.parent = parent
    parent ? parent.children.push(listItem) : results.push(listItem)
    currentOperStack.push(listItem)
  }
  return results
}
