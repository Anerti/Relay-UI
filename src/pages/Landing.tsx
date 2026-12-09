import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import ApiStatus from '../components/ApiStatus'
import GreekBorder from '../components/GreekBorder'
import Laurel from '../components/Laurel'
import Meander from '../components/Meander'
import StatueField from '../components/StatueField'
import statueUrl from '../assets/athena.webp'
import oliveUrl from '../assets/athena-olive.webp'
import owlUrl from '../assets/athena-owl.webp'

const PHRASES = ['Messages and AI,', 'Secure messaging,', 'Private by design,', 'Verified sign-ins,']
const GLYPHS = 'ABDEGHKMNPRSTXZabdeghkmnprstxz'
const POSES = [statueUrl, oliveUrl, owlUrl]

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

function Action({ to, label, onActive }: { to: string; label: string; onActive: (on: boolean) => void }) {
  return (
    <Link
      to={to}
      onPointerEnter={() => onActive(true)}
      onPointerLeave={() => onActive(false)}
      onFocus={() => onActive(true)}
      onBlur={() => onActive(false)}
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
  const [pose, setPose] = useState(0)

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-stone-950 font-serif text-stone-100">
      <StatueField slot={statueSlot} poses={POSES} pose={pose} />

      <GreekBorder />

      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 pt-10 pb-6 lg:px-16">
        <span className="font-title text-2xl tracking-[0.2em]">RELAY</span>
        <ApiStatus />
      </header>

      <main className="relative mx-auto grid max-w-7xl gap-8 px-6 pb-16 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[minmax(0,36rem)_1fr] lg:items-center lg:gap-12 lg:px-16 lg:pb-0">
        <div aria-hidden ref={statueSlot} className="h-[30svh] sm:h-[52svh] lg:order-last lg:h-[84svh]" />
        <div data-no-motes className="lg:pb-24">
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
            <Action to="/login" label="Sign in" onActive={(on) => setPose(on ? 2 : 0)} />
            <Action to="/register" label="Create an account" onActive={(on) => setPose(on ? 1 : 0)} />
          </div>
        </div>
      </main>

      <Meander />
    </div>
  )
}
