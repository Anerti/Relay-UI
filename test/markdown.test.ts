import { describe, expect, it } from 'vitest'
import { markdownToText, parseInline, parseMarkdown } from '../src/pages/markdown'

describe('parseInline', () => {
  it('parses emphasis, code and links', () => {
    expect(parseInline('A **bold** and *soft* `code` [link](https://example.com)')).toEqual([
      { type: 'text', value: 'A ' },
      { type: 'strong', children: [{ type: 'text', value: 'bold' }] },
      { type: 'text', value: ' and ' },
      { type: 'em', children: [{ type: 'text', value: 'soft' }] },
      { type: 'text', value: ' ' },
      { type: 'code', value: 'code' },
      { type: 'text', value: ' ' },
      { type: 'link', href: 'https://example.com', children: [{ type: 'text', value: 'link' }] },
    ])
  })

  it('leaves unsafe links as text', () => {
    expect(parseInline('[bad](javascript:alert(1))')).toEqual([{ type: 'text', value: '[bad](javascript:alert(1))' }])
    expect(parseInline('[bad](//example.com)')).toEqual([{ type: 'text', value: '[bad](//example.com)' }])
    expect(parseInline('[bad](/\\example.com)')).toEqual([{ type: 'text', value: '[bad](/\\example.com)' }])
  })

  it('keeps same-origin paths as links', () => {
    expect(parseInline('[ok](/dashboard/ai)')).toEqual([
      { type: 'link', href: '/dashboard/ai', children: [{ type: 'text', value: 'ok' }] },
    ])
  })

  it('keeps underscores inside words', () => {
    expect(parseInline('snake_case_name')).toEqual([{ type: 'text', value: 'snake_case_name' }])
  })
})

describe('parseMarkdown', () => {
  it('parses headings, paragraphs, lists, quotes, rules and code blocks', () => {
    const blocks = parseMarkdown(
      '# Title\n\nFirst line\nSecond line\n\n- one\n- two\n  - nested\n\n1. first\n2. second\n\n> quote\n\n---\n\n```ts\nconst x = 1\n```',
    )
    expect(blocks).toEqual([
      { type: 'heading', level: 1, text: 'Title' },
      { type: 'paragraph', lines: ['First line', 'Second line'] },
      {
        type: 'list',
        ordered: false,
        items: [
          { text: 'one', children: [] },
          { text: 'two', children: [{ type: 'list', ordered: false, items: [{ text: 'nested', children: [] }] }] },
        ],
      },
      {
        type: 'list',
        ordered: true,
        items: [
          { text: 'first', children: [] },
          { text: 'second', children: [] },
        ],
      },
      { type: 'quote', lines: ['quote'] },
      { type: 'rule' },
      { type: 'code', language: 'ts', code: 'const x = 1' },
    ])
  })

  it('handles an unclosed code fence', () => {
    expect(parseMarkdown('```\nhello')).toEqual([{ type: 'code', language: '', code: 'hello' }])
  })
})

describe('markdownToText', () => {
  it('flattens markdown to readable text', () => {
    const source = '# Title\n\nA **bold** [link](https://example.com)\n\n- one\n- two\n  - nested\n\n```ts\nconst x = 1\n```'
    expect(markdownToText(source)).toBe('Title\n\nA bold link\n\n- one\n- two\n  - nested\n\nconst x = 1')
  })
})
