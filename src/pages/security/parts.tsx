import { useId, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { focusRing, heading } from '../../components/DashShell'
import type { Host } from '../securityData'

export const BASE = '/dashboard/security'
export const PAGE_SIZE = 20
export const rule = `border-b border-gold/30 pb-2 ${heading} text-stone-400`
export const columns = 'grid items-start gap-x-12 gap-y-6 xl:grid-cols-2'
export const stack = 'flex flex-col gap-6'
const pagerButton = `cursor-pointer border border-stone-800 px-3 py-1 text-sm text-stone-300 transition-colors hover:border-gold hover:text-gold disabled:cursor-default disabled:text-stone-600 disabled:hover:border-stone-800 ${focusRing}`

export type Toggle = (host: Host) => void
export type Controls = { current?: string; pendingId?: string; onToggle: Toggle }

function Control({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className={heading}>
        {label}
      </span>
      {children(id)}
    </div>
  )
}

export function Choice({ label, value, options, onChange }: { label: string; value: string; options: [string, ReactNode][]; onChange: (v: string) => void }) {
  return (
    <Control label={label}>
      {(id) => (
        <div role="group" aria-labelledby={id} className="flex divide-x divide-stone-800 border border-stone-800">
          {options.map(([v, l]) => (
            <button
              key={v}
              type="button"
              aria-pressed={value === v}
              onClick={() => onChange(v)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-1 text-sm transition-colors ${focusRing} ${
                value === v ? 'bg-gold/10 text-gold' : 'text-stone-400 hover:bg-stone-900 hover:text-stone-100'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      )}
    </Control>
  )
}

export function Pick({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <Control label={label}>
      {(id) => (
        <select aria-labelledby={id} value={value} onChange={(e) => onChange(e.target.value)} className="select">
          {options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      )}
    </Control>
  )
}

export function Order({ asc, onChange }: { asc: boolean; onChange: (asc: boolean) => void }) {
  return (
    <Control label="Order">
      {(id) => (
        <button
          type="button"
          aria-describedby={id}
          onClick={() => onChange(!asc)}
          title="Reverse the order"
          className={`flex cursor-pointer items-center gap-2 border border-stone-800 px-3 py-1 text-sm text-stone-300 transition-colors hover:border-gold hover:text-gold ${focusRing}`}
        >
          <span aria-hidden className={`text-gold transition-transform ${asc ? 'rotate-180' : ''}`}>
            ↓
          </span>
          {asc ? 'Oldest first' : 'Newest first'}
        </button>
      )}
    </Control>
  )
}

export function Pager({ page, pages, onGo, label }: { page: number; pages: number; onGo: (page: number) => void; label: string }) {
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

export function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-stone-800">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-6 py-2">
          <dt className="shrink-0 text-stone-500">{k}</dt>
          <dd className="min-w-0 text-right break-words">{v == null || v === false || v === '' ? <span className="text-stone-600">unknown</span> : v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Back({ to, label }: { to: string; label: string }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return (
    <Link
      to={to}
      onClick={(e) => {
        if (key === 'default') return
        e.preventDefault()
        navigate(-1)
      }}
      className={`text-stone-400 hover:text-gold ${focusRing}`}
    >
      ← {label}
    </Link>
  )
}

export const Missing = ({ what, back }: { what: string; back: string }) => (
  <p className="text-stone-400">
    This {what} does not exist or is recorded on another account.{' '}
    <Link to={back} className={`text-gold hover:underline ${focusRing}`}>
      Go back
    </Link>
  </p>
)

export const NoHosts = () => (
  <p className="text-stone-400">
    No hosts are recorded on your account yet.{' '}
    <Link to={BASE} className={`text-gold hover:underline ${focusRing}`}>
      Back to overview
    </Link>
  </p>
)
