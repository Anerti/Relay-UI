import { Navigate, Outlet } from 'react-router'
import { token } from '../api/client'

const expired = (jwt: string) => {
  try {
    const { exp } = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof exp !== 'number' || exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export default function RequireAuth() {
  const jwt = token.get()
  if (jwt && !expired(jwt)) return <Outlet />
  if (jwt) token.clear()
  return <Navigate to="/login" replace />
}
