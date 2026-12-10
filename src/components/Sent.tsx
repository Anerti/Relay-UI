import type { ReactNode } from 'react'

const focusOnMount = (el: HTMLElement | null) => el?.focus()

export default function Sent({ email, purpose, children }: { email: string; purpose: string; children?: ReactNode }) {
  return (
    <section className="border-y border-gold/30 py-10">
      <h2 ref={focusOnMount} tabIndex={-1} className="text-3xl font-bold italic outline-none">
        Check your inbox.
      </h2>
      <p className="mt-4 text-lg leading-relaxed text-stone-400">
        We sent a confirmation link to <span className="text-stone-100">{email}</span>. Open it within 15 minutes and
        confirm to {purpose}.
      </p>
      <p className="mt-6 text-sm text-stone-500">Nothing yet? Check your spam folder.</p>
      {children}
    </section>
  )
}
