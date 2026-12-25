import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { currentUserId } from '../api/client'
import { hostsQuery } from '../api/hosts'
import { cachedUser } from '../api/users'
import type { S } from '../api/types'
import DashShell, { AiTag, Avatar, Composer, focusRing, heading, SeverityMark, When } from '../components/DashShell'
import Thread from '../components/Thread'
import AiConversation from './ai/AiConversation'
import AiHome from './ai/AiHome'
import AiList from './ai/AiList'
import { ME, MESSAGES, MOCK_AI_REPLY, PEOPLE, threads, USERS } from './dashboardData'
import { ago, newer } from './format'
import Profile from './Profile'
import { isProfileSection } from './profileSections'
import Security from './Security'
import Users from './Users'

const THINK_MS = 900

type Selection = { kind: 'dm' | 'ai'; id: string } | { kind: 'new' } | null

const now = () => new Date().toISOString()
const rowClass = (active: boolean) =>
  `flex w-full cursor-pointer items-center gap-3 border-l-2 px-4 py-3 text-left transition-colors ${focusRing} ${
    active ? 'border-gold bg-stone-900' : 'border-transparent hover:bg-stone-900/60'
  }`

function StatuePage({ slot, children, centered = false }: { slot: RefObject<HTMLDivElement | null>; children: ReactNode; centered?: boolean }) {
  const { pathname } = useLocation()
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [pathname])
  return (
    <main className={`relative grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] pb-8 ${centered ? '' : 'lg:grid-cols-[minmax(0,1fr)_clamp(16rem,26vw,30rem)] lg:gap-12 lg:px-16'}`}>
      <div ref={scroller} className={`relative min-h-0 overflow-y-auto px-6 ${centered ? 'pb-4' : 'py-4 lg:pr-4 lg:pl-0'}`}>
        {children}
      </div>
      {!centered && <div aria-hidden ref={slot} className="hidden lg:block" />}
    </main>
  )
}

export default function Dashboard() {
  const { view, sub, id, log } = useParams()
  const [params, setParams] = useSearchParams()
  const [messages, setMessages] = useState(MESSAGES)
  const [writing, setWriting] = useState<Record<string, boolean>>({})
  const [query, setQuery] = useState('')
  const [hiddenListFor, setHiddenListFor] = useState<string | null>(null)
  const [contacts, setContacts] = useState<Record<string, S['UserListItem']>>({})
  const client = useQueryClient()
  const slot = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const userId = currentUserId()
  const hosts = useQuery(hostsQuery(userId))
  const banned = hosts.data?.data.filter((h) => h.status === 'banned').length ?? 0

  const isAi = view === 'ai'
  const dm = params.get('dm')
  const contact = dm && !PEOPLE[dm] && dm !== userId ? (contacts[dm] ?? cachedUser(client, userId, dm)) : undefined
  const known = contact ? { ...contacts, [contact.id]: contact } : contacts
  const names: Record<string, string> = { ...PEOPLE, ...Object.fromEntries(Object.values(known).map((u) => [u.id, `${u.firstName} ${u.lastName}`])) }
  const sel: Selection = isAi
    ? sub === 'new'
      ? { kind: 'new' }
      : sub
        ? { kind: 'ai', id: sub }
        : null
    : dm && names[dm] && dm !== ME.id && dm !== userId
      ? { kind: 'dm', id: dm }
      : null
  const aiParams = params.toString()
  const aiHome = `/dashboard/ai${aiParams ? `?${aiParams}` : ''}`
  const hideList = isAi && sel?.kind === 'ai' && hiddenListFor === sel.id
  const open = (s: Selection) =>
    s?.kind === 'dm' ? setParams({ dm: s.id }) : navigate(s ? `/dashboard/ai/${s.kind === 'new' ? 'new' : s.id}` : isAi ? aiHome : '/dashboard')

  const q = query.trim().toLowerCase()
  const shownThreads = threads(messages, ME.id, names).filter((t) => !q || t.name.toLowerCase().includes(q) || t.last.content.toLowerCase().includes(q))
  const busy = (key: string, on: boolean) => setWriting((w) => ({ ...w, [key]: on }))

  function send(userId: string, content: string, issuer: S['MessageIssuer'] = 'human', replyTo: string | null = null) {
    if (contact && !contacts[contact.id]) setContacts(known)
    setMessages((m) => [{ id: `local-${Date.now()}`, senderId: ME.id, receiverId: userId, replyTo, issuer, content, createdAt: now(), updatedAt: null }, ...m])
  }

  function replyWithAi(userId: string, messageId: string) {
    busy(`dm:${userId}`, true)
    setTimeout(() => {
      send(userId, MOCK_AI_REPLY, 'agent', messageId)
      busy(`dm:${userId}`, false)
    }, THINK_MS)
  }

  const back = (
    <button type="button" onClick={() => open(null)} className={`min-h-11 cursor-pointer whitespace-nowrap text-stone-400 hover:text-gold lg:hidden ${focusRing}`}>
      ← Back
    </button>
  )

  let pane
  let about
  if (sel?.kind === 'dm') {
    const name = names[sel.id]
    const thread = messages.filter((m) => m.senderId === sel.id || m.receiverId === sel.id).sort(newer).reverse()
    const last = thread.at(-1)
    const key = `dm:${sel.id}`
    const awaiting = last && last.senderId === sel.id && !writing[key]
    const user = USERS.find((u) => u.id === sel.id) ?? known[sel.id]
    const date = (iso: string) => new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })
    const facts: [string, string][] = [
      ['Member since', user ? date(user.createdAt) : 'unknown'],
      ['Messages', `${thread.filter((m) => m.senderId === sel.id).length} from them · ${thread.filter((m) => m.senderId === ME.id).length} from you`],
      ['Written by your AI', `${thread.filter((m) => m.senderId === ME.id && m.issuer === 'agent').length}`],
      ['First message', thread[0] ? date(thread[0].createdAt) : 'none yet'],
    ]
    about = (
      <aside aria-label={`About ${name}`} className="hidden min-h-0 flex-col items-center overflow-y-auto border-l border-stone-800 pl-10 text-center xl:flex">
        <Avatar name={name} size="xl" />
        <h2 className="mt-4 text-2xl font-bold italic">{name}</h2>
        {user && <p className="text-stone-400">@{user.username}</p>}
        {user && user.userStatus !== 'active' && <p className="mt-2 text-sm text-red-300">Account {user.userStatus}</p>}
        <dl className="mt-8 w-full divide-y divide-stone-800 border-t border-gold/30 text-left">
          {facts.map(([k, v]) => (
            <div key={k} className="py-3">
              <dt className={heading}>{k}</dt>
              <dd className="mt-1">{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
    )
    pane = (
      <>
        <div className="flex items-center gap-4 border-b border-stone-800 pb-4">
          {back}
          <Avatar name={name} />
          <h1 className="truncate text-2xl font-bold italic">{name}</h1>
          <span className="hidden shrink-0 text-sm text-stone-500 sm:inline">{awaiting ? 'waiting on your reply' : last && `last message ${ago(last.createdAt)}`}</span>
        </div>
        <Thread
          key={sel.id}
          writing={!!writing[key]}
          lines={thread.map((m) => ({ id: m.id, mine: m.senderId === ME.id, ai: m.issuer === 'agent', content: m.content, at: m.createdAt }))}
        />
        {awaiting && (
          <button
            type="button"
            onClick={() => replyWithAi(sel.id, last.id)}
            className={`mb-4 flex cursor-pointer items-center gap-3 self-start border border-gold/40 px-3 py-1.5 text-gold transition-colors hover:border-gold ${focusRing}`}
          >
            <AiTag />
            Reply with AI
            <span className="text-sm text-stone-500">sends on your behalf</span>
          </button>
        )}
        <Composer key={sel.id} autoFocus label={`Message ${name}`} placeholder={`Message ${name}…`} onSend={(t) => send(sel.id, t)} />
      </>
    )
  } else if (sel?.kind === 'ai') {
    pane = (
      <AiConversation
        key={sel.id}
        userId={userId}
        conversationId={sel.id}
        back={back}
        sidebarHidden={hideList}
        onToggleSidebar={() => setHiddenListFor((current) => (current === sel.id ? null : sel.id))}
      />
    )
  } else if (!isAi) {
    pane = (
      <div className="relative flex min-h-0 flex-1 flex-col justify-end">
        <div aria-hidden ref={slot} className="min-h-0 flex-1" />
        <div data-no-motes className="relative mx-auto w-full max-w-xl pt-4 pb-10 text-center">
          <h1 className="text-3xl">
            <span className="font-title">Your </span>
            <span className="font-bold italic">messages.</span>
          </h1>
          <p className="mt-2 text-stone-400">Pick a conversation, or find someone to write to.</p>
          <Link
            to="/dashboard/users"
            className={`mt-6 inline-block border border-stone-700 px-4 py-1.5 text-stone-300 transition-colors hover:border-gold hover:text-gold ${focusRing}`}
          >
            Find people
          </Link>
        </div>
      </div>
    )
  } else {
    pane = <AiHome userId={userId} isNew={sel?.kind === 'new'} back={back} slot={slot} />
  }

  if (view && !['security', 'profile', 'users', 'ai'].includes(view)) return <Navigate to="/dashboard" replace />
  if (view === 'profile' && sub && !isProfileSection(sub)) return <Navigate to="/dashboard/profile" replace />
  if ((sub && view !== 'security' && view !== 'profile' && view !== 'users' && !isAi) || (id && view !== 'security') || (log && (view !== 'security' || sub !== 'activity')))
    return <Navigate to={`/dashboard/${view ?? ''}`} replace />
  if (view && !isAi) {
    const centered = view === 'users'
    return (
      <DashShell statueSlot={slot} statueKey="page" flagged={banned} statue={!centered}>
        <StatuePage slot={slot} centered={centered}>
          {view === 'security' ? <Security sub={sub} id={id} log={log} /> : view === 'users' ? <Users userId={userId} selected={sub} /> : <Profile />}
        </StatuePage>
      </DashShell>
    )
  }

  return (
    <DashShell statueSlot={slot} statueKey={sel ? 'thread' : `${view ?? 'messages'}-home`} flagged={banned}>
      <main
        className={`relative grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] pb-8 lg:gap-12 lg:px-16 ${hideList ? 'lg:grid-cols-[minmax(0,1fr)]' : 'lg:grid-cols-[20rem_minmax(0,1fr)]'} ${about ? 'xl:grid-cols-[20rem_minmax(0,1fr)_18rem]' : ''}`}
      >
        <aside className={`${hideList ? 'hidden' : sel ? 'hidden lg:flex' : 'flex'} min-h-0 flex-col px-2 lg:px-0`}>
          {isAi ? (
            <AiList userId={userId} selected={sel?.kind === 'ai' ? sel.id : undefined} />
          ) : (
            <>
              <Link
                to="/dashboard/users"
                className={`mx-4 border border-gold/40 py-2 text-center text-lg font-bold italic transition-colors hover:border-gold hover:text-gold ${focusRing}`}
              >
                New message
              </Link>
              <label className="mx-4 mt-4 block">
                <span className="sr-only">Search messages</span>
                <input
                  type="search"
                  value={query}
                  placeholder="Search messages"
                  onChange={(event) => setQuery(event.target.value)}
                  className="w-full border-b border-stone-800 bg-transparent py-1.5 caret-gold outline-none placeholder:text-stone-600 focus:border-gold"
                />
              </label>

              <div className="mt-2 min-h-0 flex-1 overflow-y-auto">
                <h2 className={`mt-6 mb-2 px-4 ${heading}`}>Direct messages</h2>
                <ul>
                  {shownThreads.map((t) => {
                    const awaiting = t.awaiting && !writing[`dm:${t.userId}`]
                    return (
                      <li key={t.userId}>
                        <button
                          type="button"
                          disabled={!names[t.userId]}
                          onClick={() => open({ kind: 'dm', id: t.userId })}
                          className={`${rowClass(sel?.kind === 'dm' && sel.id === t.userId)} disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent`}
                        >
                          <Avatar name={t.name} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className={`flex items-center gap-2 ${awaiting ? 'font-bold italic' : ''}`}>
                              {t.name}
                              {awaiting && <SeverityMark severity="medium" />}
                              {awaiting && <span className="sr-only">(waiting on your reply)</span>}
                            </span>
                            <span className="block truncate text-sm text-stone-400">
                              {t.last.senderId === ME.id && (t.last.issuer === 'agent' ? 'AI: ' : 'You: ')}
                              {t.last.content}
                            </span>
                          </span>
                          <When iso={t.last.createdAt} />
                        </button>
                      </li>
                    )
                  })}
                  {shownThreads.length === 0 && <li className="px-4 py-2 text-sm text-stone-500">No matching people.</li>}
                </ul>
              </div>
            </>
          )}
        </aside>

        <section className={`${sel ? 'flex' : 'hidden lg:flex'} min-h-0 flex-col px-6 lg:px-0`}>{pane}</section>
        {about}
      </main>
    </DashShell>
  )
}
