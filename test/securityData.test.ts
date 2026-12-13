import { describe, expect, it } from 'vitest'
import { currentHost, defaultHost, lastPage, newestHost, paged, sortedHosts, verdict, type Host } from '../src/pages/securityData'

const host = (id: string, lastSeenAt: string, status: Host['status'] = 'authorized'): Host => ({
  id,
  ipAddress: id,
  status,
  lastSeenAt,
  updatedAt: null,
})

describe('newestHost', () => {
  it('picks the host seen most recently, comparing instants rather than strings', () => {
    const found = newestHost([host('a', '2026-07-20T14:00:00Z'), host('b', '2026-07-20T14:00:00.500Z'), host('c', '2026-07-20T13:59:59Z')])
    expect(found?.id).toBe('b')
  })

  it('has no current host without hosts', () => {
    expect(newestHost([])).toBeUndefined()
  })
})

describe('currentHost', () => {
  it('finds the host used for the request by its address', () => {
    const hosts = [host('a', '2026-07-20T14:00:00Z'), host('b', '2026-07-20T12:00:00Z')]
    expect(currentHost(hosts, 'b')?.id).toBe('b')
  })

  it('ignores the case and the zone of an address', () => {
    const hosts = [{ ...host('a', '2026-07-20T14:00:00Z'), ipAddress: '2001:DB8::1' }]
    expect(currentHost(hosts, '2001:db8::1%eth0')?.id).toBe('a')
  })

  it('matches an address written in its short and long forms', () => {
    const hosts = [{ ...host('a', '2026-07-20T14:00:00Z'), ipAddress: '2001:db8:0:0:0:0:0:1' }]
    expect(currentHost(hosts, '2001:db8::1')?.id).toBe('a')
  })

  it('matches an IPv4 address written as an IPv4-mapped IPv6 one', () => {
    const hosts = [host('a', '2026-07-20T14:00:00Z')].map((h) => ({ ...h, ipAddress: '203.0.113.42' }))
    expect(currentHost(hosts, '::ffff:203.0.113.42')?.id).toBe('a')
  })

  it('has no current host without a matching address', () => {
    const hosts = [host('a', '2026-07-20T12:00:00Z'), host('b', '2026-07-20T14:00:00Z')]
    expect(currentHost(hosts, '10.0.0.9')).toBeUndefined()
    expect(currentHost(hosts)).toBeUndefined()
  })
})

describe('defaultHost', () => {
  it('prefers the host used for the request', () => {
    const hosts = [host('a', '2026-07-20T12:00:00Z'), host('b', '2026-07-20T14:00:00Z')]
    expect(defaultHost(hosts, 'a')?.id).toBe('a')
  })

  it('falls back to the newest host without a matching address', () => {
    const hosts = [host('a', '2026-07-20T12:00:00Z'), host('b', '2026-07-20T14:00:00Z')]
    expect(defaultHost(hosts, '10.0.0.9')?.id).toBe('b')
    expect(defaultHost(hosts)?.id).toBe('b')
    expect(defaultHost([])).toBeUndefined()
  })
})

describe('sortedHosts', () => {
  const hosts = [host('a', '2026-07-20T12:00:00Z'), host('b', '2026-07-20T14:00:00Z'), host('c', '2026-07-20T13:00:00Z')]

  it('puts the most recently seen host first by default', () => {
    expect(sortedHosts(hosts).map((h) => h.id)).toEqual(['b', 'c', 'a'])
  })

  it('reverses the order on request without touching the input', () => {
    expect(sortedHosts(hosts, true).map((h) => h.id)).toEqual(['a', 'c', 'b'])
    expect(hosts.map((h) => h.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('verdict', () => {
  it('welcomes an account without hosts', () => {
    expect(verdict([])).toEqual({
      title: 'No devices yet',
      line: 'Every address that signs in to your account will be listed here.',
      stats: { trusted: 0, banned: 0, total: 0 },
    })
  })

  it('is quiet while every host is authorized', () => {
    const s = verdict([host('a', '2026-07-20T12:00:00Z'), host('b', '2026-07-20T14:00:00Z')])
    expect(s).toMatchObject({ title: 'All quiet', line: '2 trusted devices, none banned.', stats: { trusted: 2, banned: 0, total: 2 } })
  })

  it('counts banned hosts as handled', () => {
    const s = verdict([host('a', '2026-07-20T12:00:00Z'), host('b', '2026-07-20T14:00:00Z', 'banned')])
    expect(s).toMatchObject({ title: 'Handled', line: '1 host banned and blocked from signing in.', stats: { trusted: 1, banned: 1, total: 2 } })
  })
})

describe('lastPage', () => {
  it('rounds the total up into pages', () => {
    expect(lastPage({ page: 1, size: 20, total: 41 })).toBe(3)
    expect(lastPage({ page: 1, size: 10, total: 21 })).toBe(3)
  })

  it('keeps an empty or missing page at one', () => {
    expect(lastPage({ page: 1, size: 20, total: 0 })).toBe(1)
    expect(lastPage()).toBe(1)
  })
})

describe('paged', () => {
  it('slices the requested page', () => {
    expect(paged([1, 2, 3, 4, 5], 2, 2)).toEqual({ page: 2, pages: 3, items: [3, 4] })
  })

  it('clamps a page outside the list', () => {
    expect(paged([1, 2, 3], 9, 2)).toEqual({ page: 2, pages: 2, items: [3] })
    expect(paged([1, 2, 3], -4, 2)).toEqual({ page: 1, pages: 2, items: [1, 2] })
  })

  it('keeps an empty list on one page', () => {
    expect(paged([], 3, 20)).toEqual({ page: 1, pages: 1, items: [] })
  })
})
