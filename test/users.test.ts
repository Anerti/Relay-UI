import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
let deleteAccount: typeof import('../src/api/users').deleteAccount
let getUser: typeof import('../src/api/users').getUser
let listUsers: typeof import('../src/api/users').listUsers
let updateUser: typeof import('../src/api/users').updateUser
const stored = new Map<string, string>()

beforeAll(async () => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  ;({ deleteAccount, getUser, listUsers, updateUser } = await import('../src/api/users'))
})
beforeEach(() => {
  fetchMock.mockReset()
  stored.clear()
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const user = {
  id: 'u1',
  username: 'jdoe',
  firstName: 'Jane',
  lastName: 'Doe',
  email: 'jdoe@example.com',
  role: 'guest',
  userStatus: 'active',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: null,
}

describe('listUsers', () => {
  it('leaves pagination unset to use the backend defaults', async () => {
    fetchMock.mockResolvedValue(json(200, { data: [user], meta: { page: 1, size: 10, total: 1 } }))
    await listUsers({ role: 'guest', order: 'desc' })
    const [req] = fetchMock.mock.calls[0]
    const url = new URL(req.url)
    expect(url.searchParams.has('page')).toBe(false)
    expect(url.searchParams.has('size')).toBe(false)
  })

  it('lists users using the supplied role, search and pagination filters', async () => {
    const result = { data: [user], meta: { page: 2, size: 10, total: 11 } }
    fetchMock.mockResolvedValue(json(200, result))
    await expect(listUsers({ page: 2, size: 10, role: 'guest', search: 'Jane Doe', order: 'desc' })).resolves.toEqual(result)
    const [req] = fetchMock.mock.calls[0]
    const url = new URL(req.url)
    expect(req.method).toBe('GET')
    expect(url.origin + url.pathname).toBe('http://api.test/users')
    expect(url.searchParams.get('page')).toBe('2')
    expect(url.searchParams.get('size')).toBe('10')
    expect(url.searchParams.get('role')).toBe('guest')
    expect(url.searchParams.get('search')).toBe('Jane Doe')
    expect(url.searchParams.get('order')).toBe('desc')
  })

  it('shows the server message when the caller cannot list users', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'Only superusers may list users.' }))
    await expect(listUsers()).rejects.toThrow('Only superusers may list users.')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(listUsers()).rejects.toThrow('Could not load users. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(listUsers()).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('getUser', () => {
  it('gets the user by id', async () => {
    fetchMock.mockResolvedValue(json(200, user))
    await expect(getUser('u1')).resolves.toEqual(user)
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('GET')
    expect(req.url).toBe('http://api.test/users/u1')
  })

  it('shows the server message for an unknown account', async () => {
    fetchMock.mockResolvedValue(json(404, { message: 'User not found' }))
    await expect(getUser('u1')).rejects.toThrow('User not found')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(getUser('u1')).rejects.toThrow('Could not load your profile. Try again.')
  })

  it('uses the caller fallback for an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(getUser('u1', 'Could not load this citizen. Try again.')).rejects.toThrow('Could not load this citizen. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(getUser('u1')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('updateUser', () => {
  it('patches the user, trims the names, and returns the updated account', async () => {
    fetchMock.mockResolvedValue(json(200, { ...user, firstName: 'Janet' }))
    await expect(updateUser('u1', { username: ' jdoe ', firstName: ' Janet ', lastName: ' Doe ' })).resolves.toEqual({
      ...user,
      firstName: 'Janet',
    })
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('PATCH')
    expect(req.url).toBe('http://api.test/users/u1')
    expect(await req.json()).toEqual({ username: 'jdoe', firstName: 'Janet', lastName: 'Doe' })
  })

  it('sends only the fields it was given', async () => {
    fetchMock.mockResolvedValue(json(200, user))
    await updateUser('u1', { firstName: ' Janet ' })
    const [req] = fetchMock.mock.calls[0]
    expect(await req.json()).toEqual({ firstName: 'Janet' })
  })

  it('shows the server message for a validation failure or a taken username', async () => {
    fetchMock.mockResolvedValueOnce(json(422, { message: 'Username a is invalid' }))
    await expect(updateUser('u1', { username: 'a' })).rejects.toThrow('Username a is invalid')
    fetchMock.mockResolvedValueOnce(json(409, { message: 'Cannot use this username' }))
    await expect(updateUser('u1', { username: 'jdoe' })).rejects.toThrow('Cannot use this username')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(updateUser('u1', { firstName: 'Janet' })).rejects.toThrow('Could not update your profile. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(updateUser('u1', { firstName: 'Janet' })).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('deleteAccount', () => {
  it('deletes the user by id', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(deleteAccount('u1')).resolves.toBeUndefined()
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('DELETE')
    expect(req.url).toBe('http://api.test/users/u1')
  })

  it('shows the server message for another account or a missing one', async () => {
    fetchMock.mockResolvedValueOnce(json(403, { message: 'Cannot access this resource.' }))
    await expect(deleteAccount('u1')).rejects.toThrow('Cannot access this resource.')
    fetchMock.mockResolvedValueOnce(json(404, { message: 'User not found' }))
    await expect(deleteAccount('u1')).rejects.toThrow('User not found')
  })

  it('shows the server message when the notification email fails', async () => {
    fetchMock.mockResolvedValue(json(500, { message: 'Failed to send account-deletion notification email' }))
    await expect(deleteAccount('u1')).rejects.toThrow('Failed to send account-deletion notification email')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(deleteAccount('u1')).rejects.toThrow('Could not delete your account. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(deleteAccount('u1')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('usersQuery', () => {
  it('derives the next page from the last page meta', async () => {
    const { usersQuery } = await import('../src/api/users')
    const query = usersQuery('me', { role: 'guest', size: 10 })
    const page = (page: number, total: number) => ({ data: [], meta: { page, size: 10, total } })
    expect(query.getNextPageParam(page(1, 25))).toBe(2)
    expect(query.getNextPageParam(page(3, 25))).toBeUndefined()
    expect(query.getNextPageParam(page(1, 0))).toBeUndefined()
  })

  it('requests the filtered page from the API', async () => {
    const { usersQuery } = await import('../src/api/users')
    const query = usersQuery('me', { role: 'superuser', search: 'ada', size: 5 })
    fetchMock.mockResolvedValue(json(200, { data: [user], meta: { page: 3, size: 5, total: 20 } }))
    await query.queryFn({ pageParam: 3 })
    const url = new URL(fetchMock.mock.calls[0][0].url)
    expect(url.searchParams.get('role')).toBe('superuser')
    expect(url.searchParams.get('search')).toBe('ada')
    expect(url.searchParams.get('order')).toBe('desc')
    expect(url.searchParams.get('page')).toBe('3')
    expect(url.searchParams.get('size')).toBe('5')
  })

  it('defaults to ten per page and omits an empty search', async () => {
    const { USERS_PAGE_SIZE, usersQuery } = await import('../src/api/users')
    const query = usersQuery('me', { role: 'guest', search: '' })
    fetchMock.mockResolvedValue(json(200, { data: [], meta: { page: 1, size: 10, total: 0 } }))
    await query.queryFn({ pageParam: 1 })
    const url = new URL(fetchMock.mock.calls[0][0].url)
    expect(url.searchParams.has('search')).toBe(false)
    expect(url.searchParams.get('size')).toBe(String(USERS_PAGE_SIZE))
  })

  it('includes the page size in the cache key', async () => {
    const { usersKey } = await import('../src/api/users')
    expect(usersKey('me', { role: 'guest', size: 5 })).not.toEqual(usersKey('me', { role: 'guest', size: 10 }))
  })
})

describe('usersTotalQuery', () => {
  it('selects the total from a single-row listing', async () => {
    const { usersTotalQuery } = await import('../src/api/users')
    const query = usersTotalQuery('me', 'superuser')
    fetchMock.mockResolvedValue(json(200, { data: [], meta: { page: 1, size: 1, total: 7 } }))
    const page = await query.queryFn()
    expect(query.select(page)).toBe(7)
    const url = new URL(fetchMock.mock.calls[0][0].url)
    expect(url.searchParams.get('role')).toBe('superuser')
    expect(url.searchParams.get('size')).toBe('1')
    expect(url.searchParams.get('order')).toBe('desc')
  })
})

describe('cachedUser', () => {
  it('finds a user in a cached detail or list page, else nothing', async () => {
    const { QueryClient } = await import('@tanstack/react-query')
    const { cachedUser, usersKey, userKey } = await import('../src/api/users')
    const client = new QueryClient()
    const other = { ...user, id: 'u2' }
    client.setQueryData(usersKey('me', { role: 'guest' }), { pages: [{ data: [user], meta: { page: 1, size: 10, total: 11 } }], pageParams: [1] })
    client.setQueryData(userKey('me', 'u2'), other)
    client.setQueryData(userKey('someone-else', 'u4'), { ...user, id: 'u4' })
    client.setQueryData(usersKey('someone-else', { role: 'guest' }), { pages: [{ data: [{ ...user, id: 'u3' }], meta: { page: 1, size: 10, total: 1 } }], pageParams: [1] })
    expect(cachedUser(client, 'me', 'u1')).toEqual(user)
    expect(cachedUser(client, 'me', 'u2')).toEqual(other)
    expect(cachedUser(client, 'me', 'u3')).toBeUndefined()
    expect(cachedUser(client, 'me', 'u4')).toBeUndefined()
  })
})

describe('cachedNeighbours', () => {
  it('returns the users before and after one on the newest cached list that holds it', async () => {
    const { QueryClient } = await import('@tanstack/react-query')
    const { cachedNeighbours, usersKey } = await import('../src/api/users')
    const client = new QueryClient()
    const [a, b, c] = ['u1', 'u2', 'u3'].map((id) => ({ ...user, id }))
    client.setQueryData(usersKey('me', { role: 'guest' }), { pages: [{ data: [a, b, c], meta: { page: 1, size: 10, total: 3 } }], pageParams: [1] })
    expect(cachedNeighbours(client, 'me', 'u2')).toEqual({ prev: a, next: c })
    expect(cachedNeighbours(client, 'me', 'u1')).toEqual({ prev: undefined, next: b })
    expect(cachedNeighbours(client, 'me', 'u9')).toEqual({})
    expect(cachedNeighbours(client, 'other', 'u2')).toEqual({})
  })

  it('spans loaded pages when finding neighbours', async () => {
    const { QueryClient } = await import('@tanstack/react-query')
    const { cachedNeighbours, usersKey } = await import('../src/api/users')
    const client = new QueryClient()
    const [a, b, c, d] = ['u1', 'u2', 'u3', 'u4'].map((id) => ({ ...user, id }))
    client.setQueryData(usersKey('me', { role: 'guest' }), {
      pages: [
        { data: [a, b], meta: { page: 1, size: 2, total: 4 } },
        { data: [c, d], meta: { page: 2, size: 2, total: 4 } },
      ],
      pageParams: [1, 2],
    })
    expect(cachedNeighbours(client, 'me', 'u2')).toEqual({ prev: a, next: c })
  })
})
