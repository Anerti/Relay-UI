const EMAIL = /^[a-z0-9_-]+(\.[a-z0-9_-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/

const len = (s: string) => [...s].length

export function validateEmail(value: string) {
  const email = value.trim()
  if (!email) return 'Email address is required.'
  if (len(email) > 100) return 'Email address must be 100 characters or fewer.'
  if (!EMAIL.test(email.toLowerCase())) return 'Enter a valid email address.'
}
