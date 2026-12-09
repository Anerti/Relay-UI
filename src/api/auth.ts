import { api } from './client'
import type { components } from './schema'

const unreachable = () => {
  throw new Error('Cannot reach the server. Try again.')
}

export async function signIn(identifier: string, password: string) {
  const id = identifier.trim()
  const body = id.includes('@') ? { email: id.toLowerCase(), password } : { username: id, password }
  const { error, response } = await api.POST('/auth/login', { body }).catch(unreachable)
  if (response.status === 401) throw new Error('Wrong username, email or password.')
  if (!response.ok) throw new Error(error?.message || 'Sign-in failed. Try again.')
}

export async function register(form: components['schemas']['RegisterInput']) {
  const body = {
    ...form,
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    username: form.username.trim(),
    email: form.email.trim().toLowerCase(),
  }
  const { error, response } = await api.POST('/auth/register', { body }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Registration failed. Try again.')
}
