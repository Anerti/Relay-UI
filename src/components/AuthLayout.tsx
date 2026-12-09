import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import ApiStatus from './ApiStatus'
import GreekBorder from './GreekBorder'
import Meander from './Meander'
import StatueField from './StatueField'

type Props = {
  poses: string[]
  prompt: string
  to: string
  linkLabel: string
  children: ReactNode
}

export default function AuthLayout({ poses, prompt, to, linkLabel, children }: Props) {
  const statueSlot = useRef<HTMLDivElement>(null)
  const [leaning, setLeaning] = useState(false)

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-stone-950 font-serif text-stone-100">
      <StatueField slot={statueSlot} poses={poses} pose={leaning ? 1 : 0} />

      <GreekBorder />

      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 pt-10 pb-6 lg:px-16">
        <Link to="/" className="font-title text-2xl tracking-[0.2em] transition-colors hover:text-gold">
          RELAY
        </Link>
        <ApiStatus />
      </header>

      <main className="relative mx-auto grid max-w-7xl gap-8 px-6 pb-24 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[1fr_minmax(0,34rem)] lg:items-center lg:gap-12 lg:px-16 lg:pb-0">
        <div className="flex flex-col gap-3 [--statue-h:30svh] sm:[--statue-h:52svh] lg:self-start lg:pt-1 lg:[--statue-h:min(84svh,calc(100svh-11.5rem))]">
          <div aria-hidden ref={statueSlot} className="h-(--statue-h)" />
          <p data-no-motes className="flex -translate-x-[calc(var(--statue-h)*0.062)] items-baseline justify-center gap-3">
            <span className="text-xs tracking-[0.2em] text-stone-500 uppercase">{prompt}</span>
            <Link
              to={to}
              onPointerEnter={() => setLeaning(true)}
              onPointerLeave={() => setLeaning(false)}
              onFocus={() => setLeaning(true)}
              onBlur={() => setLeaning(false)}
              className="text-lg font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500"
            >
              {linkLabel}
            </Link>
          </p>
        </div>

        <div data-no-motes>{children}</div>
      </main>

      <Meander />
    </div>
  )
}
