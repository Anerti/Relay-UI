import type { S } from '../api/types'
import { plural } from './format'

export type Host = S['Host']

const time = (iso: string) => Date.parse(iso)

export function newestHost(hosts: Host[]) {
  return hosts.reduce<Host | undefined>((best, host) => (!best || time(host.lastSeenAt) > time(best.lastSeenAt) ? host : best), undefined)
}

const ipKey = (value: string) => {
  let address = value.trim().toLowerCase().split('%')[0]
  if (!address.includes(':')) return address
  const v4 = address.match(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (v4) {
    const [a, b, c, d] = v4.slice(1).map(Number)
    address = address.replace(v4[0], `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`)
  }
  const [head = '', tail = ''] = address.split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups = [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right].map((g) => g.replace(/^0+(?=.)/, '') || '0')
  if (groups.slice(0, 5).every((g) => g === '0') && groups[5] === 'ffff') {
    const [high, low] = [parseInt(groups[6], 16), parseInt(groups[7], 16)]
    return [high >> 8, high & 255, low >> 8, low & 255].join('.')
  }
  return groups.join(':')
}

export function currentHost(hosts: Host[], ipAddress?: string | null) {
  if (!ipAddress) return undefined
  const wanted = ipKey(ipAddress)
  return hosts.find((h) => ipKey(h.ipAddress) === wanted)
}

export function defaultHost(hosts: Host[], ipAddress?: string | null) {
  return currentHost(hosts, ipAddress) ?? newestHost(hosts)
}

export function sortedHosts(hosts: Host[], asc = false) {
  return [...hosts].sort((a, b) => (asc ? 1 : -1) * (time(a.lastSeenAt) - time(b.lastSeenAt)))
}

export function verdict(hosts: Host[]) {
  const banned = hosts.filter((h) => h.status === 'banned').length
  const trusted = hosts.length - banned
  const stats = { trusted, banned, total: hosts.length }
  if (!hosts.length)
    return { title: 'No devices yet', line: 'Every address that signs in to your account will be listed here.', stats }
  if (banned) return { title: 'Handled', line: `${plural(banned, 'host')} banned and blocked from signing in.`, stats }
  return { title: 'All quiet', line: `${plural(trusted, 'trusted device')}, none banned.`, stats }
}

export function lastPage(meta?: S['Meta']) {
  const total = meta?.total ?? 0
  const size = Math.max(1, meta?.size ?? 20)
  return Math.max(1, Math.ceil(total / size))
}

export function paged<T>(items: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), pages)
  return { page: current, pages, items: items.slice((current - 1) * size, current * size) }
}
