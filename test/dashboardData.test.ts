import { describe, expect, it } from 'vitest'
import { MESSAGES, threads } from '../src/pages/dashboardData'

describe('threads', () => {
  it('keeps the latest message per person, newest thread first', () => {
    const t = threads(MESSAGES)
    expect(t.map((x) => x.userId)).toEqual(['u-niko', 'u-ines', 'u-theo'])
    expect(t.map((x) => x.awaiting)).toEqual([false, true, true])
  })
})
