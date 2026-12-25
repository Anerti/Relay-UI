import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { USERS_PAGE_SIZE, usersQuery, usersTotalQuery } from '../../api/users'
import type { S } from '../../api/types'
import { actionButton } from '../../components/actionButton'
import { Avatar, focusRing } from '../../components/DashShell'
import FormError from '../../components/FormError'
import { ago, fullName, plural } from '../format'
import { validateSearch } from '../searchRule'
import { BASE, MessageAction, overline, RoleMark, StatusBadge } from './parts'

const SEARCH_DELAY_MS = 300

const rollColumns = 'md:grid-cols-[minmax(0,1.7fr)_9.5rem_8.5rem_8.5rem]'
const rollHead = `hidden ${rollColumns} items-center gap-x-5 px-3 py-3 font-title text-[0.67rem] tracking-[0.2em] text-stone-500 uppercase md:grid`
const personRow = `group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t border-stone-800 px-3 py-3 transition-colors md:gap-x-5 md:gap-y-4 ${rollColumns} md:px-3 md:hover:bg-gold/5`

function Skeleton() {
  return (
    <ul aria-hidden>
      {Array.from({ length: USERS_PAGE_SIZE }, (_, i) => (
        <li key={i} className="flex items-center gap-3 border-t border-stone-800 px-3 py-3 motion-safe:animate-pulse">
          <span className="size-10 shrink-0 rounded-full bg-stone-900" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-4 w-44 max-w-full bg-stone-900" />
            <span className="h-3 w-24 bg-stone-900/70" />
          </span>
        </li>
      ))}
    </ul>
  )
}

const filtered = (key: string, value: string) => (params: URLSearchParams) => {
  if (value) params.set(key, value)
  else params.delete(key)
  params.delete('page')
  return params
}

export default function Directory({ userId }: { userId: string }) {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const role: S['UserRole'] = params.get('role') === 'superuser' ? 'superuser' : 'guest'
  const [input, setInput] = useState(search)
  const [seen, setSeen] = useState(search)
  const searchRef = useRef<HTMLInputElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  if (search !== seen) {
    setSeen(search)
    if (search !== input.trim()) setInput(search)
  }
  const problem = validateSearch(input.trim())
  const users = useInfiniteQuery({
    ...usersQuery(userId, { role, search: search || undefined, size: USERS_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
  const { fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = users

  const guestTotal = useQuery(usersTotalQuery(userId, 'guest'))
  const superTotal = useQuery(usersTotalQuery(userId, 'superuser'))
  const counts: Record<S['UserRole'], number | undefined> = { guest: guestTotal.data, superuser: superTotal.data }

  const update = (key: string, value: string) => setParams(filtered(key, value), { replace: true })

  useEffect(() => {
    const next = input.trim()
    if (next === search || validateSearch(next)) return
    const timer = setTimeout(() => setParams(filtered('q', next), { replace: true }), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [input, search, setParams])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      event.preventDefault()
      searchRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 })
  }, [role, search])

  useEffect(() => {
    const sentinel = sentinelRef.current
    const root = listRef.current
    if (!sentinel || !root || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage()
      },
      { root, rootMargin: '0px 0px 320px 0px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  const allUsers = users.data?.pages.flatMap((page) => page.data) ?? []
  const total = users.data?.pages[0]?.meta.total
  const noun = role === 'superuser' ? 'superuser' : 'guest'
  const clear = () => {
    setInput('')
    update('q', '')
  }

  const range = total !== undefined ? `Showing ${allUsers.length} of ${plural(total, noun)}` : ''
  const failed = users.isError && !users.isFetchNextPageError
  const showingList = !users.isPending && !failed && allUsers.length > 0

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[74rem] flex-col">
      <div className="flex shrink-0 flex-col gap-4 pt-4 pb-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={overline}>Citizens of Relay</p>
            <h1 className="text-4xl leading-none font-bold italic">Citizens</h1>
            <p aria-live="polite" className="mt-1.5 text-sm text-stone-400">
              {total !== undefined && (
                <>
                  <strong className="font-normal text-stone-200">{total}</strong> {noun}
                  {total === 1 ? '' : 's'}
                  {search ? <> matching “{search}”</> : ' on Relay'}
                </>
              )}
            </p>
          </div>

          <div role="group" aria-label="Filter by role" className="inline-flex rounded-sm border border-stone-800 bg-stone-900/65 p-[3px]">
            {(['guest', 'superuser'] as const).map((value) => {
              const active = role === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update('role', value === 'superuser' ? value : '')}
                  className={`min-h-9 cursor-pointer rounded-[1px] px-4 py-1 text-sm transition-colors ${focusRing} ${
                    active ? 'bg-gold/15 text-gold shadow-[inset_0_-1px_0_var(--color-gold)]' : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {value === 'guest' ? 'Guests' : 'Superusers'}
                  {counts[value] !== undefined && <span className="ml-1 text-xs opacity-70 tabular-nums">{counts[value]}</span>}
                </button>
              )
            })}
          </div>
        </div>

        <div role="search">
          <div className="flex items-center gap-3 border border-stone-800 bg-stone-950/70 px-3 py-2 transition-colors focus-within:border-gold/60 focus-within:shadow-[0_0_0_3px_rgb(184_144_46/0.1)]">
            <svg aria-hidden viewBox="0 0 24 24" className="size-4.5 shrink-0 stroke-stone-500" fill="none" strokeWidth="1.6">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 4.5 4.5" />
            </svg>
            <label className="sr-only" htmlFor="citizen-search">
              Search citizens
            </label>
            <input
              id="citizen-search"
              ref={searchRef}
              type="search"
              value={input}
              placeholder="Search by name or username"
              maxLength={100}
              autoComplete="off"
              aria-invalid={!!problem}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => event.key === 'Escape' && input && clear()}
              className="min-w-0 flex-1 bg-transparent py-1 text-stone-100 caret-gold outline-none placeholder:text-stone-600 [&::-webkit-search-cancel-button]:hidden"
            />
            {!input && (
              <kbd aria-hidden className="shrink-0 rounded-sm border border-stone-700 px-1.5 font-mono text-[0.7rem] leading-5 text-stone-500">
                /
              </kbd>
            )}
            {input && (
              <button type="button" onClick={clear} className={`shrink-0 cursor-pointer px-1 text-sm text-stone-400 transition-colors hover:text-gold ${focusRing}`}>
                Clear
              </button>
            )}
          </div>
          {problem && <p role="alert" className="mt-1 ml-1 text-sm text-red-300">{problem}</p>}
        </div>

        {showingList && (
          <div className={rollHead} aria-hidden>
            <span>Citizen</span>
            <span>Standing</span>
            <span>Joined</span>
            <span className="text-right">Actions</span>
          </div>
        )}
      </div>

      {users.isPending ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Skeleton />
        </div>
      ) : failed ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="max-w-xl border border-red-400/25 bg-stone-950/60 p-5">
            <FormError message={users.error.message} compact focus />
            <button type="button" onClick={() => users.refetch()} className={`mt-3 ${actionButton}`}>
              Try again
            </button>
          </div>
        </div>
      ) : allUsers.length === 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col items-start gap-3 border-t border-stone-800 py-10">
            <p className="text-lg text-stone-400 italic">
              {search ? `No ${noun}s match “${search}”.` : `No ${noun}s on Relay yet.`}
            </p>
            {search && (
              <button type="button" onClick={clear} className={actionButton}>
                Clear search
              </button>
            )}
          </div>
        </div>
      ) : (
        <div aria-busy={users.isPlaceholderData || isFetchingNextPage} className={`flex min-h-0 flex-1 flex-col transition-opacity ${users.isPlaceholderData ? 'opacity-50' : ''}`}>
          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto">
            <ul>
              {allUsers.map((user) => {
                const name = fullName(user)
                const me = user.id === userId
                const muted = user.userStatus !== 'active'
                return (
                  <li key={user.id} className={personRow}>
                    <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-gold opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" />
                    <div className={`row-span-2 flex min-w-0 items-center gap-3 md:row-span-1 ${muted ? 'opacity-70' : ''}`}>
                      <Avatar name={name} size="md" />
                      <span className="min-w-0">
                        <span className="flex min-w-0 items-center gap-2">
                          <Link
                            to={`${BASE}/${user.id}`}
                            title={name}
                            className={`block min-w-0 truncate text-lg leading-tight font-bold italic transition-colors after:absolute after:inset-0 group-hover:text-gold ${focusRing}`}
                          >
                            {name}
                          </Link>
                          {me && <span className="shrink-0 text-sm text-gold italic">you</span>}
                          <RoleMark role={user.role} />
                        </span>
                        <span className="block truncate text-sm text-stone-500">@{user.username}</span>
                      </span>
                    </div>
                    <div className="justify-self-end md:justify-self-auto">
                      <StatusBadge status={user.userStatus} />
                    </div>
                    <time dateTime={user.createdAt} className="hidden text-sm whitespace-nowrap text-stone-400 md:block">
                      {ago(user.createdAt)}
                    </time>
                    <div className="flex items-center justify-end gap-2">
                      {!me && user.userStatus === 'active' && <MessageAction user={user} />}
                      <span aria-hidden className="hidden text-stone-500 transition-all group-hover:translate-x-0.5 group-hover:text-gold md:inline">
                        →
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
            {hasNextPage && <div ref={sentinelRef} aria-hidden className="h-px shrink-0" />}
          </div>
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 border-t border-stone-800 px-3 py-3 text-sm text-stone-500">
            <span className="tabular-nums">{range}</span>
            <div className="flex min-h-8 flex-wrap items-center justify-end gap-3">
              {isFetchNextPageError && (
                <span role="alert" className="text-xs text-red-300">
                  {users.error?.message}
                </span>
              )}
              {hasNextPage ? (
                <button
                  type="button"
                  onClick={() => void fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className={`cursor-pointer border border-stone-800 px-2.5 py-1 text-xs text-stone-300 transition-colors hover:border-gold hover:bg-gold/5 hover:text-gold disabled:cursor-default disabled:opacity-55 disabled:hover:border-stone-800 disabled:hover:bg-transparent disabled:hover:text-stone-300 ${focusRing}`}
                >
                  {isFetchingNextPage ? 'Loading…' : isFetchNextPageError ? 'Try again' : 'Load more'}
                </button>
              ) : (
                <span className="text-xs italic text-stone-500">End of roll</span>
              )}
            </div>
          </footer>
        </div>
      )}
    </div>
  )
}
