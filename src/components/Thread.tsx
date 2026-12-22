import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { dayLabel } from '../pages/format'
import { markdownToText } from '../pages/markdown'
import { AiTag, focusRing, heading } from './DashShell'
import Markdown from './Markdown'

export type Line = { id: string; mine: boolean; ai: boolean; content: string; at: string }

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })

function CopyButton({ label, text }: { label: string; text: string | (() => string) }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (status === 'idle') return
    const timer = setTimeout(() => setStatus('idle'), 1600)
    return () => clearTimeout(timer)
  }, [status])

  const copy = () => {
    const value = typeof text === 'function' ? text() : text
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(value))
      .then(
        () => setStatus('copied'),
        () => setStatus('failed'),
      )
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={`cursor-pointer transition-colors hover:text-gold ${status === 'failed' ? 'text-red-300' : 'text-stone-500'} ${focusRing}`}
    >
      <span aria-live="polite">
        {status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : label}
      </span>
    </button>
  )
}

type Props = {
  lines: Line[]
  writing?: boolean
  top?: ReactNode
  label?: string
  wide?: boolean
  onLoadEarlier?: () => void
  loadingEarlier?: boolean
}

export default function Thread({ lines, writing = false, top, label = 'Messages', wide = false, onLoadEarlier, loadingEarlier = false }: Props) {
  const list = useRef<HTMLOListElement>(null)
  const latest = lines.at(-1)?.id
  const earliest = lines[0]?.id
  const previous = useRef<{ earliest?: string; latest?: string; height: number }>({ height: 0 })
  const loading = useRef(false)

  useEffect(() => {
    if (!loadingEarlier) loading.current = false
  }, [loadingEarlier])

  useLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const before = previous.current
    if (before.earliest !== undefined && earliest !== before.earliest && latest === before.latest) {
      element.scrollTop += element.scrollHeight - before.height
    } else if (before.latest !== latest || writing) {
      element.scrollTo({ top: element.scrollHeight })
    }
    previous.current = { earliest, latest, height: element.scrollHeight }
  }, [earliest, latest, writing])

  useEffect(() => {
    const element = list.current
    if (!element || !onLoadEarlier || loadingEarlier || loading.current) return
    if (element.scrollHeight <= element.clientHeight + 80) {
      loading.current = true
      onLoadEarlier()
    }
  }, [lines.length, onLoadEarlier, loadingEarlier])

  const maybeLoad = (element: HTMLOListElement) => {
    if (!onLoadEarlier || loadingEarlier || loading.current) return
    if (element.scrollTop > 80) return
    loading.current = true
    onLoadEarlier()
  }

  return (
    <ol
      ref={list}
      role="log"
      aria-label={label}
      aria-relevant="additions"
      onScroll={(event) => maybeLoad(event.currentTarget)}
      className={`mx-auto flex min-h-0 w-full ${wide ? 'max-w-none' : 'max-w-3xl'} flex-1 flex-col gap-5 overflow-y-auto py-6 [&::-webkit-scrollbar]:hidden [&>:first-child]:mt-auto [scrollbar-width:none]`}
    >
      {top}
      {lines.map((line, index) => {
        const day = dayLabel(line.at)
        const newDay = index === 0 || day !== dayLabel(lines[index - 1].at)
        return (
          <Fragment key={line.id}>
            {newDay && (
              <li className={`flex items-center gap-4 py-2 ${heading}`}>
                <span aria-hidden className="h-px flex-1 bg-stone-800" />
                {day}
                <span aria-hidden className="h-px flex-1 bg-stone-800" />
              </li>
            )}
            <li className={`flex max-w-[88%] flex-col gap-1 ${line.mine ? 'items-end self-end text-right' : 'items-start self-start text-left'}`}>
              <div
                className={`px-4 py-2 text-lg leading-relaxed [overflow-wrap:anywhere] ${
                  line.mine
                    ? 'border-r-2 border-gold/60 bg-gold/10 text-stone-100'
                    : 'border-l-2 border-stone-600 bg-stone-900/70 text-stone-200'
                }`}
              >
                {line.ai ? <Markdown source={line.content} /> : <span className="whitespace-pre-wrap">{line.content}</span>}
              </div>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4">
                {line.ai && <AiTag />}
                <time dateTime={line.at} className="text-sm text-stone-400">
                  {timeOf(line.at)}
                </time>
                {line.ai && (
                  <span className="flex items-center gap-2 text-sm">
                    <CopyButton label="Copy response" text={() => markdownToText(line.content)} />
                    <CopyButton label="Copy Markdown" text={line.content} />
                  </span>
                )}
              </span>
            </li>
          </Fragment>
        )
      })}
      {writing && (
        <li role="status" className="self-start border-l-2 border-stone-600 bg-stone-900/70 px-4 py-2 text-stone-400 italic">
          The AI is writing<span aria-hidden className="motion-safe:animate-pulse">…</span>
          <span className="sr-only">.</span>
        </li>
      )}
    </ol>
  )
}
