import { api, token } from './client'
import type { components } from './schema'

const unreachable = () => {
  throw new Error('Cannot reach the server. Try again.')
}

export const FLOWS = ['register', 'login', 'unlock-account', 'change-email'] as const
export type Flow = (typeof FLOWS)[number]
export const isFlow = (value?: string): value is Flow => FLOWS.includes(value as Flow)

export async function signIn(identifier: string, password: string) {
  const id = identifier.trim()
  const body = id.includes('@') ? { email: id.toLowerCase(), password } : { username: id, password }
  const { error, response } = await api.POST('/auth/login', { body }).catch(unreachable)
  if (response.ok) return
  const fallback = response.status === 401 ? 'Wrong username, email or password.' : 'Sign-in failed. Try again.'
  throw new Error(error?.message || fallback)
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

export type ResendFlow = 'login' | 'unlock-account' | 'change-email' | 'change-password'

const LINK_SENT = 'A verification link has been sent to your email.'

export async function resendLink(email: string, flow?: ResendFlow) {
  const query = { email: email.trim().toLowerCase(), ...(flow ? { type: flow } : {}) }
  const { data, error, response } = await api.POST('/auth/resend-link', { params: { query } }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not resend the link. Try again.')
  return data?.message || LINK_SENT
}

export async function unlockAccount(email: string) {
  const body = { email: email.trim().toLowerCase() }
  const { data, error, response } = await api.POST('/auth/unlock', { body }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not request an unlock link. Try again.')
  return data?.message || LINK_SENT
}

export async function changeEmail(newEmail: string, password: string) {
  const body = { newEmail: newEmail.trim().toLowerCase(), password }
  const { data, error, response } = await api.POST('/auth/change-email', { body }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not request an email change. Try again.')
  return data?.message || 'A verification link has been sent to your new email address'
}

export async function changePassword(body: components['schemas']['ChangePasswordInput']) {
  const { data, error, response } = await api.POST('/auth/change-password', { body }).catch(unreachable)
  if (!response.ok) throw new Error(error?.message || 'Could not change your password. Try again.')
  return data?.message || 'Password changed successfully'
}

function postConfirmation(flow: Flow, code: string) {
  const params = { params: { path: { token: code } } }
  switch (flow) {
    case 'register':
      return api.POST('/auth/mfa/confirm/register/{token}', params)
    case 'login':
      return api.POST('/auth/mfa/confirm/login/{token}', params)
    case 'unlock-account':
      return api.POST('/auth/mfa/confirm/unlock/{token}', params)
    case 'change-email':
      return api.POST('/auth/mfa/confirm/change-email/{token}', params)
  }
}

export async function confirm(flow: Flow, code: string) {
  const { data, error, response } = await postConfirmation(flow, code).catch(unreachable)
  if (response.status === 401) throw new Error('This link is invalid or has expired.')
  if (!response.ok) throw new Error(error?.message || 'Confirmation failed. Try again.')
  if (data && 'token' in data) {
    token.set(data.token)
    return true
  }
  if (flow === 'register' || flow === 'login') throw new Error('Confirmation failed. Try again.')
  return false
}
