import type { InfiniteData } from '@tanstack/react-query'
import type { Page } from '../api/client'
import type { S } from '../api/types'

export const CONVERSATION_PAGE_SIZE = 50

export type Transcript = InfiniteData<Page<S['ConversationMessage']>>

export function orderConversationPages(pages: Page<S['ConversationMessage']>[]) {
  return [...pages].reverse().flatMap((page) => [...page.data].reverse())
}

export function earlierConversationPage(page: Page<unknown>) {
  return page.meta.page * page.meta.size < page.meta.total ? page.meta.page + 1 : undefined
}

export function addConversationReply(current: Transcript | undefined, content: string, reply: S['ConversationMessage'], submittedAt: string): Transcript {
  const human: S['ConversationMessage'] = {
    id: `local-${reply.id}`,
    conversationId: reply.conversationId,
    issuer: 'human',
    content,
    createdAt: submittedAt,
    updatedAt: null,
  }
  if (!current) {
    return {
      pages: [{ data: [reply, human], meta: { page: 1, size: CONVERSATION_PAGE_SIZE, total: 2 } }],
      pageParams: [1],
    }
  }
  return {
    ...current,
    pages: current.pages.map((page, index) => ({
      ...page,
      data: index === 0 ? [reply, human, ...page.data] : page.data,
      meta: { ...page.meta, total: page.meta.total + 2 },
    })),
  }
}

export function requestedPage(value: string | null, size = 20) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return 1
  const page = Math.max(1, Math.trunc(numeric) || 1)
  return Math.min(page, Math.floor(2_147_483_647 / size))
}
