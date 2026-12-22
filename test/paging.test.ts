import { describe, expect, it } from 'vitest'
import { lastPage, requestedPage } from '../src/pages/paging'

describe('lastPage', () => {
  it('rounds the total up into pages', () => {
    expect(lastPage({ page: 1, size: 20, total: 41 })).toBe(3)
  })

  it('keeps an empty or missing page at one', () => {
    expect(lastPage({ page: 1, size: 20, total: 0 })).toBe(1)
    expect(lastPage()).toBe(1)
  })
})

describe('requestedPage', () => {
  it('accepts only finite page numbers and prevents pagination overflow', () => {
    expect(requestedPage('3')).toBe(3)
    expect(requestedPage('4.9')).toBe(4)
    expect(requestedPage('Infinity')).toBe(1)
    expect(requestedPage('not-a-page')).toBe(1)
    expect(requestedPage(null)).toBe(1)
    expect(requestedPage('999999999999999999999')).toBe(Math.floor(2_147_483_647 / 20))
  })
})
