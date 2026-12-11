import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
let deleteAccount: typeof import('../src/api/users').deleteAccount
let getUser: typeof import('../src/api/users').getUser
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
  ;({ deleteAccount, getUser, updateUser } = await import('../src/api/users'))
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
