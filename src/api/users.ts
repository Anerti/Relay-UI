import type { QueryClient } from '@tanstack/react-query'
import { api, unreachable } from './client'
import type { components } from './schema'

type Listing = {
  order?: 'asc' | 'desc'
  page?: number
  role?: components['schemas']['UserRole']
  search?: string
  size?: number
}

const pageOf = (data: components['schemas']['UserListItem'][] | null | undefined, meta?: components['schemas']['Meta']) => {
  const users = data ?? []
  return { data: users, meta: meta ?? { page: 1, size: Math.max(1, users.length), total: users.length } }
}

export const usersKey = (userId: string | null, query: Listing = {}) =>
  ['users', userId, query.role ?? 'guest', query.search ?? '', query.order ?? 'desc', query.page ?? null, query.size ?? null] as const

export const usersQuery = (userId: string | null, query: Listing = {}) => ({
  queryKey: usersKey(userId, query),
  queryFn: () => listUsers(query),
  enabled: !!userId,
})

export const cachedUser = (client: QueryClient, userId: string | null, id: string): components['schemas']['UserListItem'] | undefined =>
  client.getQueryData<components['schemas']['User']>(['user', id]) ??
  client
    .getQueriesData<{ data: components['schemas']['UserListItem'][] }>({ queryKey: ['users', userId] })
    .flatMap(([, page]) => page?.data ?? [])
    .find((user) => user.id === id)

export function cachedNeighbours(client: QueryClient, userId: string | null, id: string) {
  const page =
    client
      .getQueryCache()
      .findAll({ queryKey: ['users', userId] })
      .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
      .map((query) => (query.state.data as { data: components['schemas']['UserListItem'][] } | undefined)?.data ?? [])
      .find((users) => users.some((user) => user.id === id)) ?? []
  const index = page.findIndex((user) => user.id === id)
  return index < 0 ? {} : { prev: page[index - 1], next: page[index + 1] }
}

export async function listUsers(query: Listing = {}) {
  const { data, error, response } = await api.GET('/users', { params: { query } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load users. Try again.')
  return pageOf(data.data, data.meta)
}

const normalized = (body: components['schemas']['UpdateUserInput']) => ({
  username: body.username?.trim(),
  firstName: body.firstName?.trim(),
  lastName: body.lastName?.trim(),
})

export async function getUser(userId: string) {
  const { data, error, response } = await api.GET('/users/{userId}', { params: { path: { userId } } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load your profile. Try again.')
  return data
}

export async function updateUser(userId: string, body: components['schemas']['UpdateUserInput']) {
  const { data, error, response } = await api
    .PATCH('/users/{userId}', { params: { path: { userId } }, body: normalized(body) })
    .catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not update your profile. Try again.')
  return data
}

export async function deleteAccount(userId: string) {
  const { error, response } = await api.DELETE('/users/{userId}', { params: { path: { userId } } }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not delete your account. Try again.')
}
