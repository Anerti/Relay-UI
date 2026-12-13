import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
let getEventLog: typeof import('../src/api/hosts').getEventLog
let hostLogKey: typeof import('../src/api/hosts').hostLogKey
let hostLogsKey: typeof import('../src/api/hosts').hostLogsKey
let hostsPageQuery: typeof import('../src/api/hosts').hostsPageQuery
let hostsQuery: typeof import('../src/api/hosts').hostsQuery
let listEventLogs: typeof import('../src/api/hosts').listEventLogs
let listHosts: typeof import('../src/api/hosts').listHosts
let logKey: typeof import('../src/api/hosts').logKey
let logsKey: typeof import('../src/api/hosts').logsKey
let updateHostStatus: typeof import('../src/api/hosts').updateHostStatus
const stored = new Map<string, string>()

beforeAll(async () => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  ;({ getEventLog, hostLogKey, hostLogsKey, hostsPageQuery, hostsQuery, listEventLogs, listHosts, logKey, logsKey, updateHostStatus } = await import('../src/api/hosts'))
})

beforeEach(() => {
  fetchMock.mockReset()
  stored.clear()
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const host = {
  id: 'h1',
  ipAddress: '203.0.113.42',
  status: 'authorized',
  lastSeenAt: '2026-07-20T14:00:00Z',
  updatedAt: null,
}

const meta = { page: 1, size: 20, total: 1 }

describe('listHosts', () => {
  it('lists the hosts of the account with the order, page and size', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [host], meta }))
    await expect(listHosts('u1', { order: 'asc', page: 2, size: 20 })).resolves.toEqual({ data: [host], meta })
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('GET')
    expect(req.url).toBe('http://api.test/users/u1/hosts?order=asc&page=2&size=20')
  })

  it('turns a null page into an empty list', async () => {
    fetchMock.mockResolvedValue(json(200, { data: null, meta }))
    await expect(listHosts('u1')).resolves.toEqual({ data: [], meta })
  })

  it('defaults the meta when the body omits it', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [host] }))
    await expect(listHosts('u1')).resolves.toEqual({ data: [host], meta: { page: 1, size: 1, total: 1 } })
  })

  it('shows the server message for another account', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'Cannot access this resource.' }))
    await expect(listHosts('u1')).rejects.toThrow('Cannot access this resource.')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(listHosts('u1')).rejects.toThrow('Could not load your hosts. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(listHosts('u1')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('query keys', () => {
  it('shares the log prefixes for invalidation and spells out the paging', () => {
    expect(logsKey('u1')).toEqual(['logs', 'u1'])
    expect(hostLogsKey('u1', 'h1', { page: 2 })).toEqual(['logs', 'u1', 'h1', 'desc', 2, null])
    expect(hostLogsKey('u1', 'h1', { order: 'asc', page: 1, size: 5 })).toEqual(['logs', 'u1', 'h1', 'asc', 1, 5])
    expect(logKey('u1')).toEqual(['log', 'u1'])
    expect(hostLogKey('u1', 'h1', 'l1')).toEqual(['log', 'u1', 'h1', 'l1'])
  })
})

describe('hostsPageQuery', () => {
  it('uses backend pagination defaults on the first page', async () => {
    const query = hostsPageQuery('u1')
    expect(query.queryKey).toEqual(['hosts', 'u1', 'page', 'desc', null, null])
    expect(query.enabled).toBe(true)
    fetchMock.mockResolvedValue(json(200, { data: [host], meta }))
    await query.queryFn()
    const [req] = fetchMock.mock.calls[0]
    expect(req.url).toBe('http://api.test/users/u1/hosts')
  })

  it('stays disabled without an account', () => {
    expect(hostsPageQuery(null).enabled).toBe(false)
  })
})

describe('hostsQuery', () => {
  it('loads the first hundred hosts of the signed-in account', async () => {
    const query = hostsQuery('u1')
    expect(query.queryKey).toEqual(['hosts', 'u1'])
    expect(query.enabled).toBe(true)
    fetchMock.mockResolvedValue(json(200, { data: [host], meta }))
    await query.queryFn()
    const [req] = fetchMock.mock.calls[0]
    expect(req.url).toBe('http://api.test/users/u1/hosts?size=100')
  })

  it('stays disabled without an account', () => {
    expect(hostsQuery(null).enabled).toBe(false)
  })
})

describe('updateHostStatus', () => {
  it('patches the host and returns the stored record', async () => {
    fetchMock.mockResolvedValue(json(200, { ...host, status: 'banned', updatedAt: '2026-07-20T15:00:00Z' }))
    await expect(updateHostStatus('u1', 'h1', 'banned')).resolves.toMatchObject({ status: 'banned' })
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('PATCH')
    expect(req.url).toBe('http://api.test/users/u1/hosts/h1')
    expect(await req.json()).toEqual({ status: 'banned' })
  })

  it('shows the server message for the current host or a missing one', async () => {
    fetchMock.mockResolvedValueOnce(json(422, { message: 'You cannot ban the host you are using' }))
    await expect(updateHostStatus('u1', 'h1', 'banned')).rejects.toThrow('You cannot ban the host you are using')
    fetchMock.mockResolvedValueOnce(json(404, { message: 'Host not found' }))
    await expect(updateHostStatus('u1', 'h9', 'banned')).rejects.toThrow('Host not found')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(updateHostStatus('u1', 'h1', 'banned')).rejects.toThrow('Could not update this host. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(updateHostStatus('u1', 'h1', 'banned')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('listEventLogs', () => {
  const log = {
    id: 'l1',
    hostId: 'h1',
    userAgent: 'curl/8.9.1',
    severity: 'info',
    description: '[LOGIN]: Account signed in',
    createdAt: '2026-07-20T14:00:00Z',
  }

  it('lists the logs of a host with the order, page and size', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [log], meta }))
    await expect(listEventLogs('u1', 'h1', { order: 'desc', page: 3, size: 20 })).resolves.toEqual({ data: [log], meta })
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('GET')
    expect(req.url).toBe('http://api.test/users/u1/hosts/h1/logs?order=desc&page=3&size=20')
  })

  it('leaves page and size unset to use backend defaults', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [log], meta }))
    await listEventLogs('u1', 'h1', { order: 'desc' })
    const [req] = fetchMock.mock.calls[0]
    const url = new URL(req.url)
    expect(url.searchParams.has('page')).toBe(false)
    expect(url.searchParams.has('size')).toBe(false)
  })

  it('turns a null page into an empty list', async () => {
    fetchMock.mockResolvedValue(json(200, { data: null, meta }))
    await expect(listEventLogs('u1', 'h1')).resolves.toEqual({ data: [], meta })
  })

  it('shows the server message for a host on another account', async () => {
    fetchMock.mockResolvedValue(json(404, { message: 'Host not found' }))
    await expect(listEventLogs('u1', 'h8')).rejects.toThrow('Host not found')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(listEventLogs('u1', 'h1')).rejects.toThrow('Could not load the event logs. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(listEventLogs('u1', 'h1')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('getEventLog', () => {
  const details = {
    id: 'l1',
    host: { ...host, continent: 'Europe', countryCode: 'PT', country: 'Portugal', city: 'Lisbon', timezone: 'Europe/Lisbon', latitude: 38.7167, longitude: -9.1333, accuracyRadius: 20, autonomousSystemNumber: 3243, autonomousSystemOrganization: 'MEO' },
    userAgent: 'curl/8.9.1',
    severity: 'medium',
    description: '[PASSWORD]: Operation failed due to invalid credentials',
    createdAt: '2026-07-20T14:00:00Z',
  }

  it('reads one log with its host', async () => {
    fetchMock.mockResolvedValue(json(200, details))
    await expect(getEventLog('u1', 'h1', 'l1')).resolves.toEqual(details)
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('GET')
    expect(req.url).toBe('http://api.test/users/u1/hosts/h1/logs/l1')
  })

  it('shows the server message for a missing log', async () => {
    fetchMock.mockResolvedValue(json(404, { message: 'Event log not found' }))
    await expect(getEventLog('u1', 'h1', 'l9')).rejects.toThrow('Event log not found')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(getEventLog('u1', 'h1', 'l1')).rejects.toThrow('Could not load this event. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(getEventLog('u1', 'h1', 'l1')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})
