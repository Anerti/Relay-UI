export const newer = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt)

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
  const m = description?.match(/^\[([^\]]+)\]:\s*(.*)$/)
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

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export const fullName = (user: { firstName: string; lastName: string }) => `${user.firstName} ${user.lastName}`
