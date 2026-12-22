import type { S } from '../api/types'

export function lastPage(meta?: S['Meta']) {
  const total = meta?.total ?? 0
  const size = Math.max(1, meta?.size ?? 20)
  return Math.max(1, Math.ceil(total / size))
}

export function requestedPage(value: string | null, size = 20) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return 1
  const page = Math.max(1, Math.trunc(numeric) || 1)
  return Math.min(page, Math.floor(2_147_483_647 / size))
}
