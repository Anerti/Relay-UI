import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { api, pageOf, unreachable, type Listing, type Page } from './client'
import type { components } from './schema'

type User = components['schemas']['User']
type UserListItem = components['schemas']['UserListItem']
type UserRole = components['schemas']['UserRole']
type UserPages = InfiniteData<Page<UserListItem>, number>

type UserListing = Listing & { role?: UserRole; search?: string }

export const USERS_PAGE_SIZE = 10

export type UsersFilter = { role: UserRole; search?: string; size?: number }

export const userKey = (viewerId: string | null, id: string | null) => ['user', viewerId, id] as const

export const usersKey = (userId: string | null, filter: UsersFilter) =>
  ['users', userId, filter.role, filter.search ?? '', 'desc', filter.size ?? USERS_PAGE_SIZE] as const

export const usersQuery = (userId: string | null, filter: UsersFilter) => ({
  queryKey: usersKey(userId, filter),
  queryFn: ({ pageParam }: { pageParam: number }) =>
    listUsers({
      role: filter.role,
      search: filter.search || undefined,
      order: 'desc',
      page: pageParam,
      size: filter.size ?? USERS_PAGE_SIZE,
    }),
  initialPageParam: 1,
  getNextPageParam: (lastPage: Page<UserListItem>) =>
    lastPage.meta.page * lastPage.meta.size < lastPage.meta.total ? lastPage.meta.page + 1 : undefined,
  enabled: !!userId,
})

export const usersTotalKey = (userId: string | null) => ['usersTotal', userId] as const

export const usersTotalQuery = (userId: string | null, role: UserRole) => ({
  queryKey: [...usersTotalKey(userId), role] as const,
  queryFn: () => listUsers({ role, size: 1, order: 'desc' }),
  select: (page: Page<UserListItem>) => page.meta.total,
  enabled: !!userId,
})

const isUserPages = (data: unknown): data is UserPages =>
  typeof data === 'object' && data !== null && 'pages' in data && Array.isArray(data.pages)

const cachedLists = (client: QueryClient, userId: string | null): UserListItem[][] =>
  client
    .getQueryCache()
    .findAll({ queryKey: ['users', userId] })
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
    .map((query) => (isUserPages(query.state.data) ? query.state.data.pages.flatMap((page) => page.data) : []))

export const cachedUser = (client: QueryClient, userId: string | null, id: string): UserListItem | undefined =>
  client.getQueryData<User>(userKey(userId, id)) ?? cachedLists(client, userId).flat().find((user) => user.id === id)

export function cachedNeighbours(client: QueryClient, userId: string | null, id: string) {
  const list = cachedLists(client, userId).find((users) => users.some((user) => user.id === id))
  if (!list) return {}
  const index = list.findIndex((user) => user.id === id)
  return { prev: list[index - 1], next: list[index + 1] }
}

export async function listUsers(query: UserListing = {}) {
  const { data, error, response } = await api.GET('/users', { params: { query } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load users. Try again.')
  return pageOf(data.data, data.meta)
}

const normalized = (body: components['schemas']['UpdateUserInput']) => ({
  username: body.username?.trim(),
  firstName: body.firstName?.trim(),
  lastName: body.lastName?.trim(),
})

export async function getUser(userId: string, fallback = 'Could not load your profile. Try again.') {
  const { data, error, response } = await api.GET('/users/{userId}', { params: { path: { userId } } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || fallback)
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
