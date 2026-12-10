import { describe, expect, it } from 'vitest'
import { errorStatus } from '../src/pages/errorStatus'

const response = (status: number, data?: unknown) => ({ status, statusText: '', internal: false, data })

describe('errorStatus', () => {
  it('reads the status and payload of a route error response', () => {
    expect(errorStatus(response(404, 'Gone'))).toEqual({ code: 404, data: 'Gone', client: false })
  })

  it('leaves an absent payload absent', () => {
    expect(errorStatus(response(500))).toEqual({ code: 500, client: false })
  })

  it('treats any other thrown value as a client failure', () => {
    expect(errorStatus(new Error('boom'))).toEqual({ code: 500, client: true })
    expect(errorStatus('boom')).toEqual({ code: 500, client: true })
    expect(errorStatus(null)).toEqual({ code: 500, client: true })
  })
})
