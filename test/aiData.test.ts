import { describe, expect, it } from 'vitest'
import { addConversationReply, earlierConversationPage, orderConversationPages, requestedPage } from '../src/pages/aiData'

const message = (id: string, createdAt: string) => ({
  id,
  conversationId: 'c1',
  issuer: 'human' as const,
  content: id,
  createdAt,
  updatedAt: null,
})

describe('orderConversationPages', () => {
  it('turns newest-first pages into one oldest-first transcript', () => {
    const newest = message('m4', '2026-07-20T14:04:00Z')
    const newer = message('m3', '2026-07-20T14:03:00Z')
    const older = message('m2', '2026-07-20T14:02:00Z')
    const oldest = message('m1', '2026-07-20T14:01:00Z')
    const pages = [
      { data: [newest, newer], meta: { page: 1, size: 2, total: 4 } },
      { data: [older, oldest], meta: { page: 2, size: 2, total: 4 } },
    ]
    expect(orderConversationPages(pages).map((turn) => turn.id)).toEqual(['m1', 'm2', 'm3', 'm4'])
    expect(pages[0].data.map((turn) => turn.id)).toEqual(['m4', 'm3'])
  })

  it('handles an empty result', () => {
    expect(orderConversationPages([])).toEqual([])
  })
})

describe('earlierConversationPage', () => {
  it('requests the next older page while more messages remain', () => {
    expect(earlierConversationPage({ data: [], meta: { page: 2, size: 50, total: 101 } })).toBe(3)
    expect(earlierConversationPage({ data: [], meta: { page: 3, size: 50, total: 101 } })).toBeUndefined()
  })
})

describe('addConversationReply', () => {
  const reply = { ...message('m2', '2026-07-20T14:02:00Z'), issuer: 'agent' as const, content: 'Answer' }

  it('seeds a new transcript with the returned reply and its prompt', () => {
    const result = addConversationReply(undefined, 'Question', reply, '2026-07-20T14:01:00Z')
    expect(result.pages[0].data.map((turn) => turn.content)).toEqual(['Answer', 'Question'])
    expect(result.pages[0].data.map((turn) => turn.issuer)).toEqual(['agent', 'human'])
    expect(result.pageParams).toEqual([1])
  })

  it('keeps loaded pages and adds the newest exchange to the first page', () => {
    const current = {
      pages: [
        { data: [message('m1', '2026-07-20T14:00:00Z')], meta: { page: 1, size: 50, total: 2 } },
        { data: [message('m0', '2026-07-20T13:00:00Z')], meta: { page: 2, size: 50, total: 2 } },
      ],
      pageParams: [1, 2],
    }
    const result = addConversationReply(current, 'Question', reply, '2026-07-20T14:01:00Z')
    expect(result.pages[0].data[0]).toEqual(reply)
    expect(result.pages[0].data[1].content).toBe('Question')
    expect(result.pages.map((page) => page.meta.total)).toEqual([4, 4])
    expect(result.pageParams).toEqual([1, 2])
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
