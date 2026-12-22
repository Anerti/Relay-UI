import type { QueryClient } from '@tanstack/react-query'
import { api, pageOf, unreachable, type Listing, type Page } from './client'
import type { S } from './types'

export type ConversationListing = Listing & { search?: string }

export const conversationsKey = (userId: string | null) => ['conversations', userId] as const

export const conversationListKey = (userId: string | null, query: ConversationListing = {}) =>
  [...conversationsKey(userId), query.search ?? '', query.order ?? 'desc', query.page ?? 1, query.size ?? 10] as const

export const conversationAccountKey = (userId: string | null) => ['conversation', userId] as const

export const conversationKey = (userId: string | null, conversationId: string) => [...conversationAccountKey(userId), conversationId] as const

export const conversationDetailKey = (userId: string | null, conversationId: string) => [...conversationKey(userId, conversationId), 'details'] as const

export const conversationMessagesKey = (userId: string | null, conversationId: string) => [...conversationKey(userId, conversationId), 'messages'] as const

export const conversationsQuery = (userId: string | null, query: ConversationListing = {}) => ({
  queryKey: conversationListKey(userId, query),
  queryFn: () => listConversations(userId!, query),
  enabled: !!userId,
})

export const conversationQuery = (client: QueryClient, userId: string | null, conversationId: string) => ({
  queryKey: conversationDetailKey(userId, conversationId),
  queryFn: () => getConversation(userId!, conversationId),
  initialData: () => cachedConversation(client, userId, conversationId),
  staleTime: 30_000,
  enabled: !!userId,
})

export function cachedConversation(client: QueryClient, userId: string | null, conversationId: string) {
  return client
    .getQueriesData<Page<S['Conversation']>>({ queryKey: conversationsKey(userId) })
    .flatMap(([, page]) => page?.data ?? [])
    .find((conversation) => conversation.id === conversationId)
}

export async function listConversations(userId: string, query: ConversationListing = {}) {
  const { data, error, response } = await api.GET('/conversations', { params: { query: { ...query, userId } } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load your conversations. Try again.')
  return pageOf(data.data, data.meta)
}

export async function getConversation(userId: string, conversationId: string) {
  for (let page = 1; ; page++) {
    const result = await listConversations(userId, { page, size: 100 })
    const conversation = result.data.find((item) => item.id === conversationId)
    if (conversation) return conversation
    if (page * result.meta.size >= result.meta.total) return null
  }
}

export async function listConversationMessages(userId: string, conversationId: string, query: Listing = {}) {
  const { data, error, response } = await api
    .GET('/conversations/{conversationId}', { params: { path: { conversationId }, query: { ...query, userId } } })
    .catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load this conversation. Try again.')
  return pageOf(data.data, data.meta)
}

export async function createConversation(content: string) {
  const { data, error, response } = await api.POST('/conversations', { body: { content } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not start the conversation. Try again.')
  return data
}

export async function continueConversation(conversationId: string, content: string) {
  const { data, error, response } = await api
    .POST('/conversations/{conversationId}', { params: { path: { conversationId } }, body: { content } })
    .catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not send your message. Try again.')
  return data
}

export async function renameConversation(conversationId: string, title: string) {
  const { data, error, response } = await api
    .PATCH('/conversations/{conversationId}', { params: { path: { conversationId } }, body: { title } })
    .catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not rename this conversation. Try again.')
  return data
}

export async function deleteConversation(conversationId: string) {
  const { error, response } = await api.DELETE('/conversations/{conversationId}', { params: { path: { conversationId } } }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not delete this conversation. Try again.')
}

export async function deleteConversationMessage(conversationId: string, messageId: string) {
  const { error, response } = await api
    .DELETE('/conversations/{conversationId}/messages/{messageId}', { params: { path: { conversationId, messageId } } })
    .catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not delete this message. Try again.')
}
