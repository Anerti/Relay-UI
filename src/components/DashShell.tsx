import { useId, useState, type ReactNode, type RefObject } from 'react'
import { Link, NavLink } from 'react-router'
import type { S } from '../api/types'
import statueUrl from '../assets/athena.webp'
import { ago, initials, plural } from '../pages/format'
import { severityMark } from './severity'
import ApiStatus from './ApiStatus'
import FormError from './FormError'
import GreekBorder from './GreekBorder'
import Meander from './Meander'
import StatueField from './StatueField'

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500'
export const heading = 'font-title text-xs tracking-[0.2em] text-stone-500 uppercase'

const POSES = [statueUrl]

const NAV = [
  {
    to: '/dashboard',
    label: 'Messages',
    icon: (
      <>
        <path d="M6 4.5v15M18 4.5v15M3 4.5h18M3 19.5h18M9 9h6M9 12h6M9 15h3.5" />
        <circle cx="3" cy="4.5" r="1" />
        <circle cx="21" cy="4.5" r="1" />
        <circle cx="3" cy="19.5" r="1" />
        <circle cx="21" cy="19.5" r="1" />
      </>
    ),
  },
  {
    to: '/dashboard/ai',
    label: 'AI',
    icon: (
      <>
        <path d="M6 9.5C6 6.2 8.6 4 12 4s6 2.2 6 5.5V15c0 3.3-2.6 5.5-6 5.5S6 18.3 6 15zM6.5 4.5 8 6.8M17.5 4.5 16 6.8M11.2 12.6l.8 1.2.8-1.2" />
        <circle cx="9.4" cy="9.8" r="1.9" />
        <circle cx="14.6" cy="9.8" r="1.9" />
      </>
    ),
  },
  { to: '/dashboard/users', label: 'Citizens', icon: <path d="M3 9.5 12 4l9 5.5zM6 12v6M10 12v6M14 12v6M18 12v6M4 20.5h16" /> },
  {
    to: '/dashboard/security',
    label: 'Security',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="6.5" />
        <path d="M9 15.5 12 8.5l3 7" />
      </>
    ),
  },
  {
    to: '/dashboard/profile',
    label: 'Profile',
    icon: (
      <>
        <circle cx="12" cy="7" r="3.5" />
        <path d="M3.5 17c0-3.5 3.8-6 8.5-6s8.5 2.5 8.5 6zM9.5 17v3.5h5V17M7.5 20.5h9" />
      </>
    ),
  },
]

type ShellProps = {
  children: ReactNode
  statueSlot?: RefObject<HTMLElement | null>
  statueKey?: string
  flagged?: number
  statue?: boolean
}

export default function DashShell({ children, statueSlot, statueKey, flagged = 0, statue = true }: ShellProps) {
  return (
    <div className="relative isolate flex h-svh flex-col overflow-hidden bg-stone-950 font-serif text-stone-100">
      {statue && <StatueField key={statueKey} slot={statueSlot} poses={POSES} />}
      <GreekBorder />
      <header className="relative flex w-full items-center justify-between gap-4 px-6 pt-10 pb-4 lg:px-16">
        <Link to="/" className={`font-title text-2xl tracking-[0.2em] transition-colors hover:text-gold ${focusRing}`}>
          RELAY
        </Link>
        <nav aria-label="Dashboard">
          <ul className="flex gap-1 sm:gap-4">
            {NAV.map(({ to, label, icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/dashboard'}
                  aria-label={label === 'Security' && flagged > 0 ? `${label}, ${plural(flagged, 'banned host')}` : label}
                  title={label}
                  className={({ isActive }) =>
                    `relative flex border-b-2 px-2.5 py-2 transition-colors ${focusRing} ${
                      isActive ? 'border-gold text-gold' : 'border-transparent text-stone-400 hover:text-stone-100'
                    }`
                  }
                >
                  <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
                    {icon}
                  </svg>
                  {label === 'Security' && flagged > 0 && (
                    <span aria-hidden className="absolute top-0 right-0 min-w-3.5 bg-orange-400 px-0.5 text-center text-[0.625rem] leading-3.5 font-bold text-stone-950">
                      {flagged}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <span className="hidden md:block">
          <ApiStatus />
        </span>
      </header>

      {children}
      <Meander />
    </div>
  )
}

export function When({ iso, className = '' }: { iso: string; className?: string }) {
  return (
    <time dateTime={iso} className={`shrink-0 text-sm text-stone-500 ${className}`}>
      {ago(iso)}
    </time>
  )
}

const AVATAR = { sm: 'size-9 text-sm', md: 'size-10 text-base', lg: 'size-16 text-2xl', xl: 'size-24 text-4xl' }

export function Avatar({ name, size = 'md' }: { name: string; size?: keyof typeof AVATAR }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full border border-gold/50 bg-stone-900 font-bold tracking-wide text-gold shadow-[inset_0_0_0_3px_var(--color-stone-950)] ${AVATAR[size]}`}
    >
      {initials(name)}
    </span>
  )
}

export function AiTag() {
  return <span className="border border-gold/50 px-1.5 text-xs tracking-[0.15em] text-gold uppercase">AI</span>
}

export function SeverityMark({ severity }: { severity: S['EventLogSeverity'] }) {
  return <span aria-hidden className={`inline-block size-1.5 shrink-0 rotate-45 ${severityMark[severity]}`} />
}

type ComposerProps = {
  label: string
  placeholder: string
  onSend: (text: string) => void | Promise<void>
  large?: boolean
  wide?: boolean
  autoFocus?: boolean
  disabled?: boolean
  value?: string
  onValueChange?: (text: string) => void
  error?: string
}

export function Composer({
  label,
  placeholder,
  onSend,
  large = false,
  wide = false,
  autoFocus = false,
  disabled = false,
  value,
  onValueChange,
  error,
}: ComposerProps) {
  const id = useId()
  const [internal, setInternal] = useState('')
  const [sending, setSending] = useState(false)
  const text = value ?? internal
  const busy = disabled || sending

  function change(next: string) {
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }

  async function send() {
    if (busy || !text.trim()) return
    setSending(true)
    try {
      await onSend(text)
      change('')
    } catch {
      return
    } finally {
      setSending(false)
    }
  }

  return (
    <form
      data-no-motes
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        void send()
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className={`mx-auto flex w-full ${wide ? 'max-w-none' : 'max-w-3xl'} items-end gap-4`}>
        <textarea
          id={id}
          name="message"
          rows={1}
          value={text}
          autoFocus={autoFocus}
          autoComplete="off"
          readOnly={busy}
          placeholder={placeholder}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !window.matchMedia('(pointer: coarse)').matches) {
              event.preventDefault()
              void send()
            }
          }}
          className={`field-sizing-content max-h-40 min-h-11 w-full resize-none border-b border-stone-700 bg-transparent py-2 caret-gold outline-none transition-colors placeholder:text-stone-600 hover:border-stone-500 focus:border-gold read-only:text-stone-400 ${large ? 'text-2xl' : 'text-lg'}`}
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className={`min-h-11 cursor-pointer pb-2 text-lg font-bold italic transition-colors hover:text-gold disabled:cursor-default disabled:text-stone-600 ${focusRing}`}
        >
          {busy ? 'Sending…' : 'Send'}
        </button>
      </div>
      <p id={`${id}-hint`} className="sr-only">
        <span className="pointer-coarse:hidden">Press Enter to send, Shift+Enter for a new line.</span>
        <span className="hidden pointer-coarse:inline">Use Send to submit. Enter adds a new line.</span>
      </p>
      <div id={`${id}-error`} className={`mx-auto w-full ${wide ? 'max-w-none' : 'max-w-3xl'}`}>
        <FormError message={error} compact />
      </div>
    </form>
  )
}
