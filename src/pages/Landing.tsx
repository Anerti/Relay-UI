import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import StatueField from '../components/StatueField'

function ApiStatus() {
  const { data: up, isPending } = useQuery({
    queryKey: ['syn'],
    queryFn: async () => (await api.GET('/syn', { parseAs: 'text' })).data === 'syn-ack',
    retry: false,
  })
  const label = isPending ? 'checking system' : up ? 'system online' : 'system offline'

  return (
    <p className={`flex items-center gap-2 text-sm ${up ? 'text-online' : 'text-stone-400'}`}>
      <span className={`size-1.5 rounded-full ${up ? 'bg-online' : 'bg-stone-500'}`} />
      {label}
    </p>
  )
}

function Laurel({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 40" className={`laurel h-9 w-5 shrink-0 text-gold ${className}`} fill="currentColor" aria-hidden>
      <path d="M18 38 C8 30 6 18 12 2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <ellipse cx="9" cy="30" rx="2" ry="4.5" transform="rotate(-50 9 30)" />
      <ellipse cx="7" cy="21" rx="2" ry="4.5" transform="rotate(-30 7 21)" />
      <ellipse cx="8" cy="12" rx="1.8" ry="4" transform="rotate(-15 8 12)" />
      <ellipse cx="16" cy="25" rx="1.8" ry="4" transform="rotate(35 16 25)" />
      <ellipse cx="15" cy="15" rx="1.6" ry="3.6" transform="rotate(25 15 15)" />
    </svg>
  )
}

const PHRASES = ['Messages and AI,', 'Secure messaging,', 'Private by design,', 'Verified sign-ins,']
const GLYPHS = 'ABDEGHKMNPRSTXZabdeghkmnprstxz'

function useScramble() {
  const [text, setText] = useState(PHRASES[0])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let n = 0
    let tick = 0
    const cycle = window.setInterval(() => {
      clearInterval(tick)
      const from = PHRASES[n]
      const to = PHRASES[(n = (n + 1) % PHRASES.length)]
      const len = Math.max(from.length, to.length)
      let step = 0
      tick = window.setInterval(() => {
        step++
        let out = ''
        for (let i = 0; i < len; i++) {
          const ch = to[i] ?? ''
          out += step > 8 + i * 1.5 || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]
        }
        setText(out)
        if (step > 8 + len * 1.5) clearInterval(tick)
      }, 40)
    }, 4000)
    return () => {
      clearInterval(cycle)
      clearInterval(tick)
    }
  }, [])

  return text
}

function Action({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3 py-2 text-xl font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500"
    >
      <Laurel />
      {label}
      <Laurel className="-scale-x-100" />
    </Link>
  )
}

export default function Landing() {
  const title = useScramble()
  const statueSlot = useRef<HTMLDivElement>(null)
  const textCol = useRef<HTMLDivElement>(null)
  const borderLamp = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = borderLamp.current!
    const move = (e: PointerEvent) => {
      el.style.setProperty('--lamp-x', `${e.clientX}px`)
      el.style.opacity = e.pointerType === 'mouse' ? '1' : '0'
    }
    const leave = () => (el.style.opacity = '0')
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-stone-950 font-serif text-stone-100">
      <StatueField slot={statueSlot} text={textCol} />

      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-16">
        <span className="font-title text-2xl tracking-[0.2em]">RELAY</span>
        <ApiStatus />
      </header>

      <main className="relative mx-auto grid max-w-7xl gap-8 px-6 pb-16 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[minmax(0,36rem)_1fr] lg:items-center lg:gap-12 lg:px-16 lg:pb-0">
        <div aria-hidden ref={statueSlot} className="h-[30svh] sm:h-[52svh] lg:order-last lg:h-[84svh]" />
        <div ref={textCol} className="lg:pb-24">
          <h1 className="text-4xl leading-[1.05] sm:text-6xl">
            <span className="sr-only">Secure messages and AI,</span>
            <span aria-hidden className="flex min-h-[2lh] items-end font-title sm:min-h-0">
              {title}
            </span>
            <span className="block font-bold italic">under one roof.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-stone-400 sm:mt-8">
            Relay carries your direct messages and AI conversations, and confirms every sign-in by email so your
            account stays yours.
          </p>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 sm:mt-10">
            <Action to="/login" label="Sign in" />
            <Action to="/register" label="Create an account" />
          </div>
        </div>
      </main>

      <div aria-hidden className="meander absolute inset-x-0 bottom-0 opacity-50" />
      <div aria-hidden ref={borderLamp} className="meander meander-lamp absolute inset-x-0 bottom-0" />
    </div>
  )
}
