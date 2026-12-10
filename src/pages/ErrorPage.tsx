import { useEffect, useRef, useState } from 'react'
import { useRouteError } from 'react-router'
import ErrorActions from '../components/ErrorActions'
import GreekBorder from '../components/GreekBorder'
import Meander from '../components/Meander'
import SiteHeader from '../components/SiteHeader'
import StatueField from '../components/StatueField'
import { POSES } from '../components/athenaPoses'
import { errorAction, errorCopy } from './errorCopy'
import { errorStatus } from './errorStatus'

type Props = { code: number; data?: unknown; client?: boolean }

export default function ErrorPage({ code, data, client = false }: Props) {
  const { label, head, accent, detail } = errorCopy(code, data, client)
  const statueSlot = useRef<HTMLDivElement>(null)
  const [pose, setPose] = useState(0)

  useEffect(() => {
    document.title = `${code} ${label} · Relay`
    return () => {
      document.title = 'Relay'
    }
  }, [code, label])

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-stone-950 font-serif text-stone-100">
      <StatueField slot={statueSlot} poses={POSES} pose={pose} />

      <GreekBorder />

      <SiteHeader />

      <main className="relative mx-auto grid max-w-7xl gap-8 px-6 pb-16 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[minmax(0,36rem)_1fr] lg:items-center lg:gap-12 lg:px-16 lg:pb-0">
        <div className="order-last flex flex-col gap-4 [--statue-h:26svh] sm:[--statue-h:52svh] lg:self-start lg:pt-1 lg:[--statue-h:min(84svh,calc(100svh-15rem))]">
          <div aria-hidden ref={statueSlot} className="h-(--statue-h)" />
          <div className="-translate-x-[calc(var(--statue-h)*0.062)]">
            <ErrorActions onPose={setPose} action={errorAction(code, client)} align="center" />
          </div>
        </div>

        <div data-no-motes className="relative motion-safe:animate-enter lg:pb-24">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 -left-32 -z-10 size-[34rem] bg-[radial-gradient(circle,rgba(184,144,46,0.12),transparent_68%)]"
          />

          <div className="flex items-end gap-5">
            <span className="font-title text-7xl leading-[0.78] text-gold tabular-nums drop-shadow-[0_0_24px_rgba(184,144,46,0.25)] sm:text-9xl">
              {code}
            </span>
            <span className="mb-1 flex flex-col gap-2">
              <span aria-hidden className="h-px w-10 bg-gold/60" />
              <span className="text-xs tracking-[0.28em] text-stone-400 uppercase">{label}</span>
            </span>
          </div>
          <div aria-hidden className="mt-6 h-px bg-linear-to-r from-gold/50 via-stone-800 to-transparent" />

          <h1 className="mt-7 text-3xl leading-[1.05] text-balance sm:mt-8 sm:text-5xl">
            <span className="font-title">{head}</span> <span className="block font-bold italic sm:inline">{accent}</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-pretty text-stone-400">{detail}</p>
        </div>
      </main>

      <Meander />
    </div>
  )
}

export function RouteError() {
  const error = useRouteError()
  const { code, data, client } = errorStatus(error)
  return <ErrorPage code={code} data={data} client={client} />
}
