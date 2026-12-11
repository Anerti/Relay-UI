import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<(req: Request) => Promise<Response>>()
let signIn: typeof import('../src/api/auth').signIn
let register: typeof import('../src/api/auth').register
let resendLink: typeof import('../src/api/auth').resendLink
let unlockAccount: typeof import('../src/api/auth').unlockAccount
let changeEmail: typeof import('../src/api/auth').changeEmail
let changePassword: typeof import('../src/api/auth').changePassword
let confirm: typeof import('../src/api/auth').confirm
const stored = new Map<string, string>()

beforeAll(async () => {
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  ;({ signIn, register, resendLink, unlockAccount, changeEmail, changePassword, confirm } = await import('../src/api/auth'))
})
beforeEach(() => {
  fetchMock.mockReset()
  stored.clear()
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('signIn', () => {
  it('sends an email in lower case and a username as typed', async () => {
    fetchMock.mockImplementation(async () => json(202, { message: 'sent' }))
    await signIn(' JDoe@Example.com ', ' Secret ')
    await signIn(' JDoe ', ' Secret ')
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/auth/login')
    const bodies = await Promise.all(fetchMock.mock.calls.map(([call]) => call.json()))
    expect(bodies).toEqual([
      { email: 'jdoe@example.com', password: ' Secret ' },
      { username: 'JDoe', password: ' Secret ' },
    ])
  })

  it('shows the server message for wrong credentials', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'Invalid username/email or password.' }))
    await expect(signIn('jdoe@example.com', 'pw')).rejects.toThrow('Invalid username/email or password.')
  })

  it('falls back to a credentials message on a 401 with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401, headers: { 'Content-Length': '0' } }))
    await expect(signIn('jdoe@example.com', 'pw')).rejects.toThrow('Wrong username, email or password.')
  })

  it('leaves no token after the credentials step', async () => {
    fetchMock.mockResolvedValue(json(202, { message: 'A verification link has been sent to your email', token: 'jwt' }))
    await signIn('jdoe@example.com', 'pw')
    expect(stored.size).toBe(0)
  })

  it('shows the server message for other errors', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'Account is locked' }))
    await expect(signIn('jdoe@example.com', 'pw')).rejects.toThrow('Account is locked')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(signIn('jdoe@example.com', 'pw')).rejects.toThrow('Sign-in failed. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(signIn('jdoe@example.com', 'pw')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('register', () => {
  const form = {
    firstName: ' Jane ',
    lastName: ' Doe ',
    username: ' JDoe ',
    email: ' JDoe@Example.com ',
    password: ' Secret-pass1 ',
    confirmPassword: ' Secret-pass1 ',
  }

  it('posts the trimmed form with the email in lower case and the passwords untouched', async () => {
    fetchMock.mockResolvedValue(json(202, { message: 'An email has been sent to verify your account' }))
    await register(form)
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/auth/register')
    expect(await req.json()).toEqual({
      firstName: 'Jane',
      lastName: 'Doe',
      username: 'JDoe',
      email: 'jdoe@example.com',
      password: ' Secret-pass1 ',
      confirmPassword: ' Secret-pass1 ',
    })
  })

  it('shows the server message for a conflict or a validation failure', async () => {
    fetchMock.mockResolvedValueOnce(json(409, { message: 'You cannot use this username' }))
    await expect(register(form)).rejects.toThrow('You cannot use this username')
    fetchMock.mockResolvedValueOnce(json(422, { message: 'Password must be at least 12 characters' }))
    await expect(register(form)).rejects.toThrow('Password must be at least 12 characters')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(register(form)).rejects.toThrow('Registration failed. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(register(form)).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('resendLink', () => {
  it('posts the trimmed, lower-case email and defaults to the registration flow', async () => {
    fetchMock.mockResolvedValue(json(202, { message: 'A verification link has been sent to your email' }))
    await expect(resendLink(' JDoe@Example.com ')).resolves.toBe('A verification link has been sent to your email')
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/auth/resend-link?email=jdoe%40example.com')
  })

  it('names the login flow in the query', async () => {
    fetchMock.mockResolvedValue(json(202, { message: 'A verification link has been sent to your email' }))
    await resendLink('jdoe@example.com', 'login')
    expect(fetchMock.mock.calls[0][0].url).toBe('http://api.test/auth/resend-link?email=jdoe%40example.com&type=login')
  })

  it('shows the server message when nothing is pending', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'No pending verification found for this email' }))
    await expect(resendLink('jdoe@example.com')).rejects.toThrow('No pending verification found for this email')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(resendLink('jdoe@example.com')).rejects.toThrow('Could not resend the link. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(resendLink('jdoe@example.com')).rejects.toThrow('Cannot reach the server. Try again.')
  })

  it('falls back to a sent message on an accepted empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }))
    await expect(resendLink('jdoe@example.com')).resolves.toBe('A verification link has been sent to your email.')
  })
})

describe('unlockAccount', () => {
  it('posts the trimmed, lower-case email', async () => {
    fetchMock.mockResolvedValue(
      json(202, { message: 'A verification link has been sent to your email to unlock your account' }),
    )
    await expect(unlockAccount(' JDoe@Example.com ')).resolves.toBe(
      'A verification link has been sent to your email to unlock your account',
    )
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/auth/unlock')
    expect(await req.json()).toEqual({ email: 'jdoe@example.com' })
  })

  it('shows the server message for an account that is not locked', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'Account not locked' }))
    await expect(unlockAccount('jdoe@example.com')).rejects.toThrow('Account not locked')
  })

  it('fails on an error with an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 502, headers: { 'Content-Length': '0' } }))
    await expect(unlockAccount('jdoe@example.com')).rejects.toThrow('Could not request an unlock link. Try again.')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(unlockAccount('jdoe@example.com')).rejects.toThrow('Cannot reach the server. Try again.')
  })

  it('falls back to a sent message on an accepted empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }))
    await expect(unlockAccount('jdoe@example.com')).resolves.toBe('A verification link has been sent to your email.')
  })
})

describe('changeEmail', () => {
  it('normalizes the new email and preserves the current password', async () => {
    fetchMock.mockResolvedValue(json(202, { message: 'A verification link has been sent to your new email address' }))
    await expect(changeEmail(' New@Example.com ', ' Current Password ')).resolves.toBe(
      'A verification link has been sent to your new email address',
    )
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/auth/change-email')
    expect(await req.json()).toEqual({ newEmail: 'new@example.com', password: ' Current Password ' })
  })

  it('shows the server message for a failed password check', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'Invalid credentials' }))
    await expect(changeEmail('new@example.com', 'wrong')).rejects.toThrow('Invalid credentials')
  })

  it('falls back for an empty error body and a network failure', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }))
    await expect(changeEmail('new@example.com', 'pw')).rejects.toThrow('Could not request an email change. Try again.')
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(changeEmail('new@example.com', 'pw')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('changePassword', () => {
  const body = {
    oldPassword: ' current password ',
    newPassword: 'New-Secure-Password1!',
    confirmNewPassword: 'New-Secure-Password1!',
  }

  it('posts the password fields unchanged and returns the server message', async () => {
    fetchMock.mockResolvedValue(json(200, { message: 'Password changed successfully' }))
    await expect(changePassword(body)).resolves.toBe('Password changed successfully')
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/auth/change-password')
    expect(await req.json()).toEqual(body)
  })

  it('shows the server message for validation failures', async () => {
    fetchMock.mockResolvedValue(json(422, { message: 'New password must differ from oldPassword' }))
    await expect(changePassword(body)).rejects.toThrow('New password must differ from oldPassword')
  })

  it('falls back for an empty error body and a network failure', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }))
    await expect(changePassword(body)).rejects.toThrow('Could not change your password. Try again.')
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(changePassword(body)).rejects.toThrow('Cannot reach the server. Try again.')
  })
})

describe('confirm', () => {
  const user = { id: 'u1', username: 'jdoe' }

  it('posts to the flow endpoint and stores the token of a registration', async () => {
    fetchMock.mockResolvedValue(json(200, { token: 'jwt', user }))
    await expect(confirm('register', 'abc')).resolves.toBe(true)
    const [req] = fetchMock.mock.calls[0]
    expect(req.method).toBe('POST')
    expect(req.url).toBe('http://api.test/auth/mfa/confirm/register/abc')
    expect(stored.get('relay.token')).toBe('jwt')
  })

  it('stores the token of a sign-in', async () => {
    fetchMock.mockResolvedValue(json(200, { token: 'jwt2', user }))
    await expect(confirm('login', 'abc')).resolves.toBe(true)
    expect(fetchMock.mock.calls[0][0].url).toBe('http://api.test/auth/mfa/confirm/login/abc')
    expect(stored.get('relay.token')).toBe('jwt2')
  })

  it('posts an email change to its endpoint', async () => {
    fetchMock.mockResolvedValue(json(200, { message: 'Email changed' }))
    await expect(confirm('change-email', 'abc')).resolves.toBe(false)
    expect(fetchMock.mock.calls[0][0].url).toBe('http://api.test/auth/mfa/confirm/change-email/abc')
  })

  it('rejects a sign-in confirmation that answers without a token', async () => {
    fetchMock.mockResolvedValue(json(200, { message: 'ok' }))
    await expect(confirm('login', 'abc')).rejects.toThrow('Confirmation failed. Try again.')
    expect(stored.size).toBe(0)
  })

  it('falls back to a generic message for an empty error body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }))
    await expect(confirm('register', 'abc')).rejects.toThrow('Confirmation failed. Try again.')
  })

  it('stores nothing for flows that answer with a message', async () => {
    fetchMock.mockResolvedValue(json(200, { message: 'Account unlocked' }))
    await expect(confirm('unlock-account', 'abc')).resolves.toBe(false)
    expect(fetchMock.mock.calls[0][0].url).toBe('http://api.test/auth/mfa/confirm/unlock/abc')
    expect(stored.size).toBe(0)
  })

  it('maps 401 to an expired link message', async () => {
    fetchMock.mockResolvedValue(json(401, { message: 'Invalid or expired token' }))
    await expect(confirm('register', 'abc')).rejects.toThrow('This link is invalid or has expired.')
    expect(stored.size).toBe(0)
  })

  it('shows the server message for other errors', async () => {
    fetchMock.mockResolvedValue(json(403, { message: 'Account is locked' }))
    await expect(confirm('login', 'abc')).rejects.toThrow('Account is locked')
  })

  it('reports a network failure', async () => {
    fetchMock.mockImplementationOnce(async () => {
      throw new TypeError('fetch failed')
    })
    await expect(confirm('register', 'abc')).rejects.toThrow('Cannot reach the server. Try again.')
  })
})
