import { Fragment, useEffect, useRef, useState, type ChangeEvent, type ReactNode, type RefObject } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { token } from '../api/client'
import DashShell, { AiTag, Avatar, Composer, focusRing, heading, SeverityMark, When } from '../components/DashShell'
import Field from '../components/Field'
import { validate } from './registerRules'
import Security from './Security'
import {
  ago,
  CONVERSATION_MESSAGES,
  CONVERSATIONS,
  CURRENT_HOST,
  dayLabel,
  EVENTS,
  HOSTS,
  ME,
  MESSAGES,
  MOCK_AI_REPLY,
  newer,
  PEOPLE,
  summary,
  threads,
  USERS,
  type S,
} from './dashboardData'

const SUGGESTIONS = ['Who is waiting on my reply?', 'Summarize my week', 'Any suspicious sign-ins?']
const THINK_MS = 900

type Selection = { kind: 'dm' | 'ai'; id: string } | { kind: 'new' } | null
type Line = { id: string; mine: boolean; ai: boolean; content: string; at: string }

const now = () => new Date().toISOString()
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })
const rowClass = (active: boolean) =>
  `flex w-full cursor-pointer items-center gap-3 border-l-2 px-4 py-3 text-left transition-colors ${focusRing} ${
    active ? 'border-gold bg-stone-900' : 'border-transparent hover:bg-stone-900/60'
  }`

function Thread({ lines, writing }: { lines: Line[]; writing: boolean }) {
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [lines.length, writing])

  return (
    <ol ref={list} role="log" aria-label="Messages" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto py-6 [&>:first-child]:mt-auto">
      {lines.map((l, i) => {
        const day = dayLabel(l.at)
        return (
          <Fragment key={l.id}>
            {day !== (i > 0 && dayLabel(lines[i - 1].at)) && (
              <li className={`flex items-center gap-4 py-2 ${heading}`}>
                <span aria-hidden className="h-px flex-1 bg-stone-800" />
                {day}
                <span aria-hidden className="h-px flex-1 bg-stone-800" />
              </li>
            )}
            <li className={`flex max-w-[80%] flex-col gap-1 ${l.mine ? 'items-end self-end text-right' : 'items-start'}`}>
              <p className={`px-4 py-2 text-lg leading-relaxed whitespace-pre-wrap ${l.mine ? 'border-r-2 border-gold/60' : 'border-l-2 border-stone-600'}`}>
                {l.content}
              </p>
              <span className="flex items-center gap-2 px-4">
                {l.ai && <AiTag />}
                <time dateTime={l.at} className="text-sm text-stone-500">
                  {timeOf(l.at)}
                </time>
              </span>
            </li>
          </Fragment>
        )
      })}
      {writing && (
        <li className="self-end border-r-2 border-gold/30 px-4 py-2 text-stone-400 italic">
          The AI is writing<span className="animate-pulse">…</span>
        </li>
      )}
    </ol>
  )
}

function StatuePage({ slot, children }: { slot: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const { pathname } = useLocation()
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [pathname])
  return (
    <main className="relative grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] pb-8 lg:grid-cols-[minmax(0,1fr)_clamp(16rem,26vw,30rem)] lg:gap-12 lg:px-16">
      <div ref={scroller} className="relative min-h-0 overflow-y-auto px-6 py-4 lg:pr-4 lg:pl-0">
        {children}
      </div>
      <div aria-hidden ref={slot} className="hidden lg:block" />
    </main>
  )
}

function Users() {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = USERS.filter((u) => !q || `${u.firstName} ${u.lastName} ${u.username}`.toLowerCase().includes(q))

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-3xl font-bold italic">Users</h1>
        <span className="text-sm text-stone-500">{USERS.length} on Relay</span>
      </div>
      <label className="block">
        <span className="sr-only">Search users</span>
        <input
          type="search"
          value={query}
          placeholder="Search by name or username"
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border-b border-stone-800 bg-transparent py-1.5 caret-gold outline-none placeholder:text-stone-600 focus:border-gold"
        />
      </label>
      <ul className="divide-y divide-stone-800">
        {shown.map((u) => (
          <li key={u.id} className="flex items-center gap-4 py-3">
            <Avatar name={`${u.firstName} ${u.lastName}`} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">
                {u.firstName} {u.lastName}
              </span>
              <span className="block truncate text-sm text-stone-500">
                @{u.username} · joined {ago(u.createdAt)}
              </span>
            </span>
            {u.userStatus !== 'active' && <span className="text-sm text-red-300">{u.userStatus}</span>}
            {u.id === ME.id ? (
              <span className="w-24 text-center text-sm text-stone-500">you</span>
            ) : (
              <Link
                to={`/dashboard?dm=${u.id}`}
                className={`w-24 border border-stone-600 py-1 text-center text-sm transition-colors hover:border-gold hover:text-gold ${focusRing}`}
              >
                Message
              </Link>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="py-3 text-sm text-stone-500">No matching users.</li>}
      </ul>
    </div>
  )
}

function Profile({ me, onSave }: { me: S['User']; onSave: (u: S['User']) => void }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: me.username, firstName: me.firstName, lastName: me.lastName })
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState(false)
  const all = validate({ ...form, email: '', password: '', confirmPassword: '' })
  const errors = { username: all.username, firstName: all.firstName, lastName: all.lastName }
  const ok = !errors.username && !errors.firstName && !errors.lastName
  const bind = (k: keyof typeof form) => ({
    name: k,
    value: form[k],
    error: tried ? errors[k] : undefined,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [k]: e.target.value }))
      setSaved(false)
    },
  })

  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-center gap-5">
        <Avatar name={`${me.firstName} ${me.lastName}`} size="lg" />
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-bold italic">
            {me.firstName} {me.lastName}
          </h1>
          <p className="mt-1 text-stone-400">
            @{me.username} · member since {new Date(me.createdAt).toLocaleDateString('en', { month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="grid items-start gap-x-12 gap-y-10 xl:grid-cols-2">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            setTried(true)
            if (!ok) return
            onSave({ ...me, username: form.username.trim().toLowerCase(), firstName: form.firstName.trim(), lastName: form.lastName.trim(), updatedAt: now() })
            setSaved(true)
          }}
        >
          <h2 className={`mb-4 border-b border-gold/30 pb-2 ${heading} text-stone-400`}>Details</h2>
          <Field label="Username" autoComplete="username" spellCheck={false} autoCapitalize="none" {...bind('username')} />
          <Field label="First name" autoComplete="given-name" {...bind('firstName')} />
          <Field label="Last name" autoComplete="family-name" {...bind('lastName')} />
          <div className="flex items-baseline gap-4">
            <button type="submit" className={`cursor-pointer border border-gold/40 px-4 py-1.5 font-bold italic transition-colors hover:border-gold hover:text-gold ${focusRing}`}>
              Save changes
            </button>
            <p role="status" className="text-sm text-teal-400">
              {saved && 'Saved.'}
            </p>
          </div>
        </form>
        <div className="flex flex-col gap-10">
          <section>
            <h2 className={`border-b border-gold/30 pb-2 ${heading} text-stone-400`}>Account</h2>
            <dl className="divide-y divide-stone-800">
              {[
                ['Email', me.email],
                ['Role', me.role],
                ['Status', me.userStatus],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-stone-500">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <button
            type="button"
            onClick={() => {
              token.clear()
              navigate('/')
            }}
            className={`cursor-pointer self-start text-lg font-bold italic text-red-300 transition-colors hover:text-red-200 ${focusRing}`}
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { view, sub, id } = useParams()
  const [params, setParams] = useSearchParams()
  const [messages, setMessages] = useState(MESSAGES)
  const [convs, setConvs] = useState(CONVERSATIONS)
  const [turns, setTurns] = useState(CONVERSATION_MESSAGES)
  const [hosts, setHosts] = useState(HOSTS)
  const [events, setEvents] = useState(EVENTS)
  const [writing, setWriting] = useState<Record<string, boolean>>({})
  const [queries, setQueries] = useState({ dm: '', ai: '' })
  const [me, setMe] = useState(ME)
  const slot = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const isAi = view === 'ai'
  const dm = params.get('dm')
  const sel: Selection = isAi
    ? sub === 'new'
      ? { kind: 'new' }
      : sub && convs.some((c) => c.id === sub)
        ? { kind: 'ai', id: sub }
        : null
    : dm && PEOPLE[dm] && dm !== ME.id
      ? { kind: 'dm', id: dm }
      : null
  const open = (s: Selection) =>
    s?.kind === 'dm' ? setParams({ dm: s.id }) : navigate(s ? `/dashboard/ai/${s.kind === 'new' ? 'new' : s.id}` : isAi ? '/dashboard/ai' : '/dashboard')

  const section = isAi ? 'ai' : 'dm'
  const query = queries[section]
  const q = query.trim().toLowerCase()
  const shownThreads = threads(messages).filter((t) => !q || t.name.toLowerCase().includes(q) || t.last.content.toLowerCase().includes(q))
  const shownConvs = [...convs]
    .sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt))
    .filter((c) => !q || c.title.toLowerCase().includes(q))
  const busy = (key: string, on: boolean) => setWriting((w) => ({ ...w, [key]: on }))

  function send(userId: string, content: string, issuer: S['MessageIssuer'] = 'human', replyTo: string | null = null) {
    setMessages((m) => [{ id: `local-${Date.now()}`, senderId: ME.id, receiverId: userId, replyTo, issuer, content, createdAt: now(), updatedAt: null }, ...m])
  }

  function replyWithAi(userId: string, messageId: string) {
    busy(`dm:${userId}`, true)
    setTimeout(() => {
      send(userId, MOCK_AI_REPLY, 'agent', messageId)
      busy(`dm:${userId}`, false)
    }, THINK_MS)
  }

  function ask(text: string, existing?: string) {
    const id = existing ?? `local-${Date.now()}`
    const human: S['ConversationMessage'] = { id: `${id}-${Date.now()}`, conversationId: id, issuer: 'human', content: text, createdAt: now(), updatedAt: null }
    if (!existing) setConvs((c) => [{ id, title: text.trim().slice(0, 100), createdAt: now(), updatedAt: null }, ...c])
    setTurns((t) => ({ ...t, [id]: [...(t[id] ?? []), human] }))
    busy(`ai:${id}`, true)
    if (!existing) open({ kind: 'ai', id })
    setTimeout(() => {
      const agent = { ...human, id: `${human.id}-r`, issuer: 'agent' as const, content: MOCK_AI_REPLY, createdAt: now() }
      setTurns((t) => ({ ...t, [id]: [...(t[id] ?? []), agent] }))
      setConvs((c) => c.map((x) => (x.id === id ? { ...x, updatedAt: agent.createdAt } : x)))
      busy(`ai:${id}`, false)
    }, THINK_MS)
  }

  function toggleHost(hostId: string) {
    const host = hosts.find((h) => h.id === hostId)!
    const status = host.status === 'banned' ? 'authorized' : 'banned'
    setHosts((hs) => hs.map((h) => (h.id === hostId ? { ...h, status, updatedAt: now() } : h)))
    setEvents((es) => [
      { id: `local-${Date.now()}`, hostId: CURRENT_HOST, userAgent: navigator.userAgent, severity: 'info', description: `[HOST]: Host ${host.ipAddress} ${status}`, createdAt: now() },
      ...es,
    ])
  }

  const back = (
    <button type="button" onClick={() => open(null)} className={`cursor-pointer whitespace-nowrap text-stone-400 hover:text-gold lg:hidden ${focusRing}`}>
      ← Back
    </button>
  )

  let pane
  let about
  if (sel?.kind === 'dm') {
    const name = PEOPLE[sel.id]
    const thread = messages.filter((m) => m.senderId === sel.id || m.receiverId === sel.id).sort(newer).reverse()
    const last = thread.at(-1)
    const key = `dm:${sel.id}`
    const awaiting = last && last.senderId === sel.id && !writing[key]
    const user = USERS.find((u) => u.id === sel.id)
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
    const conv = convs.find((c) => c.id === sel.id)!
    const key = `ai:${sel.id}`
    pane = (
      <>
        <div className="flex items-baseline gap-4 border-b border-stone-800 pb-4">
          {back}
          <h1 className="truncate text-2xl font-bold italic">{conv.title}</h1>
        </div>
        <Thread
          key={sel.id}
          writing={!!writing[key]}
          lines={(turns[sel.id] ?? []).map((t) => ({ id: t.id, mine: t.issuer === 'human', ai: t.issuer === 'agent', content: t.content, at: t.createdAt }))}
        />
        <Composer key={sel.id} autoFocus disabled={!!writing[key]} label="Ask a follow-up" placeholder="Ask a follow-up…" onSend={(t) => ask(t, sel.id)} />
      </>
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
    pane = (
      <div className="relative flex min-h-0 flex-1 flex-col justify-end">
        <div className="flex">{back}</div>
        <div aria-hidden ref={slot} className="min-h-0 flex-1" />
        <div data-no-motes className="relative mx-auto w-full max-w-xl pt-4">
          <h1 className="text-center text-3xl">
            <span className="font-title">Ask </span>
            <span className="font-bold italic">anything.</span>
          </h1>
          <p className="mt-2 text-center text-stone-400">The AI can read your messages, hosts and activity to answer.</p>
          <ul className="my-6 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => ask(s)}
                  className={`cursor-pointer border border-stone-700 px-3 py-1 text-sm text-stone-300 transition-colors hover:border-gold hover:text-gold ${focusRing}`}
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
          <Composer autoFocus={sel?.kind === 'new'} label="Ask the AI" placeholder="Plan my week, summarize my inbox…" onSend={(t) => ask(t)} large />
        </div>
      </div>
    )
  }

  const { openAlerts } = summary(hosts, events)
  if (view && !['security', 'profile', 'users', 'ai'].includes(view)) return <Navigate to="/dashboard" replace />
  if ((sub && view !== 'security' && !isAi) || (id && view !== 'security')) return <Navigate to={`/dashboard/${view ?? ''}`} replace />
  if (view && !isAi)
    return (
      <DashShell statueSlot={slot} statueKey="page" alerts={openAlerts}>
        <StatuePage slot={slot}>
          {view === 'security' ? <Security sub={sub} id={id} hosts={hosts} events={events} onToggle={toggleHost} /> : view === 'users' ? <Users /> : <Profile me={me} onSave={setMe} />}
        </StatuePage>
      </DashShell>
    )

  return (
    <DashShell statueSlot={slot} statueKey={sel ? 'thread' : `${view ?? 'messages'}-home`} alerts={openAlerts}>
      <main
        className={`relative grid min-h-0 w-full flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] pb-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12 lg:px-16 ${about ? 'xl:grid-cols-[20rem_minmax(0,1fr)_18rem]' : ''}`}
      >
        <aside className={`${sel ? 'hidden lg:flex' : 'flex'} min-h-0 flex-col px-2 lg:px-0`}>
          {isAi ? (
            <button
              type="button"
              onClick={() => open({ kind: 'new' })}
              className={`mx-4 cursor-pointer border border-gold/40 py-2 text-lg font-bold italic transition-colors hover:border-gold hover:text-gold ${focusRing}`}
            >
              New AI chat
            </button>
          ) : (
            <Link
              to="/dashboard/users"
              className={`mx-4 border border-gold/40 py-2 text-center text-lg font-bold italic transition-colors hover:border-gold hover:text-gold ${focusRing}`}
            >
              New message
            </Link>
          )}
          <label className="mx-4 mt-4 block">
            <span className="sr-only">{isAi ? 'Search AI chats' : 'Search messages'}</span>
            <input
              type="search"
              value={query}
              placeholder={isAi ? 'Search AI chats' : 'Search messages'}
              onChange={(e) => setQueries((qs) => ({ ...qs, [section]: e.target.value }))}
              className="w-full border-b border-stone-800 bg-transparent py-1.5 caret-gold outline-none placeholder:text-stone-600 focus:border-gold"
            />
          </label>

          <div className="mt-2 min-h-0 flex-1 overflow-y-auto">
            {isAi ? (
              <>
                <h2 className={`mt-6 mb-2 px-4 ${heading}`}>Conversations</h2>
                <ul>
                  {shownConvs.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => open({ kind: 'ai', id: c.id })} className={rowClass(sel?.kind === 'ai' && sel.id === c.id)}>
                        <span className="min-w-0 flex-1 truncate italic">{c.title}</span>
                        <When iso={c.updatedAt ?? c.createdAt} />
                      </button>
                    </li>
                  ))}
                  {shownConvs.length === 0 && <li className="px-4 py-2 text-sm text-stone-500">No matching chats.</li>}
                </ul>
              </>
            ) : (
              <>
                <h2 className={`mt-6 mb-2 px-4 ${heading}`}>Direct messages</h2>
                <ul>
                  {shownThreads.map((t) => {
                    const awaiting = t.awaiting && !writing[`dm:${t.userId}`]
                    return (
                      <li key={t.userId}>
                        <button
                          type="button"
                          disabled={!PEOPLE[t.userId]}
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
              </>
            )}
          </div>
        </aside>

        <section className={`${sel ? 'flex' : 'hidden lg:flex'} min-h-0 flex-col px-6 lg:px-0`}>{pane}</section>
        {about}
      </main>
    </DashShell>
  )
}
