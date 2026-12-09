import type { ReactElement } from 'react'
import { Navigate, Outlet } from 'react-router'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const stored = new Map<string, string>()
let RequireAuth: typeof import('../src/components/RequireAuth').default

beforeAll(async () => {
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  })
  ;({ default: RequireAuth } = await import('../src/components/RequireAuth'))
})
beforeEach(() => stored.clear())

const jwt = (claims: object) =>
  `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify(claims)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.sig`
const render = () => RequireAuth() as ReactElement

describe('RequireAuth', () => {
  it('redirects to sign-in without a token', () => {
    expect(render().type).toBe(Navigate)
  })

  it('renders the page for an unexpired token', () => {
    stored.set('relay.token', jwt({ sub: 'u1', exp: Math.floor(Date.now() / 1000) + 3600 }))
    expect(render().type).toBe(Outlet)
  })

  it('clears an expired token and redirects to sign-in', () => {
    stored.set('relay.token', jwt({ sub: 'u1', exp: Math.floor(Date.now() / 1000) - 1 }))
    expect(render().type).toBe(Navigate)
    expect(stored.size).toBe(0)
  })

  it('clears a malformed token and redirects to sign-in', () => {
    stored.set('relay.token', 'not-a-jwt')
    expect(render().type).toBe(Navigate)
    expect(stored.size).toBe(0)
  })
})
