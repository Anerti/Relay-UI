import { Navigate, Outlet } from 'react-router'
import { decode, token } from '../api/client'

const expired = (jwt: string) => {
  const claims = decode(jwt)
  return !claims || typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()
}

export default function RequireAuth() {
  const jwt = token.get()
  if (jwt && !expired(jwt)) return <Outlet />
  if (jwt) token.clear()
  return <Navigate to="/login" replace />
}
