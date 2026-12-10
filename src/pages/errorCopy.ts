export type ErrorAction = 'home' | 'retry' | 'sign-in'

type Copy = { label: string; head: string; accent: string; detail: string }

const copy = (label: string, head: string, accent: string, detail: string): Copy => ({
  label,
  head,
  accent,
  detail,
})

const COPY: Record<number, Copy> = {
  400: copy(
    'Bad request',
    'The request arrived',
    'misshapen.',
    'Something in the address or the form did not read correctly. Return home and try again.',
  ),
  401: copy(
    'Unauthorized',
    'The gate wants',
    'your name.',
    'Your session is gone or was never confirmed. Sign in again to enter the relay.',
  ),
  403: copy(
    'Forbidden',
    'This hall is not',
    'yours to enter.',
    'Your account does not have access to this part of the relay.',
  ),
  404: copy(
    'Not found',
    'This page has',
    'wandered off.',
    'The address you followed leads nowhere in the relay. The link may be old, or a letter of it may have been lost.',
  ),
  500: copy('Server error', 'The lamp has', 'gone out.', 'Something failed on our side. Try again in a moment.'),
  502: copy(
    'Bad gateway',
    'The messenger',
    'did not return.',
    'The relay could not reach the service behind it. Try again in a moment.',
  ),
  503: copy(
    'Service unavailable',
    'The temple doors',
    'are closed.',
    'The relay is briefly offline. Try again in a moment.',
  ),
}

const CLIENT = copy(
  'Something went wrong',
  'The page',
  'stopped short.',
  'Part of the interface failed while it was drawn. Return home and try again.',
)

const GENERIC = copy(
  'Something went wrong',
  'The relay',
  'stumbled.',
  'The request could not be completed. Return home and try again.',
)

export function errorCopy(status: number, data?: unknown, client = false): Copy {
  if (client) return CLIENT
  if (COPY[status]) return COPY[status]
  return typeof data === 'string' && data.trim() ? { ...GENERIC, detail: data.trim() } : GENERIC
}

export function errorAction(status: number, client = false): ErrorAction {
  if (client) return 'home'
  if (status === 401) return 'sign-in'
  return status >= 500 ? 'retry' : 'home'
}
