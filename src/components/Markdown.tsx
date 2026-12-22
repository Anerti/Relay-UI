import { Fragment, useMemo } from 'react'
import { parseInline, parseMarkdown, type Block, type Inline, type ListBlock } from '../pages/markdown'

function InlineText({ tokens }: { tokens: Inline[] }) {
  return (
    <>
      {tokens.map((token, index) => {
        switch (token.type) {
          case 'text':
            return <Fragment key={index}>{token.value}</Fragment>
          case 'code':
            return (
              <code key={index} className="border border-stone-700 bg-stone-950/80 px-1 py-0.5 text-[0.9em]">
                {token.value}
              </code>
            )
          case 'strong':
            return (
              <strong key={index} className="font-bold">
                <InlineText tokens={token.children} />
              </strong>
            )
          case 'em':
            return (
              <em key={index} className="italic">
                <InlineText tokens={token.children} />
              </em>
            )
          case 'link': {
            const external = /^https?:/i.test(token.href)
            return (
              <a
                key={index}
                href={token.href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="text-gold underline underline-offset-2 transition-colors hover:text-stone-100 [overflow-wrap:anywhere]"
              >
                <InlineText tokens={token.children} />
              </a>
            )
          }
        }
      })}
    </>
  )
}

function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          <InlineText tokens={parseInline(line)} />
        </Fragment>
      ))}
    </>
  )
}

function List({ block }: { block: ListBlock }) {
  const Tag = block.ordered ? 'ol' : 'ul'
  return (
    <Tag className={`space-y-1 pl-6 ${block.ordered ? 'list-decimal' : 'list-disc'}`}>
      {block.items.map((item, index) => (
        <li key={index} className="pl-1">
          <Lines lines={item.text.split('\n')} />
          {item.children.map((child, childIndex) => (
            <List key={childIndex} block={child} />
          ))}
        </li>
      ))}
    </Tag>
  )
}

const TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const
const HEADING = ['text-2xl', 'text-xl', 'text-lg', 'text-base', 'text-base', 'text-base'] as const

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p className="leading-relaxed">
          <Lines lines={block.lines} />
        </p>
      )
    case 'heading': {
      const index = Math.min(6, Math.max(1, block.level)) - 1
      const Tag = TAGS[index]
      return (
        <Tag className={`font-bold italic ${HEADING[index]}`}>
          <InlineText tokens={parseInline(block.text)} />
        </Tag>
      )
    }
    case 'code':
      return (
        <pre className="overflow-x-auto border border-stone-800 bg-stone-950/80 p-3 text-sm leading-relaxed">
          <code>{block.code}</code>
        </pre>
      )
    case 'quote':
      return (
        <blockquote className="border-l-2 border-gold/40 pl-3 text-stone-300 italic">
          <Lines lines={block.lines} />
        </blockquote>
      )
    case 'rule':
      return <hr className="border-stone-700" />
    case 'list':
      return <List block={block} />
  }
}

export default function Markdown({ source }: { source: string }) {
  const blocks = useMemo(() => parseMarkdown(source), [source])
  return (
    <div className="space-y-2 leading-relaxed [overflow-wrap:anywhere]">
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} />
      ))}
    </div>
  )
}
