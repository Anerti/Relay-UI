import { focusRing } from './DashShell'

const pagerButton = `cursor-pointer border border-stone-800 px-3 py-1 text-sm text-stone-300 transition-colors hover:border-gold hover:text-gold disabled:cursor-default disabled:text-stone-600 disabled:hover:border-stone-800 ${focusRing}`

export default function Pager({ page, pages, onGo, label }: { page: number; pages: number; onGo: (page: number) => void; label: string }) {
  if (pages <= 1) return null
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-center gap-4">
      <button type="button" disabled={page <= 1} onClick={() => onGo(page - 1)} className={pagerButton}>
        ← Previous
      </button>
      <span className="text-sm text-stone-500">
        Page {page} of {pages}
      </span>
      <button type="button" disabled={page >= pages} onClick={() => onGo(page + 1)} className={pagerButton}>
        Next →
      </button>
    </nav>
  )
}
