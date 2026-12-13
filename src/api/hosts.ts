import { api, unreachable } from './client'
import type { components } from './schema'

type Meta = components['schemas']['Meta']

export type Page<T> = { data: T[]; meta: Meta }

type Listing = { order?: 'asc' | 'desc'; page?: number; size?: number }

const pageOf = <T>(data: T[] | null | undefined, meta?: Meta): Page<T> => {
  const items = data ?? []
  return { data: items, meta: meta ?? { page: 1, size: Math.max(1, items.length), total: items.length } }
}

export const hostsKey = (userId: string | null) => ['hosts', userId] as const

export const logsKey = (userId: string | null) => ['logs', userId] as const

export const logKey = (userId: string | null) => ['log', userId] as const

export const hostLogsKey = (userId: string | null, hostId: string, query: Listing = {}) =>
  [...logsKey(userId), hostId, query.order ?? 'desc', query.page ?? null, query.size ?? null] as const

export const hostsPageKey = (userId: string | null, query: Listing = {}) =>
  [...hostsKey(userId), 'page', query.order ?? 'desc', query.page ?? null, query.size ?? null] as const

export const hostLogKey = (userId: string | null, hostId: string, logId: string) => [...logKey(userId), hostId, logId] as const

export const hostsQuery = (userId: string | null) => ({
  queryKey: hostsKey(userId),
  queryFn: () => listHosts(userId!, { size: 100 }),
  enabled: !!userId,
})

export const hostsPageQuery = (userId: string | null, query: Listing = {}) => ({
  queryKey: hostsPageKey(userId, query),
  queryFn: () => listHosts(userId!, query),
  enabled: !!userId,
})

export async function listHosts(userId: string, query: Listing = {}) {
  const { data, error, response } = await api.GET('/users/{userId}/hosts', { params: { path: { userId }, query } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load your hosts. Try again.')
  return pageOf(data.data, data.meta)
}

export async function updateHostStatus(userId: string, hostId: string, status: components['schemas']['HostStatus']) {
  const { data, error, response } = await api
    .PATCH('/users/{userId}/hosts/{hostId}', { params: { path: { userId, hostId } }, body: { status } })
    .catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not update this host. Try again.')
  return data
}

export async function listEventLogs(userId: string, hostId: string, query: Listing = {}) {
  const { data, error, response } = await api
    .GET('/users/{userId}/hosts/{hostId}/logs', { params: { path: { userId, hostId }, query } })
    .catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load the event logs. Try again.')
  return pageOf(data.data, data.meta)
}

export async function getEventLog(userId: string, hostId: string, logId: string) {
  const { data, error, response } = await api
    .GET('/users/{userId}/hosts/{hostId}/logs/{logId}', { params: { path: { userId, hostId, logId } } })
    .catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load this event. Try again.')
  return data
}
