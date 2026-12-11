import { api, unreachable } from './client'
import type { components } from './schema'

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
