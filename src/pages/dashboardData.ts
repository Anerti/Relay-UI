import type { components } from '../api/schema'

export type S = components['schemas']

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString()
const HOUR = 60
const DAY = 60 * 24

export const ME: S['User'] = {
  id: 'u-me',
  username: 'elena',
  firstName: 'Elena',
  lastName: 'Varga',
  email: 'elena@example.com',
  role: 'guest',
  userStatus: 'active',
  createdAt: minsAgo(DAY * 40),
}

const user = (id: string, username: string, firstName: string, lastName: string, days: number, role: S['UserRole'] = 'guest', userStatus: S['UserStatus'] = 'active') =>
  ({ id, username, firstName, lastName, email: `${username}@example.com`, role, userStatus, createdAt: minsAgo(DAY * days) }) satisfies S['User']

export const USERS: S['User'][] = [
  ME,
  user('u-niko', 'nikos', 'Nikos', 'Pappas', 120, 'superuser'),
  user('u-ines', 'ines', 'Ines', 'Duarte', 85),
  user('u-theo', 'theo', 'Theo', 'Marchetti', 60),
  user('u-sofia', 'sofia_k', 'Sofia', 'Karras', 12),
  user('u-marek', 'marek', 'Marek', 'Novak', 3, 'guest', 'locked'),
]

export const PEOPLE: Record<string, string> = Object.fromEntries(
  USERS.map((u) => [u.id, u.id === ME.id ? 'You' : `${u.firstName} ${u.lastName}`]),
)

const msg = (id: string, from: string, to: string, content: string, mins: number, issuer: S['MessageIssuer'] = 'human') =>
  ({ id, senderId: from, receiverId: to, replyTo: null, issuer, content, createdAt: minsAgo(mins), updatedAt: null }) satisfies S['Message']

export const MESSAGES: S['Message'][] = [
  msg('m3', 'u-me', 'u-niko', "Thanks Nikos, I'll go through section 3 tonight and send comments by Thursday.", 9, 'agent'),
  msg('m1', 'u-niko', 'u-me', 'The draft of the quarterly notes is up. Can you check section 3 before Friday?', 14),
  msg('m2', 'u-ines', 'u-me', 'Landed. Coffee tomorrow at 9?', 70),
  msg('i1', 'u-me', 'u-ines', 'Safe flight! Text me when you land.', HOUR * 6),
  msg('n2', 'u-me', 'u-niko', "Yes, I'll be there. Send me the draft when it's ready.", HOUR * 25),
  msg('n1', 'u-niko', 'u-me', 'Are you joining the review on Thursday?', HOUR * 26),
  msg('t1', 'u-theo', 'u-me', 'Sent you the photos from Delphi. The light at the theatre was unreal.', DAY * 2),
]

export const CONVERSATIONS: S['Conversation'][] = [
  { id: 'c1', title: 'Planning a weekend in Delphi', createdAt: minsAgo(HOUR * 5), updatedAt: minsAgo(25) },
  { id: 'c2', title: 'Summarize my sign-in activity', createdAt: minsAgo(HOUR * 26), updatedAt: null },
  { id: 'c3', title: 'Rewrite the onboarding email', createdAt: minsAgo(DAY * 4), updatedAt: minsAgo(DAY * 3) },
]

const turn = (id: string, conversationId: string, issuer: S['MessageIssuer'], content: string, mins: number) =>
  ({ id, conversationId, issuer, content, createdAt: minsAgo(mins), updatedAt: null }) satisfies S['ConversationMessage']

export const CONVERSATION_MESSAGES: Record<string, S['ConversationMessage'][]> = {
  c1: [
    turn('c1a', 'c1', 'human', 'I have a free weekend in late March. Plan two days in Delphi from Athens, by bus.', HOUR * 5),
    turn('c1b', 'c1', 'agent', 'Day 1: take the morning bus from Liossion station (about three hours), visit the museum first, then the sanctuary before the crowds. Day 2: walk down to the Athena Pronaia tholos at sunrise and catch the afternoon bus back.', HOUR * 5),
    turn('c1c', 'c1', 'human', 'Where should we eat?', 26),
    turn('c1d', 'c1', 'agent', 'Stay in Delphi town: the terraces on the main street look over the olive valley to the gulf. Book ahead for Saturday dinner.', 25),
  ],
  c2: [
    turn('c2a', 'c2', 'human', 'Summarize my sign-in activity this week.', HOUR * 26),
    turn('c2b', 'c2', 'agent', 'You signed in from two hosts, both authorized. A third host, 185.220.101.4, failed to sign in and was banned six days ago. Nothing else needs your attention.', HOUR * 26),
  ],
  c3: [
    turn('c3a', 'c3', 'human', 'Rewrite our onboarding email to sound warmer.', DAY * 4),
    turn('c3b', 'c3', 'agent', 'Welcome aboard! We are glad you are here. Your account is ready: confirm your email and you can start messaging right away.', DAY * 3),
  ],
}

const geo = (continent: string | null, countryCode: string | null, country: string | null, city: string | null, timezone: string | null, latitude: number | null, longitude: number | null, accuracyRadius: number | null, autonomousSystemNumber: number | null, autonomousSystemOrganization: string | null) =>
  ({ continent, countryCode, country, city, timezone, latitude, longitude, accuracyRadius, autonomousSystemNumber, autonomousSystemOrganization })

export const HOSTS: S['HostDetails'][] = [
  { id: 'h1', ipAddress: '102.16.44.7', status: 'authorized', lastSeenAt: minsAgo(2), updatedAt: null, ...geo('Europe', 'PT', 'Portugal', 'Lisbon', 'Europe/Lisbon', 38.7167, -9.1333, 20, 3243, 'MEO - SERVICOS DE COMUNICACOES E MULTIMEDIA S.A.') },
  { id: 'h2', ipAddress: '41.188.3.120', status: 'authorized', lastSeenAt: minsAgo(DAY * 3), updatedAt: null, ...geo('Europe', 'GR', 'Greece', 'Athens', 'Europe/Athens', 37.9838, 23.7275, 50, 1241, 'Forthnet') },
  { id: 'h3', ipAddress: '185.220.101.4', status: 'banned', lastSeenAt: minsAgo(DAY * 6), updatedAt: minsAgo(DAY * 6), ...geo('Europe', 'DE', 'Germany', null, null, 51.2993, 9.491, 1000, 208294, null) },
]
export const CURRENT_HOST = HOSTS[0].id

const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0'
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
const event = (id: string, hostId: string, severity: S['EventLogSeverity'], description: string, mins: number, userAgent = UA) =>
  ({ id, hostId, userAgent, severity, description, createdAt: minsAgo(mins) }) satisfies S['EventLog']

export const EVENTS: S['EventLog'][] = [
  event('e1', 'h1', 'info', '[CONVERSATION]: Conversations read', HOUR * 5),
  event('e2', 'h1', 'info', '[MESSAGE]: Message sent to u-niko', HOUR * 5 + 3),
  event('e3', 'h1', 'info', '[HOST]: Event logs read for 185.220.101.4', HOUR * 7),
  event('e4', 'h2', 'info', '[PROFILE]: Profile data changed', DAY * 3, PHONE),
  event('e5', 'h2', 'info', '[MESSAGE]: Conversation read with u-ines', DAY * 3 + 10, PHONE),
  event('e6', 'h2', 'info', '[HOST]: Host 185.220.101.4 banned', DAY * 6 - 30, PHONE),
  event('e7', 'h3', 'medium', '[PASSWORD]: Operation failed due to invalid credentials', DAY * 6 + 4, 'curl/8.9.1'),
  event('e8', 'h3', 'medium', '[PASSWORD]: Operation failed due to invalid credentials', DAY * 6 + 9, 'curl/8.9.1'),
  event('e9', 'h3', 'medium', '[MESSAGE]: Send failed due to locked account', DAY * 6 + 15, 'python-requests/2.32.3'),
]

export const MOCK_AI_REPLY = 'This is a placeholder reply: the dashboard is not connected to the backend yet.'
export const SEVERITIES: S['EventLogSeverity'][] = ['info', 'low', 'medium', 'high', 'critical']
export const isAlert = (e: S['EventLog']) => SEVERITIES.indexOf(e.severity) >= SEVERITIES.indexOf('medium')
export const newer = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt)

export function threads(messages: S['Message'][], me = ME.id) {
  const last = new Map<string, S['Message']>()
  for (const m of [...messages].sort(newer)) {
    const other = (m.senderId === me ? m.receiverId : m.senderId) ?? ''
    if (!last.has(other)) last.set(other, m)
  }
  return [...last].map(([userId, m]) => ({ userId, name: PEOPLE[userId] ?? 'Deleted user', last: m, awaiting: m.senderId !== me }))
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function ago(iso: string, now = Date.now()) {
  const s = (new Date(iso).getTime() - now) / 1000
  for (const [unit, size] of UNITS) if (Math.abs(s) >= size) return rtf.format(Math.trunc(s / size), unit)
  return 'just now'
}

export function splitEvent(description: string | null) {
  const m = description?.match(/^\[(\w+)\]:\s*(.*)$/)
  return m ? { area: m[1].toLowerCase(), text: m[2] } : { area: '', text: description ?? 'No description' }
}

export function dayLabel(iso: string, now = Date.now()) {
  const day = (t: number) => new Date(t).setHours(0, 0, 0, 0)
  const back = Math.round((day(now) - day(Date.parse(iso))) / 86_400_000)
  if (back === 0) return 'Today'
  if (back === 1) return 'Yesterday'
  return new Date(iso).toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' })
}

const APPS: [RegExp, string][] = [
  [/Edg(?:A|iOS)?\/(\d+)/, 'Edge'],
  [/OPR\/(\d+)/, 'Opera'],
  [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'],
  [/(?:Chrome|CriOS)\/(\d+)/, 'Chrome'],
  [/Version\/(\d+).*Safari/, 'Safari'],
]
const SYSTEMS: [RegExp, string][] = [
  [/Windows/, 'Windows'],
  [/iPhone|iPad/, 'iOS'],
  [/Android/, 'Android'],
  [/CrOS/, 'ChromeOS'],
  [/Mac OS X/, 'macOS'],
  [/Linux/, 'Linux'],
]

export function agentOf(ua: string) {
  const app = APPS.find(([re]) => re.test(ua))
  const os = SYSTEMS.find(([re]) => re.test(ua))
  const name = app ? `${app[1]} ${ua.match(app[0])![1]}` : ua.split(' ')[0].replace('/', ' ') || 'Unknown client'
  return os ? `${name} on ${os[1]}` : name
}

export function stamp(iso: string, timeZone?: string | null) {
  try {
    return new Date(iso).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'medium', timeZone: timeZone ?? undefined })
  } catch {
    return null
  }
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return '?'
  const first = (w: string) => [...w][0].toLocaleUpperCase()
  return words.length > 1 ? first(words[0]) + first(words.at(-1)!) : first(words[0])
}

export const WEEK = 7 * 86_400_000
const rank = (s: S['EventLogSeverity']) => SEVERITIES.indexOf(s)
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export type Incident = { key: string; hostId: string; area: string; text: string; severity: S['EventLogSeverity']; count: number; first: string; last: string }

export function incidents(events: S['EventLog'][], now = Date.now()) {
  const groups = new Map<string, Incident>()
  for (const e of [...events].sort(newer)) {
    if (!isAlert(e) || now - Date.parse(e.createdAt) > WEEK) continue
    const key = `${e.hostId}|${e.description}`
    const g = groups.get(key)
    if (!g) groups.set(key, { key, hostId: e.hostId, ...splitEvent(e.description), severity: e.severity, count: 1, first: e.createdAt, last: e.createdAt })
    else {
      g.count++
      g.first = e.createdAt
      if (rank(e.severity) > rank(g.severity)) g.severity = e.severity
    }
  }
  return [...groups.values()]
}

export function summary(hosts: S['Host'][], events: S['EventLog'][], now = Date.now()) {
  const banned = new Set(hosts.filter((h) => h.status === 'banned').map((h) => h.id))
  const recent = events.filter((e) => now - Date.parse(e.createdAt) <= WEEK)
  const alerts = recent.filter(isAlert).length
  const open = incidents(events, now).filter((i) => !banned.has(i.hostId))
  const openAlerts = open.reduce((n, i) => n + i.count, 0)
  const trusted = hosts.length - banned.size
  const stats = { trusted, banned: banned.size, events: recent.length, alerts }
  if (openAlerts) {
    const from = new Set(open.map((i) => i.hostId)).size
    return { tone: 'alert' as const, title: 'Something needs a look', line: `${plural(openAlerts, 'alert')} from ${plural(from, 'host')} that can still sign in.`, openAlerts, stats }
  }
  if (alerts) return { tone: 'calm' as const, title: 'Handled', line: `${plural(alerts, 'alert')} this week, all from banned hosts. Nothing to do.`, openAlerts, stats }
  return { tone: 'calm' as const, title: 'All quiet', line: `${plural(trusted, 'trusted device')}, nothing unusual this week.`, openAlerts, stats }
}
