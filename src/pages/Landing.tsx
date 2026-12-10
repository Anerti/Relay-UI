import { useEffect, useRef, useState } from 'react'
import GreekBorder from '../components/GreekBorder'
import LaurelAction from '../components/LaurelAction'
import Meander from '../components/Meander'
import SiteHeader from '../components/SiteHeader'
import StatueField from '../components/StatueField'
import { POSES } from '../components/athenaPoses'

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

export default function Landing() {
  const title = useScramble()
  const statueSlot = useRef<HTMLDivElement>(null)
  const [pose, setPose] = useState(0)

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-stone-950 font-serif text-stone-100">
      <StatueField slot={statueSlot} poses={POSES} pose={pose} />

      <GreekBorder />

      <SiteHeader />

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
            <LaurelAction to="/login" label="Sign in" onActive={(on) => setPose(on ? 2 : 0)} />
            <LaurelAction to="/register" label="Create an account" onActive={(on) => setPose(on ? 1 : 0)} />
          </div>
        </div>
      </main>

      <Meander />
    </div>
  )
}
