import createClient from 'openapi-fetch'
import type { paths } from './schema'

const TOKEN_KEY = 'relay.token'

// sessionStorage, not localStorage: the JWT is bound to the client IP and has no refresh, so it should not outlive the tab.
export const token = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (value: string) => sessionStorage.setItem(TOKEN_KEY, value),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

export const api = createClient<paths>({ baseUrl: import.meta.env.VITE_API_URL })

api.use({
  onRequest({ request }) {
    const jwt = token.get()
    if (jwt) request.headers.set('Authorization', `Bearer ${jwt}`)
    return request
  },
  onResponse({ response }) {
    if (response.status === 401) token.clear()
    return response
  },
})
