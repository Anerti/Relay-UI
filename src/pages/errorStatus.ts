import { isRouteErrorResponse } from 'react-router'

export type ErrorStatus = { code: number; data?: unknown; client: boolean }

export function errorStatus(error: unknown): ErrorStatus {
  if (isRouteErrorResponse(error)) return { code: error.status, data: error.data, client: false }
  return { code: 500, client: true }
}
