import { describe, expect, it } from 'vitest'
import { errorAction, errorCopy } from '../src/pages/errorCopy'

const LABELS: [number, string][] = [
  [400, 'Bad request'],
  [401, 'Unauthorized'],
  [403, 'Forbidden'],
  [404, 'Not found'],
  [500, 'Server error'],
  [502, 'Bad gateway'],
  [503, 'Service unavailable'],
]

describe('errorCopy', () => {
  it.each(LABELS)('names status %i and fills every line', (status, label) => {
    const { head, accent, detail } = errorCopy(status)
    expect(errorCopy(status).label).toBe(label)
    expect(head).toBeTruthy()
    expect(accent).toBeTruthy()
    expect(detail).toBeTruthy()
  })

  it('falls back to a generic message for unknown statuses', () => {
    expect(errorCopy(418)).toMatchObject({ label: 'Something went wrong', head: 'The relay', accent: 'stumbled.' })
  })

  it('uses a plain-text server message for an unknown status', () => {
    expect(errorCopy(418, 'The teapot is short and stout.').detail).toBe('The teapot is short and stout.')
  })

  it('ignores empty, non-text and known-status payloads', () => {
    expect(errorCopy(418, '   ').detail).toBe(errorCopy(418).detail)
    expect(errorCopy(418, { message: 'nope' }).detail).toBe(errorCopy(418).detail)
    expect(errorCopy(404, 'The server said so.').detail).toBe(errorCopy(404).detail)
  })

  it('has separate copy for a client-side failure', () => {
    const client = errorCopy(500, 'The server said so.', true)
    expect(client.label).toBe('Something went wrong')
    expect(client.detail).not.toBe(errorCopy(500).detail)
  })
})

describe('errorAction', () => {
  it('sends a 401 to sign in', () => {
    expect(errorAction(401)).toBe('sign-in')
  })

  it('offers a retry for server errors', () => {
    expect(errorAction(500)).toBe('retry')
    expect(errorAction(502)).toBe('retry')
    expect(errorAction(503)).toBe('retry')
  })

  it('returns home for the rest', () => {
    expect(errorAction(400)).toBe('home')
    expect(errorAction(403)).toBe('home')
    expect(errorAction(404)).toBe('home')
    expect(errorAction(418)).toBe('home')
  })

  it('never offers a retry for a client-side failure', () => {
    expect(errorAction(500, true)).toBe('home')
    expect(errorAction(401, true)).toBe('home')
  })
})
