import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { currentUserRole } from '../../api/client'
import { cachedNeighbours, cachedUser, getUser, userKey } from '../../api/users'
import type { S } from '../../api/types'
import { actionButton } from '../../components/actionButton'
import { Avatar, focusRing, heading } from '../../components/DashShell'
import FormError from '../../components/FormError'
import Laurel from '../../components/Laurel'
import { fullName } from '../format'
import { formatDate } from '../profile/dates'
import { Back } from '../security/parts'
import { BASE, MessageAction, overline, RoleMark, StatusBadge } from './parts'

const STANDING = { active: 'in good standing', locked: 'currently locked', inactive: 'currently inactive' }
const factLabel = 'font-title text-[0.62rem] tracking-[0.18em] text-stone-500 uppercase'

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState<'copy' | 'copied' | 'copy failed'>('copy')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const show = (state: typeof copied) => {
    setCopied(state)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied('copy'), 1500)
  }

  return (
    <span className="flex items-center gap-2">
      <code className="font-mono text-sm break-all text-stone-300">{id}</code>
      <button
        type="button"
        aria-label="Copy citizen ID"
        onClick={() =>
          Promise.resolve()
            .then(() => navigator.clipboard.writeText(id))
            .then(
              () => show('copied'),
              () => show('copy failed'),
            )
        }
        className={`shrink-0 cursor-pointer border border-stone-700 px-1.5 py-0.5 text-xs transition-colors hover:border-gold hover:text-gold ${
          copied === 'copy failed' ? 'border-red-400/55 text-red-300' : 'text-stone-400'
        } ${focusRing}`}
      >
        <span aria-live="polite">{copied}</span>
      </button>
    </span>
  )
}

function Neighbour({ user, dir }: { user?: S['UserListItem']; dir: 'prev' | 'next' }) {
  if (!user) return <span aria-hidden />
  const next = dir === 'next'
  return (
    <Link
      to={`${BASE}/${user.id}`}
      replace
      rel={dir}
      className={`group flex min-w-0 items-center gap-3 border border-stone-800 px-3 py-2 transition-colors hover:border-gold/55 hover:bg-gold/5 ${
        next ? 'flex-row-reverse text-right' : ''
      } ${focusRing}`}
    >
      <span aria-hidden className={`text-lg text-gold transition-transform ${next ? 'group-hover:translate-x-1' : 'group-hover:-translate-x-1'}`}>
        {next ? '→' : '←'}
      </span>
      <span className="min-w-0">
        <span className={`block ${factLabel}`}>{next ? 'Next' : 'Previous'}</span>
        <span className="block truncate font-bold italic text-stone-200 transition-colors group-hover:text-gold">{fullName(user)}</span>
      </span>
    </Link>
  )
}

const Fact = ({ label, value, className = '' }: { label: string; value: ReactNode; className?: string }) => (
  <div className={`min-w-0 px-5 py-4 ${className}`}>
    <dt className={factLabel}>{label}</dt>
    <dd className="mt-1.5 min-h-6 text-stone-200">{value}</dd>
  </div>
)

export default function UserDetail({ id, me }: { id: string; me: string }) {
  const client = useQueryClient()
  const cached = cachedUser(client, me, id)
  const { prev, next } = cachedNeighbours(client, me, id)
  const allowed = !cached || id === me || (currentUserRole() === 'superuser' && cached.role === 'guest')
  const fetched = useQuery({
    queryKey: userKey(me, id),
    queryFn: () => getUser(id, 'Could not load this citizen. Try again.'),
    enabled: allowed,
  })
  const detail = allowed ? fetched.data : undefined
  const user = detail ?? cached
  const email = detail?.email

  if (!user)
    return (
      <div className="mx-auto flex w-full max-w-[74rem] flex-col items-start gap-4 pt-4">
        <Back to={BASE} label="Citizens" />
        {fetched.isError ? (
          <div className="max-w-xl border border-red-400/25 bg-stone-950/60 p-5">
            <FormError message={fetched.error.message} compact focus />
            <button type="button" onClick={() => fetched.refetch()} className={`mt-3 ${actionButton}`}>
              Try again
            </button>
          </div>
        ) : (
          <p className="text-stone-500">Loading this citizen…</p>
        )}
      </div>
    )

  const name = fullName(user)
  const standing = STANDING[user.userStatus]
  return (
    <div className="mx-auto flex w-full max-w-[74rem] flex-col gap-3 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Back to={BASE} label="Citizens" />
        <p className="font-title text-[0.66rem] tracking-[0.2em] text-stone-500 uppercase">Citizen dossier</p>
      </div>

      <article className="relative overflow-hidden border border-gold/45 bg-stone-900/90">
        <span aria-hidden className="pointer-events-none absolute top-2 left-2 h-5 w-5 border-t border-l border-gold" />
        <span aria-hidden className="pointer-events-none absolute right-2 bottom-2 h-5 w-5 border-r border-b border-gold" />

        <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 px-8 py-7 max-md:grid-cols-[auto_minmax(0,1fr)] max-md:gap-x-4 max-md:px-5">
          <div className="flex items-end gap-1.5 self-start">
            <Laurel className="h-16 w-7 max-md:hidden" />
            <Avatar name={name} size="xl" />
            <Laurel className="h-16 w-7 -scale-x-100 max-md:hidden" />
          </div>
          <div className="min-w-0">
            <p className={overline}>Citizen of Relay</p>
            <h1 className="mt-1 text-4xl leading-tight font-bold italic break-words">{name}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-stone-500">
              @{user.username}
              {id === me && <span className="text-gold italic">you</span>}
              <RoleMark role={user.role} />
            </p>
            <p className="mt-3 text-stone-300">
              A <strong className="font-normal text-stone-100">{user.role}</strong> of Relay since{' '}
              <strong className="font-normal text-stone-100">{formatDate(user.createdAt)}</strong>, {standing}.
            </p>
          </div>
          <div className="max-md:col-span-2 max-md:justify-self-start">{id !== me && user.userStatus === 'active' && <MessageAction user={user} hero />}</div>
        </header>

        <dl className="grid grid-cols-2 border-t border-gold/30 border-b border-stone-800 md:grid-cols-4">
          <Fact label="Status" value={<StatusBadge status={user.userStatus} />} className="border-stone-800 md:border-r" />
          <Fact label="Joined" value={formatDate(user.createdAt)} className="border-stone-800 max-md:border-l md:border-r" />
          <Fact label="Last changed" value={user.updatedAt ? formatDate(user.updatedAt) : 'never'} className="border-stone-800 max-md:border-t md:border-r" />
          <Fact label="Role" value={<span className="capitalize">{user.role}</span>} className="border-stone-800 max-md:border-t max-md:border-l" />
        </dl>

        <div className="grid grid-cols-2 max-md:grid-cols-1">
          <section className="px-8 py-6 max-md:px-5" aria-labelledby="contact-title">
            <h2 id="contact-title" className={heading}>
              Contact
            </h2>
            <div className="mt-2">
              {email ? (
                <a href={`mailto:${email}`} className={`text-stone-200 break-all underline decoration-stone-600 underline-offset-4 transition-colors hover:text-gold hover:decoration-gold ${focusRing}`}>
                  {email}
                </a>
              ) : allowed && fetched.isError ? (
                <div>
                  <p role="alert" className="text-sm text-red-300">{fetched.error.message}</p>
                  <button type="button" onClick={() => fetched.refetch()} className={`mt-2 ${actionButton}`}>
                    Try again
                  </button>
                </div>
              ) : allowed && fetched.isPending ? (
                <span className="text-stone-600 italic">…</span>
              ) : (
                <p className="text-stone-500 italic">Hidden — only visible to the citizen, or to a superuser for a guest.</p>
              )}
            </div>
          </section>
          <section className="border-l border-stone-800 px-8 py-6 max-md:border-t max-md:border-l-0 max-md:px-5" aria-labelledby="standing-title">
            <h2 id="standing-title" className={heading}>
              Standing
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-stone-400">
              <StatusBadge status={user.userStatus} />
              <span>{standing}.</span>
            </div>
            <div className="mt-4">
              <span className={`block ${factLabel}`}>Citizen ID</span>
              <div className="mt-1.5">
                <CopyId id={user.id} />
              </div>
            </div>
          </section>
        </div>
      </article>

      {(prev || next) && (
        <nav aria-label="Other citizens" className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <Neighbour user={prev} dir="prev" />
          <Neighbour user={next} dir="next" />
        </nav>
      )}
    </div>
  )
}
