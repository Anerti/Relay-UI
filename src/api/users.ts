import { api } from './client'
import type { components } from './schema'

const unreachable = () => {
  throw new Error('Cannot reach the server. Try again.')
}

export async function getUser(userId: string) {
  const { data, error, response } = await api.GET('/users/{userId}', { params: { path: { userId } } }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not load your profile. Try again.')
  return data
}

export async function updateUser(userId: string, body: components['schemas']['UpdateUserInput']) {
  const { data, error, response } = await api.PATCH('/users/{userId}', { params: { path: { userId } }, body }).catch(unreachable)
  if (!response.ok || !data) throw new Error(error?.message || 'Could not update your profile. Try again.')
  return data
}

export async function deleteAccount(userId: string) {
  const { error, response } = await api.DELETE('/users/{userId}', { params: { path: { userId } } }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not delete your account. Try again.')
}
