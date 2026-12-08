# Relay UI

Web client for the [Relay](../../IdeaProjects/Relay) API. Vite + React + TypeScript, TanStack Query, React Router, Tailwind, openapi-fetch.

```sh
cp .env.example .env.local   # VITE_API_URL: the Relay API
npm install
npm run dev                  # http://localhost:5173
```

The backend must allow this origin: add `http://localhost:5173` to `app.cors.allowed-origins` in Relay's `.env`.

## API types

`src/api/schema.d.ts` is generated from Relay's `docs/api/api.yaml`; never edit it. After the spec changes:

```sh
npm run gen:api
```

It runs through `npx` because openapi-typescript needs TypeScript 5 and this project uses TypeScript 7.

## Auth

`src/api/client.ts` sends the JWT from `sessionStorage` as `Authorization: Bearer` and drops it on any 401. The token is bound to the client IP and has no refresh endpoint, so an IP change means signing in again.
