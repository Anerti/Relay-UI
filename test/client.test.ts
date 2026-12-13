import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const stored = new Map<string, string>()
const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
let api: typeof import('../src/api/client').api
let decode: typeof import('../src/api/client').decode
let currentUserId: typeof import('../src/api/client').currentUserId
let currentUserIp: typeof import('../src/api/client').currentUserIp
let currentUserRole: typeof import('../src/api/client').currentUserRole

beforeAll(async () => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  ;({ api, decode, currentUserId, currentUserIp, currentUserRole } = await import('../src/api/client'))
})
beforeEach(() => {
  stored.clear()
  fetchMock.mockReset()
})

const jwt = (claims: object) =>
  `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify(claims)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.sig`

describe('decode', () => {
  it('reads the claims of a token', () => {
    expect(decode(jwt({ sub: 'u1', exp: 123 }))).toEqual({ sub: 'u1', exp: 123 })
  })

  it('returns null for a malformed token', () => {
    expect(decode('not-a-jwt')).toBeNull()
  })
})

describe('currentUserId', () => {
  it('returns the subject of the stored token', () => {
    stored.set('relay.token', jwt({ sub: 'u1', exp: 123 }))
    expect(currentUserId()).toBe('u1')
  })

  it('returns null without a token', () => {
    expect(currentUserId()).toBeNull()
  })

  it('returns null for a malformed token or a missing subject', () => {
    stored.set('relay.token', 'not-a-jwt')
    expect(currentUserId()).toBeNull()
    stored.set('relay.token', jwt({ exp: 123 }))
    expect(currentUserId()).toBeNull()
    stored.set('relay.token', jwt({ sub: 42 }))
    expect(currentUserId()).toBeNull()
  })
})

describe('currentUserRole', () => {
  it('returns the role of the stored token, or null without a string role', () => {
    stored.set('relay.token', jwt({ sub: 'u1', role: 'superuser' }))
    expect(currentUserRole()).toBe('superuser')
    stored.set('relay.token', jwt({ sub: 'u1', role: 7 }))
    expect(currentUserRole()).toBeNull()
    stored.clear()
    expect(currentUserRole()).toBeNull()
  })
})

describe('currentUserIp', () => {
  it('returns the address bound to the stored token', () => {
    stored.set('relay.token', jwt({ sub: 'u1', ip_address: '203.0.113.42' }))
    expect(currentUserIp()).toBe('203.0.113.42')
  })

  it('returns null without an address on the token', () => {
    stored.set('relay.token', jwt({ sub: 'u1' }))
    expect(currentUserIp()).toBeNull()
    stored.set('relay.token', jwt({ ip_address: 42 }))
    expect(currentUserIp()).toBeNull()
    stored.delete('relay.token')
    expect(currentUserIp()).toBeNull()
  })
})

const unauthorized = (message?: string) =>
  new Response(message === undefined ? null : JSON.stringify({ message }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  })

const setToken = () => stored.set('relay.token', 'jwt')

describe('authentication response middleware', () => {
  it('keeps the session when the current password is rejected', async () => {
    setToken()
    fetchMock.mockResolvedValue(unauthorized('Invalid credentials'))

    await api.POST('/auth/change-password', {
      body: { oldPassword: 'wrong', newPassword: 'New-Password1!', confirmNewPassword: 'New-Password1!' },
    })
    expect(stored.get('relay.token')).toBe('jwt')

    fetchMock.mockResolvedValue(unauthorized('Invalid credentials'))
    await api.POST('/auth/change-email', { body: { newEmail: 'new@example.com', password: 'wrong' } })
    expect(stored.get('relay.token')).toBe('jwt')
  })

  it('clears the session for an authentication failure on those endpoints', async () => {
    setToken()
    fetchMock.mockResolvedValue(unauthorized('Authentication required.'))

    await api.POST('/auth/change-password', {
      body: { oldPassword: 'old', newPassword: 'New-Password1!', confirmNewPassword: 'New-Password1!' },
    })
    expect(stored.has('relay.token')).toBe(false)
  })

  it('clears the session for a 401 from any other endpoint', async () => {
    setToken()
    fetchMock.mockResolvedValue(unauthorized('Authentication required.'))

    await api.GET('/users/{userId}', { params: { path: { userId: 'u1' } } })
    expect(stored.has('relay.token')).toBe(false)
  })

  it('clears the session when a rejected change has no JSON body', async () => {
    setToken()
    fetchMock.mockResolvedValue(unauthorized())

    await api.POST('/auth/change-email', { body: { newEmail: 'new@example.com', password: 'wrong' } })
    expect(stored.has('relay.token')).toBe(false)
  })
})
