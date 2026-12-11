import { PROFILE_SECTIONS } from '../profileSections'

export default function ProfileSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto flex w-full max-w-3xl flex-col gap-5 motion-safe:animate-pulse">
      <span className="sr-only">Loading your profile…</span>
      <div className="flex items-center gap-4 border-b border-stone-800 pb-4">
        <div className="size-16 rounded-full bg-stone-800" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 bg-stone-800" />
          <div className="h-6 w-56 bg-stone-800" />
          <div className="h-3 w-72 max-w-full bg-stone-800" />
        </div>
        <div className="h-8 w-20 bg-stone-800" />
      </div>
      <div className="flex gap-2 border-b border-stone-800 pb-2">
        {PROFILE_SECTIONS.map((section) => (
          <div key={section.id} className="h-8 flex-1 bg-stone-800" />
        ))}
      </div>
      <div className="relative border-y border-stone-700 bg-linear-to-b from-stone-900/65 to-stone-950/25 py-5 sm:px-7">
        <span aria-hidden className="absolute top-6 left-0 h-12 w-0.5 bg-gold/80" />
        <div className="pl-4 sm:pl-5">
          <div className="h-4 w-32 bg-stone-800" />
          <div className="mt-5 space-y-4 border-t border-stone-800 pt-4">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex justify-between gap-6">
                <div className="h-3 w-24 bg-stone-800" />
                <div className="h-3 w-32 bg-stone-800" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
