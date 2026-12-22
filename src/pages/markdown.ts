export type Inline =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'link'; href: string; children: Inline[] }

export type ListItem = { text: string; children: ListBlock[] }
export type ListBlock = { type: 'list'; ordered: boolean; items: ListItem[] }
export type Block =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'heading'; level: number; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'rule' }
  | ListBlock

const ESCAPABLE = /[\\`*_{}[\]()#+\-.!>]/

function safeHref(raw: string) {
  const url = raw.trim().replace(/^<|>$/g, '').split(/\s+/)[0]
  if (!url) return null
  if (url.startsWith('/')) return /^\/[\\/]/.test(url) ? null : url
  if (url.startsWith('#')) return url
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') return url
  } catch {
    return null
  }
  return null
}

function findMarker(text: string, from: number, marker: string, underscore: boolean) {
  let index = text.indexOf(marker, from)
  while (index !== -1) {
    if (index > from) {
      const after = text[index + marker.length] ?? ''
      if (!underscore || !/\w/.test(after)) return index
    }
    index = text.indexOf(marker, index + 1)
  }
  return -1
}

function parseLink(text: string, start: number) {
  let depth = 0
  let labelEnd = -1
  for (let i = start; i < text.length; i++) {
    if (text[i] === '\\') {
      i++
      continue
    }
    if (text[i] === '[') depth++
    if (text[i] === ']') {
      depth--
      if (depth === 0) {
        labelEnd = i
        break
      }
    }
  }
  if (labelEnd === -1 || text[labelEnd + 1] !== '(') return null
  const urlEnd = text.indexOf(')', labelEnd + 2)
  if (urlEnd === -1) return null
  const href = safeHref(text.slice(labelEnd + 2, urlEnd))
  const label = text.slice(start + 1, labelEnd)
  if (!href || !label) return null
  return { token: { type: 'link', href, children: parseInline(label) } as Inline, next: urlEnd + 1 }
}

export function parseInline(text: string): Inline[] {
  const tokens: Inline[] = []
  let buffer = ''
  const flush = () => {
    if (!buffer) return
    tokens.push({ type: 'text', value: buffer })
    buffer = ''
  }
  let i = 0
  while (i < text.length) {
    const char = text[i]
    if (char === '\\' && i + 1 < text.length && ESCAPABLE.test(text[i + 1])) {
      buffer += text[i + 1]
      i += 2
      continue
    }
    if (char === '`') {
      let ticks = 1
      while (text[i + ticks] === '`') ticks++
      const marker = '`'.repeat(ticks)
      const end = text.indexOf(marker, i + ticks)
      if (end !== -1) {
        flush()
        let code = text.slice(i + ticks, end)
        if (code.startsWith(' ') && code.endsWith(' ') && code.trim()) code = code.slice(1, -1)
        tokens.push({ type: 'code', value: code })
        i = end + ticks
        continue
      }
    }
    if (char === '*' || char === '_') {
      const double = text[i + 1] === char
      const marker = double ? char + char : char
      const insideWord = char === '_' && i > 0 && /\w/.test(text[i - 1])
      if (!insideWord) {
        const start = i + marker.length
        const end = findMarker(text, start, marker, char === '_')
        if (end > start) {
          const inner = text.slice(start, end)
          if (inner.trim()) {
            flush()
            tokens.push({ type: double ? 'strong' : 'em', children: parseInline(inner) })
            i = end + marker.length
            continue
          }
        }
      }
    }
    if (char === '[') {
      const link = parseLink(text, i)
      if (link) {
        flush()
        tokens.push(link.token)
        i = link.next
        continue
      }
    }
    buffer += char
    i++
  }
  flush()
  return tokens
}

type ListMarker = { ordered: boolean; indent: number; text: string }

function parseListMarker(line: string): ListMarker | null {
  const match = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line)
  if (!match) return null
  return {
    ordered: /\d/.test(match[2]),
    indent: match[1].replace(/\t/g, '    ').length,
    text: match[3],
  }
}

function isBlockStart(line: string) {
  return (
    /^\s*(`{3,}|~{3,})/.test(line) ||
    /^\s{0,3}#{1,6}\s+/.test(line) ||
    /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line) ||
    /^\s{0,3}>\s?/.test(line) ||
    parseListMarker(line) !== null
  )
}

function parseList(lines: string[], start: number): { block: ListBlock; next: number } {
  const root: ListBlock = { type: 'list', ordered: false, items: [] }
  const stack: { indent: number; list: ListBlock }[] = []
  let currentItem: ListItem | null = null
  let i = start
  while (i < lines.length) {
    const line = lines[i]
    const marker = parseListMarker(line)
    if (marker) {
      if (!stack.length) {
        root.ordered = marker.ordered
        stack.push({ indent: marker.indent, list: root })
        currentItem = { text: marker.text, children: [] }
        root.items.push(currentItem)
      } else {
        while (stack.length > 1 && marker.indent < stack[stack.length - 1].indent) stack.pop()
        const top = stack[stack.length - 1]
        if (marker.indent > top.indent && currentItem) {
          const child: ListBlock = { type: 'list', ordered: marker.ordered, items: [] }
          currentItem.children.push(child)
          stack.push({ indent: marker.indent, list: child })
          currentItem = { text: marker.text, children: [] }
          child.items.push(currentItem)
        } else if (marker.indent === top.indent) {
          if (marker.ordered !== top.list.ordered) break
          currentItem = { text: marker.text, children: [] }
          top.list.items.push(currentItem)
        } else {
          break
        }
      }
      i++
      continue
    }
    if (!line.trim()) {
      let next = i + 1
      while (next < lines.length && !lines[next].trim()) next++
      const nextMarker = next < lines.length ? parseListMarker(lines[next]) : null
      if (nextMarker && nextMarker.indent >= (stack[0]?.indent ?? 0)) {
        i++
        continue
      }
      break
    }
    if (/^\s+/.test(line) && currentItem) {
      currentItem.text += `\n${line.trim()}`
      i++
      continue
    }
    break
  }
  return { block: root, next: i }
}

function inlineText(tokens: Inline[]): string {
  return tokens
    .map((token) => {
      switch (token.type) {
        case 'text':
          return token.value
        case 'code':
          return token.value
        case 'strong':
        case 'em':
        case 'link':
          return inlineText(token.children)
      }
    })
    .join('')
}

function listText(block: ListBlock, depth = 0): string {
  return block.items
    .map((item, index) => {
      const marker = block.ordered ? `${index + 1}.` : '-'
      const indent = '  '.repeat(depth)
      const text = item.text
        .split('\n')
        .map((line) => inlineText(parseInline(line)))
        .join('\n')
      const children = item.children.map((child) => listText(child, depth + 1)).join('\n')
      return `${indent}${marker} ${text}${children ? `\n${children}` : ''}`
    })
    .join('\n')
}

export function markdownToText(source: string): string {
  return parseMarkdown(source)
    .map((block) => {
      switch (block.type) {
        case 'paragraph':
        case 'quote':
          return block.lines.map((line) => inlineText(parseInline(line))).join('\n')
        case 'heading':
          return inlineText(parseInline(block.text))
        case 'code':
          return block.code
        case 'rule':
          return '---'
        case 'list':
          return listText(block)
      }
    })
    .join('\n\n')
    .trim()
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    const fence = /^\s*(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      const marker = fence[1][0]
      const min = fence[1].length
      const language = fence[2].trim().split(/\s+/)[0] ?? ''
      const code: string[] = []
      const close = new RegExp(`^\\s*${marker === '`' ? '`' : '~'}{${min},}\\s*$`)
      i++
      while (i < lines.length && !close.test(lines[i])) {
        code.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      blocks.push({ type: 'code', language, code: code.join('\n') })
      continue
    }
    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] })
      i++
      continue
    }
    if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push({ type: 'rule' })
      i++
      continue
    }
    if (/^\s{0,3}>\s?/.test(line)) {
      const quoteLines: string[] = []
      while (i < lines.length && /^\s{0,3}>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s{0,3}>\s?/, ''))
        i++
      }
      blocks.push({ type: 'quote', lines: quoteLines })
      continue
    }
    if (parseListMarker(line)) {
      const result = parseList(lines, i)
      blocks.push(result.block)
      i = result.next
      continue
    }
    const paragraph: string[] = []
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim())
      i++
    }
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', lines: paragraph })
    } else {
      blocks.push({ type: 'paragraph', lines: [lines[i].trim()] })
      i++
    }
  }
  return blocks
}
