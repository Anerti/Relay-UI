import type { S } from '../api/types'
import { newer } from './format'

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

export const MOCK_AI_REPLY = 'This is a placeholder reply: direct messages are not connected to the backend yet.'

export function threads(messages: S['Message'][], me = ME.id, names = PEOPLE) {
  const last = new Map<string, S['Message']>()
  for (const m of [...messages].sort(newer)) {
    const other = (m.senderId === me ? m.receiverId : m.senderId) ?? ''
    if (!last.has(other)) last.set(other, m)
  }
  return [...last].map(([userId, m]) => ({ userId, name: names[userId] ?? 'Deleted user', last: m, awaiting: m.senderId !== me }))
}
