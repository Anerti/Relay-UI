import { api } from './client'

export async function signIn(identifier: string, password: string) {
  const id = identifier.trim()
  const body = id.includes('@') ? { email: id.toLowerCase(), password } : { username: id, password }
  const { error, response } = await api.POST('/auth/login', { body }).catch(() => {
    throw new Error('Cannot reach the server. Try again.')
  })
  if (response.status === 401) throw new Error('Wrong username, email or password.')
  if (!response.ok) throw new Error(error?.message || 'Sign-in failed. Try again.')
}
