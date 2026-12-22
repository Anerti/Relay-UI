import createClient from 'openapi-fetch'
import type { components, paths } from './schema'

const TOKEN_KEY = 'relay.token'

// sessionStorage, not localStorage: the JWT is bound to the client IP and has no refresh, so it should not outlive the tab.
export const token = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (value: string) => sessionStorage.setItem(TOKEN_KEY, value),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

export const unreachable = (): never => {
  throw new Error('Cannot reach the server. Try again.')
}

type Meta = components['schemas']['Meta']

export type Page<T> = { data: T[]; meta: Meta }

export type Listing = { order?: 'asc' | 'desc'; page?: number; size?: number }

export const pageOf = <T>(data: T[] | null | undefined, meta?: Meta): Page<T> => {
  const items = data ?? []
  return { data: items, meta: meta ?? { page: 1, size: Math.max(1, items.length), total: items.length } }
}

export type Claims = { sub?: unknown; exp?: unknown; ip_address?: unknown; role?: unknown }

export function decode(jwt: string): Claims | null {
  try {
    return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

export function currentUserId() {
  const jwt = token.get()
  const sub = jwt ? decode(jwt)?.sub : null
  return typeof sub === 'string' ? sub : null
}

export function currentUserIp() {
  const jwt = token.get()
  const ip = jwt ? decode(jwt)?.ip_address : null
  return typeof ip === 'string' ? ip : null
}

export function currentUserRole() {
  const jwt = token.get()
  const role = jwt ? decode(jwt)?.role : null
  return typeof role === 'string' ? role : null
}

async function isWrongCurrentPassword(request: Request, response: Response) {
  const path = new URL(request.url).pathname
  if (!path.endsWith('/auth/change-email') && !path.endsWith('/auth/change-password')) return false

  try {
    const body: unknown = await response.clone().json()
    return typeof body === 'object' && body !== null && 'message' in body && body.message === 'Invalid credentials'
  } catch {
    return false
  }
}

export const api = createClient<paths>({ baseUrl: import.meta.env.VITE_API_URL })

api.use({
  onRequest({ request }) {
    const jwt = token.get()
    if (jwt) request.headers.set('Authorization', `Bearer ${jwt}`)
    return request
  },
  async onResponse({ request, response }) {
    if (response.status === 401 && !(await isWrongCurrentPassword(request, response))) token.clear()
    return response
  },
})
