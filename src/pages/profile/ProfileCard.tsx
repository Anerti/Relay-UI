import type { ReactNode } from 'react'
import type { ProfileSection } from '../profileSections'

export default function ProfileCard({
  title,
  section,
  meta,
  danger = false,
  children,
}: {
  title: string
  section: ProfileSection
  meta?: ReactNode
  danger?: boolean
  children: ReactNode
}) {
  return (
    <section
      className={`relative border-y py-5 sm:px-7 sm:py-6 ${
        danger
          ? 'border-red-400/30 bg-linear-to-b from-red-950/20 to-stone-950/25'
          : 'border-stone-700 bg-linear-to-b from-stone-900/65 to-stone-950/25'
      }`}
    >
      <span aria-hidden className={`absolute top-6 left-0 h-12 w-0.5 ${danger ? 'bg-red-400/80' : 'bg-gold/80'}`} />
      <div className="pl-4 sm:pl-5">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2
            data-section-heading={section}
            tabIndex={-1}
            className={`font-title text-lg tracking-[0.18em] uppercase focus:outline-none sm:text-xl ${danger ? 'text-red-300' : 'text-gold'}`}
          >
            {title}
          </h2>
          {meta}
        </header>
        <div className={`mt-4 border-t pt-5 ${danger ? 'border-red-400/20' : 'border-stone-800'}`}>{children}</div>
      </div>
    </section>
  )
}
