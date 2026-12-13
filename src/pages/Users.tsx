import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { currentUserRole } from '../api/client'
import { cachedNeighbours, cachedUser, getUser, usersQuery } from '../api/users'
import type { S } from '../api/types'
import { actionButton } from '../components/actionButton'
import { Avatar, focusRing } from '../components/DashShell'
import FormError from '../components/FormError'
import Laurel from '../components/Laurel'
import Pager from '../components/Pager'
import { plural } from './format'
import { formatDate } from './profile/dates'
import { validateSearch } from './searchRule'
import { lastPage } from './securityData'
import { Back } from './security/parts'

const SEARCH_DELAY_MS = 300
const PAGE_SIZE = 10
const grid = 'grid flex-1 grid-rows-[repeat(10,minmax(auto,1fr))] border-t border-stone-800 md:grid-cols-2 md:grid-rows-[repeat(5,minmax(auto,1fr))]'
const cell = 'flex min-w-0 items-center gap-4 border-b border-stone-800 px-4 py-2 md:odd:border-r'
const BASE = '/dashboard/users'
const STATUS = { active: 'border-online/40 text-online', locked: 'border-red-400/50 text-red-300', inactive: 'border-stone-700 text-stone-400' }
const shade = (i: number) =>
  `${i % 2 ? 'max-md:bg-stone-900/45' : ''} ${(Math.floor(i / 2) + i) % 2 ? 'md:bg-stone-900/45' : ''}`
const fullName = (user: S['UserListItem']) => `${user.firstName} ${user.lastName}`

const StatusBadge = ({ status, className = '' }: { status: S['UserStatus']; className?: string }) => (
  <span className={`shrink-0 border px-2 text-sm capitalize ${STATUS[status]} ${className}`}>{status}</span>
)

function MessageAction({ user, className = '' }: { user: S['UserListItem']; className?: string }) {
  return (
    <Link to={`/dashboard?dm=${user.id}`} aria-label={`Message ${fullName(user)}`} className={`relative z-10 shrink-0 ${actionButton} self-center! ${className}`}>
      Message
    </Link>
  )
}

const STANDING = { active: 'in good standing', locked: 'currently locked', inactive: 'currently inactive' }
const fact = 'flex flex-col items-center gap-0.5 px-2 py-2'
const factLabel = 'font-title text-[0.65rem] tracking-[0.2em] text-stone-500 uppercase'

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState<'copy' | 'copied' | 'copy failed'>('copy')
  const show = (state: typeof copied) => {
    setCopied(state)
    setTimeout(() => setCopied('copy'), 1500)
  }
  return (
    <>
      <span className="font-mono text-sm break-all text-stone-300">{id}</span>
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
        className={`ml-2 cursor-pointer text-xs transition-colors hover:text-gold ${copied === 'copy failed' ? 'text-red-300' : 'text-stone-500'} ${focusRing}`}
      >
        <span aria-live="polite">{copied}</span>
      </button>
    </>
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
      className={`group flex min-w-0 items-center gap-3 border border-stone-800 px-3 py-1.5 transition-colors hover:border-gold/50 hover:bg-gold/5 ${next ? 'flex-row-reverse text-right' : ''} ${focusRing}`}
    >
      <span aria-hidden className={`text-gold transition-transform ${next ? 'group-hover:translate-x-1' : 'group-hover:-translate-x-1'}`}>
        {next ? '→' : '←'}
      </span>
      <Avatar name={fullName(user)} size="sm" />
      <span className="min-w-0">
        <span className={`block ${factLabel}`}>{next ? 'Next' : 'Previous'}</span>
        <span className="block truncate font-bold italic transition-colors group-hover:text-gold">{fullName(user)}</span>
      </span>
    </Link>
  )
}

function UserDetail({ id, me }: { id: string; me: string }) {
  const client = useQueryClient()
  const cached = cachedUser(client, me, id)
  const { prev, next } = cachedNeighbours(client, me, id)
  const allowed = !cached || id === me || (currentUserRole() === 'superuser' && cached.role === 'guest')
  const fetched = useQuery({ queryKey: ['user', id], queryFn: () => getUser(id), enabled: allowed })
  const user = fetched.data ?? cached
  const email = fetched.data?.email

  if (!user)
    return (
      <div className="flex flex-col items-start gap-4">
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
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Back to={BASE} label="Citizens" />
      </div>
      <article className="mx-auto w-full max-w-xl border border-gold/45 p-1.5">
        <div className="flex flex-col items-center border border-gold/20 px-6 py-4 text-center">
          <p className={`${factLabel} text-gold!`}>Citizen of Relay</p>
          <div className="mt-2 flex items-end gap-1.5">
            <Laurel className="h-18! w-10!" />
            <Avatar name={name} size="xl" />
            <Laurel className="h-18! w-10! -scale-x-100" />
          </div>
          <h1 className="mt-3 text-4xl leading-none font-bold break-words italic">{name}</h1>
          <p className="text-stone-500">
            @{user.username}
            {id === me && <span className="ml-2 text-gold italic">you</span>}
          </p>
          <p className="mt-2 text-lg leading-relaxed text-stone-300">
            A <span className="text-stone-100">{user.role}</span> of Relay since <span className="text-stone-100">{formatDate(user.createdAt)}</span>,{' '}
            {STANDING[user.userStatus]}.
          </p>
          {id !== me && <MessageAction user={user} className="mt-3 px-6" />}
          <dl className="mt-4 grid w-full grid-cols-2 border-t border-gold/30">
            <div className={fact}>
              <dt className={factLabel}>Status</dt>
              <dd>
                <StatusBadge status={user.userStatus} />
              </dd>
            </div>
            <div className={`${fact} border-l border-stone-800`}>
              <dt className={factLabel}>Last changed</dt>
              <dd>{user.updatedAt ? formatDate(user.updatedAt) : 'never'}</dd>
            </div>
            {email && (
              <div className={`${fact} col-span-2 border-t border-stone-800`}>
                <dt className={factLabel}>Email</dt>
                <dd className="break-all">
                  <a href={`mailto:${email}`} className={`hover:text-gold ${focusRing}`}>
                    {email}
                  </a>
                </dd>
              </div>
            )}
            <div className={`${fact} col-span-2 border-t border-stone-800`}>
              <dt className={factLabel}>Citizen ID</dt>
              <dd>
                <CopyId id={user.id} />
              </dd>
            </div>
          </dl>
        </div>
      </article>
      {(prev || next) && (
        <nav aria-label="Other citizens" className="mx-auto grid w-full max-w-xl grid-cols-2 gap-3">
          <Neighbour user={prev} dir="prev" />
          <Neighbour user={next} dir="next" />
        </nav>
      )}
    </div>
  )
}

function Skeleton() {
  return (
    <ul aria-hidden className={grid}>
      {Array.from({ length: PAGE_SIZE }, (_, i) => (
        <li key={i} className={`${cell} ${shade(i)} motion-safe:animate-pulse`}>
          <span className="size-16 shrink-0 rounded-full bg-stone-900" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-5 w-40 max-w-full bg-stone-900" />
            <span className="h-3 w-20 bg-stone-900/70" />
          </span>
        </li>
      ))}
    </ul>
  )
}

function Card({ user, me, index }: { user: S['UserListItem']; me: boolean; index: number }) {
  const name = fullName(user)
  const active = user.userStatus === 'active'
  return (
    <li className={`lamp-card group relative ${cell} ${shade(index)}`}>
      <span className={`shrink-0 ${active ? '' : 'opacity-60'}`}>
        <Avatar name={name} size="lg" />
      </span>
      <span className="min-w-0 flex-1">
        <Link
          to={`${BASE}/${user.id}`}
          title={name}
          className={`block truncate text-xl leading-tight font-bold italic transition-colors after:absolute after:inset-0 group-hover:text-gold ${active ? '' : 'text-stone-500'} ${focusRing}`}
        >
          {name}
        </Link>
        <span className="block truncate text-sm text-stone-500">@{user.username}</span>
      </span>
      {me ? <span className="shrink-0 text-sm text-gold italic">you</span> : active ? <MessageAction user={user} /> : <StatusBadge status={user.userStatus} />}
    </li>
  )
}

const filtered = (key: string, value: string) => (params: URLSearchParams) => {
  if (value) params.set(key, value)
  else params.delete(key)
  params.delete('page')
  return params
}

function Directory({ userId }: { userId: string }) {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const role: S['UserRole'] = params.get('role') === 'superuser' ? 'superuser' : 'guest'
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1)
  const [input, setInput] = useState(search)
  const [seen, setSeen] = useState(search)
  if (search !== seen) {
    setSeen(search)
    if (search !== input.trim()) setInput(search)
  }
  const problem = validateSearch(input.trim())
  const users = useQuery({ ...usersQuery(userId, { page, size: PAGE_SIZE, role, search: search || undefined, order: 'desc' }), placeholderData: keepPreviousData })

  const update = (key: string, value: string) => setParams(filtered(key, value), { replace: true })
  const go = (next: number) =>
    setParams(
      (current) => {
        if (next > 1) current.set('page', String(next))
        else current.delete('page')
        return current
      },
      { replace: true },
    )

  useEffect(() => {
    const next = input.trim()
    if (next === search || validateSearch(next)) return
    const timer = setTimeout(() => setParams(filtered('q', next), { replace: true }), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [input, search, setParams])

  const meta = users.data?.meta
  const pages = lastPage(meta)
  const noun = role === 'superuser' ? 'superuser' : 'guest'
  const clear = () => {
    setInput('')
    update('q', '')
  }

  return (
    <div className="flex min-h-full flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <h1 className="text-3xl font-bold italic">Citizens</h1>
          <p aria-live="polite" className="text-sm text-stone-500">
            {meta && `${plural(meta.total, noun)}${search ? ` matching “${search}”` : ' on Relay'}`}
          </p>
        </div>
        <div role="group" aria-label="Role" className="flex gap-4">
          {(['guest', 'superuser'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              onClick={() => update('role', value === 'superuser' ? value : '')}
              className={`cursor-pointer underline-offset-[6px] transition-colors ${focusRing} ${
                role === value ? 'text-stone-100 underline decoration-gold' : 'text-stone-500 hover:text-stone-100'
              }`}
            >
              {value === 'guest' ? 'Guests' : 'Superusers'}
            </button>
          ))}
        </div>
      </div>

      <div role="search">
        <label className="relative block">
          <span className="sr-only">Search citizens</span>
          <input
            type="search"
            value={input}
            placeholder="Search by name or username"
            maxLength={100}
            aria-invalid={!!problem}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && clear()}
            className="w-full border-b border-stone-700 bg-transparent py-1.5 pr-8 caret-gold outline-none transition-colors placeholder:text-stone-600 hover:border-stone-500 focus:border-gold [&::-webkit-search-cancel-button]:hidden"
          />
          {input && (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className={`absolute right-0 bottom-1.5 cursor-pointer px-1 text-stone-500 transition-colors hover:text-gold ${focusRing}`}
            >
              ✕
            </button>
          )}
        </label>
        <FormError message={problem} compact />
      </div>

      {users.isPending ? (
        <Skeleton />
      ) : users.isError ? (
        <div className="max-w-xl border border-red-400/25 bg-stone-950/60 p-5">
          <FormError message={users.error.message} compact focus />
          <button type="button" onClick={() => users.refetch()} className={`mt-3 ${actionButton}`}>
            Try again
          </button>
        </div>
      ) : users.data.data.length === 0 ? (
        <div className="flex flex-col items-start gap-3 border-t border-stone-800 py-8">
          <p className="text-lg text-stone-400 italic">
            {users.data.meta.total ? 'Nothing on this page.' : search ? `No ${noun}s match “${search}”.` : `No ${noun}s on Relay yet.`}
          </p>
          {users.data.meta.total ? (
            <button type="button" onClick={() => go(1)} className={actionButton}>
              First page
            </button>
          ) : (
            search && (
              <button type="button" onClick={clear} className={actionButton}>
                Clear search
              </button>
            )
          )}
        </div>
      ) : (
        <div aria-busy={users.isPlaceholderData} className={`flex flex-1 flex-col transition-opacity ${users.isPlaceholderData ? 'opacity-50' : ''}`}>
          <ul className={grid}>
            {users.data.data.map((user, index) => (
              <Card key={user.id} user={user} me={user.id === userId} index={index} />
            ))}
          </ul>
          <div className="h-12 shrink-0">
            <Pager page={page} pages={pages} onGo={go} label="Citizen pages" />
          </div>
        </div>
      )}
    </div>
  )
}

export default function Users({ userId, selected }: { userId: string | null; selected?: string }) {
  if (!userId) return <p className="text-stone-400">Sign in again to view citizens.</p>
  if (selected) return <UserDetail key={selected} id={selected} me={userId} />
  return <Directory userId={userId} />
}
