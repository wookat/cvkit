import { TemplateList } from './parseToHTML'
import { IListItem } from './parseNoOrderList'
import { genTemplateStringOfNodes, isOrderList } from '../../utils/index'

export function parseOrderList(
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
    if (isOrderList(templates[i])) {
      // 把内容抠出来
      result += templates[i] + '\n'
      if (lineMap) matched.push({ raw: templates[i], line: lineMap[i] })
    } else {
      break
    }
  }
  result = lineMap ? processOrderListMapped(matched) : processOrderList(result)
  return { startIdx: i, result }
}

function processOrderListMapped(items: Array<{ raw: string; line: number }>) {
  const results: IListItem[] = []
  const stack: IListItem[] = []
  for (const item of items) {
    const m = /^\s*(\d+)\.\s(.*)/.exec(item.raw)
    if (!m) continue
    const level = item.raw.indexOf(`${m[1]}.`)
    const node: IListItem = {
      children: [],
      value: m[2],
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
  return results.length ? genTemplateStringOfNodes(results, true) : items.map(x => x.raw).join('\n')
}

export function processOrderList(template: string) {
  const lines = template.split('\n').filter(line => /^\s*\d+\.\s/.test(line))
  if (!lines.length) {
    return template
  }
  const nodes = genListHelper(lines)
  return genTemplateStringOfNodes(nodes, true)
}

function genListHelper(list: string[]) {
  const results: IListItem[] = [],
    currentOperStack: IListItem[] = [],
    n = list.length
  for (let i = 0; i < n; i++) {
    const m = /^\s*(\d+)\.\s(.*)/.exec(list[i])
    if (!m) continue
    const level = list[i].indexOf(`${m[1]}.`)
    const listItem: IListItem = {
      children: [],
      value: m[2],
      level,
      parent: null,
    }
    if (!currentOperStack.length) {
      results.push(listItem)
      currentOperStack.push(listItem)
      continue
    }
    const topLevel = currentOperStack[currentOperStack.length - 1].level
    let parent: IListItem | null

    if (topLevel === level) {
      parent = currentOperStack[currentOperStack.length - 1].parent
    } else if (topLevel > level) {
      while (currentOperStack.length > 1 && currentOperStack[currentOperStack.length - 1].level > level) {
        currentOperStack.pop()
      }
      parent =
        currentOperStack[currentOperStack.length - 1].level === level
          ? currentOperStack[currentOperStack.length - 1].parent
          : currentOperStack[currentOperStack.length - 1]
    } else {
      parent = currentOperStack[currentOperStack.length - 1]
    }
    listItem.parent = parent
    parent ? parent.children.push(listItem) : results.push(listItem)
    currentOperStack.push(listItem)
  }
  return results
}
