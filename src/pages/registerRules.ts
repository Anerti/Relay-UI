import { validateEmail } from './emailRule'

export type RegisterForm = Record<'firstName' | 'lastName' | 'username' | 'email' | 'password' | 'confirmPassword', string>

const len = (s: string) => [...s].length
const NAME = /^[\p{L}\p{M}]+([ '’-][\p{L}\p{M}]+)*$/u

export const PASSWORD_RULES: [string, (p: string) => boolean][] = [
  ['At least 12 characters', (p) => len(p) >= 12],
  ['One uppercase letter', (p) => /[A-Z]/.test(p)],
  ['One lowercase letter', (p) => /[a-z]/.test(p)],
  ['One digit', (p) => /[0-9]/.test(p)],
  ['One special character', (p) => /[!?*+=@#$%^&()_\-[\]{}|\\:;"'<>,./`~]/.test(p)],
]

export type ChangePasswordForm = { oldPassword: string; newPassword: string; confirmNewPassword: string }

export function validatePasswordChange(form: ChangePasswordForm): Partial<ChangePasswordForm> {
  const errors: Partial<ChangePasswordForm> = {}
  if (!form.oldPassword) errors.oldPassword = 'Current password is required.'
  else if (len(form.oldPassword) > 255) errors.oldPassword = 'Password must be 255 characters or fewer.'

  if (!form.newPassword) errors.newPassword = 'New password is required.'
  else if (/\p{Cc}/u.test(form.newPassword)) errors.newPassword = 'Password cannot contain line breaks or control characters.'
  else if (len(form.newPassword) > 255) errors.newPassword = 'Password must be 255 characters or fewer.'
  else if (!PASSWORD_RULES.every(([, ok]) => ok(form.newPassword))) errors.newPassword = 'Password requirements not met.'
  else if (form.newPassword === form.oldPassword) errors.newPassword = 'New password must differ from the current password.'

  if (!form.confirmNewPassword) errors.confirmNewPassword = 'Please confirm your new password.'
  else if (form.confirmNewPassword !== form.newPassword) errors.confirmNewPassword = 'Passwords do not match.'

  return errors
}

function name(v: string, label: string) {
  const t = v.trim()
  if (!t) return `${label} is required.`
  if (len(t) > 100) return `${label} must be 100 characters or fewer.`
  if (!NAME.test(t)) return `${label} can only contain letters, spaces, hyphens and apostrophes.`
}

export type IdentityForm = Record<'firstName' | 'lastName' | 'username', string>

export function validateIdentity(f: IdentityForm): Partial<IdentityForm> {
  const errors: Partial<IdentityForm> = {
    firstName: name(f.firstName, 'First name'),
    lastName: name(f.lastName, 'Last name'),
  }
  const user = f.username.trim()
  if (!user) errors.username = 'Username is required.'
  else if (!/^[a-zA-Z0-9_-]+$/.test(user)) errors.username = 'Username can only contain letters, digits, hyphens and underscores.'
  else if (len(user) < 2) errors.username = 'Username must be at least 2 characters.'
  else if (len(user) > 50) errors.username = 'Username must be 50 characters or fewer.'

  for (const k of Object.keys(errors) as (keyof IdentityForm)[]) if (!errors[k]) delete errors[k]
  return errors
}

export function validate(f: RegisterForm): Partial<RegisterForm> {
  const errors: Partial<RegisterForm> = { ...validateIdentity(f) }

  const email = validateEmail(f.email)
  if (email) errors.email = email

  const p = f.password
  if (!p) errors.password = 'Password is required.'
  else if (/\p{Cc}/u.test(p)) errors.password = 'Password cannot contain line breaks or control characters.'
  else if (len(p) > 255) errors.password = 'Password must be 255 characters or fewer.'
  else if (!PASSWORD_RULES.every(([, ok]) => ok(p))) errors.password = 'Password requirements not met.'

  if (!f.confirmPassword) errors.confirmPassword = 'Please confirm your password.'
  else if (f.confirmPassword !== p) errors.confirmPassword = 'Passwords do not match.'

  for (const k of Object.keys(errors) as (keyof RegisterForm)[]) if (!errors[k]) delete errors[k]
  return errors
}
