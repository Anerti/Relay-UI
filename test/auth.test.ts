import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
let signIn: typeof import('../src/api/auth').signIn

beforeAll(async () => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('sessionStorage', { getItem: () => null, removeItem: () => {} })
  ;({ signIn } = await import('../src/api/auth'))
})
beforeEach(() => fetchMock.mockReset())

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('signIn', () => {
  it('sends an email in lower case and a username as typed', async () => {
    fetchMock.mockImplementation(async () => json(202, { message: 'sent' }))
    await signIn(' JDoe@Example.com ', 'pw')
    await signIn(' JDoe ', 'pw')
    const bodies = await Promise.all(fetchMock.mock.calls.map(([req]) => req.json()))
    expect(bodies).toEqual([
      { email: 'jdoe@example.com', password: 'pw' },
      { username: 'JDoe', password: 'pw' },
    ])
  })

  it('maps 401 to a credentials message', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'Bad credentials' }))
    await expect(signIn('jdoe', 'pw')).rejects.toThrow('Wrong username, email or password.')
  })

  it('shows the server message for other errors', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'Account is locked' }))
    await expect(signIn('jdoe', 'pw')).rejects.toThrow('Account is locked')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(signIn('jdoe', 'pw')).rejects.toThrow('Sign-in failed. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(signIn('jdoe', 'pw')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})
