# AGENTS.md

Relay-UI is the web client for the Relay API (`../../IdeaProjects/Relay`, a Spring Boot app with its own `AGENTS.md`). The auth pages are connected to the API: landing, registration, sign-in, emailed-link confirmation and the route guard, plus the wildcard 404 and the root error page. The dashboard messages, AI conversations and users still run on mock data from `src/pages/dashboardData.ts`; the profile and the security view (hosts, host status, per-host event logs and event details) are wired to the API.

## Stack

- Vite 8, React 19, TypeScript 7 (`tsc -b`, strict unused checks, `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- React Router 8 (`createBrowserRouter` in `src/main.tsx`), TanStack Query 5 (`useMutation` for forms, `useQuery` for `/syn`)
- openapi-fetch 0.17, typed by `src/api/schema.d.ts`, which is generated from Relay's `docs/api/api.yaml`
- Tailwind CSS 4 through `@tailwindcss/vite`. The theme lives in `src/index.css` `@theme`, and there is no `tailwind.config`
- Vitest 5 (Node environment, no jsdom), oxlint (`.oxlintrc.json`: `react/rules-of-hooks` is an error, `react/only-export-components` a warning)

## Commands

```sh
npm run dev       # http://localhost:5173, needs VITE_API_URL in .env.local
npm run test      # vitest run
npm run lint      # oxlint
npm run build     # tsc -b (src and test) + vite build
npm run gen:api   # regenerate src/api/schema.d.ts from ../../IdeaProjects/Relay/docs/api/api.yaml
```

Run test, lint and build before calling a change done. The build type-checks `test/` too.

## Configuration

`.env.local` (gitignored, copied from `.env.example`) holds `VITE_API_URL`, the Relay base URL (`http://localhost:8080` locally). The backend only answers this origin when `http://localhost:5173` is listed in `app.cors.allowed-origins` in Relay's `.env`. If it isn't, the header badge shows "system offline". Never edit the backend `.env` or restart the backend without asking. It runs from IntelliJ.

## Layout (`src`)

| Path | Holds |
|---|---|
| `main.tsx` | Router and `QueryClient`. Routes: `/`, `/register`, `/login`, `/verify/:flow/:token`, `/dashboard/:view?/:sub?/:id?/:log?` behind `RequireAuth`, and `*` for the 404, all under a root `errorElement` (`RouteError`) |
| `api/client.ts` | The openapi-fetch `api` client, the `token` store (`sessionStorage` key `relay.token`), `decode`/`currentUserId`/`currentUserRole` for the JWT claims, and `unreachable`. Middleware sends `Authorization: Bearer` and clears the token on any 401 except a wrong current password on `/auth/change-email` and `/auth/change-password` (401 body `Invalid credentials`), which keeps the session |
| `api/auth.ts` | `signIn`, `register`, `resendLink`, `unlockAccount`, `changeEmail`, `changePassword` and `confirm(flow, code)` for the four emailed-link flows (`FLOWS`, `isFlow`) |
| `api/users.ts` | `getUser`, `updateUser` and `deleteAccount`, the profile's calls |
| `api/hosts.ts` | `listHosts`, `updateHostStatus`, `listEventLogs` and `getEventLog`, the security view's calls, plus `hostsQuery`/`hostsKey`: the shared query for the account's hosts (`size=100`, newest first), reused by the dashboard badge, and the `logsKey`/`logKey` prefixes with `hostLogsKey`/`hostLogKey` for the event log queries |
| `api/types.ts` | `S`, the schema shorthand (`components['schemas']`), so pages and components do not import types from the mock data module |
| `api/schema.d.ts` | Generated. Never edit it by hand |
| `components/` | Shared UI: `SiteHeader` (wordmark, `ApiStatus`), `AuthLayout` (statue, header, borders), `LaurelAction`, `ErrorActions`, `Field`, `FormError`, `ResendLink`, `Sent`, `Laurel`, `GreekBorder`/`Meander` + `useMeanderLamp`, `StatueField` (canvas dot statue) + `athenaPoses`, `RequireAuth`, `DashShell` (dashboard nav plus shared bits: `focusRing`, `heading`, `Avatar`, `AiTag`, `SeverityMark`, `When`, `Composer`), `severity.ts` (the mark and text classes per severity), `WorldMap` + `worldLand` |
| `pages/` | Route components (`Landing`, `Register`, `Login`, `Verify`, `Dashboard`, `Security`, `Users`, `Profile`) and the error page (`ErrorPage` with `RouteError`), plus their pure logic modules: `registerRules.ts` (client validation mirroring the backend, including the shared `validateIdentity`), `clearOnEdit.ts`, `dashboardData.ts` (the mock data typed from the schema), `format.ts` (`ago`, `stamp`, `dayLabel`, `agentOf`, `initials`, `plural`, `splitEvent`, `newer`), `securityData.ts` (the current host from the token's address, hosts sorted by last seen, the security verdict, last page), `errorCopy.ts` (copy and action for a status), `errorStatus.ts` (a route error response or a client failure). `profile/` holds the profile page's cards and their shared shell: `ProfileCard`, `ProfileButton`, `DetailsCard`, `EmailCard`, `PasswordCard`, `DeleteCard`, `LeaveDialog`, `IdentityHeader`, `ProfileSkeleton`, plus `dates` and `types`. `security/` holds the security view's parts: `parts.tsx` (shared controls, pager, details, back and fallback blocks), `Tabs`, `EventList`, `HostList`, `Overview`, `Hosts`, `HostDetail`, `Activity` and `LogDetail` |
| `assets/` | Athena statue poses (`athena*.webp`), fonts (`greek-freak.ttf`, `diamond-mask.ttf`) |
| `index.css` | Fonts, `@theme` tokens, and the meander, laurel and `.select` styles |
| `test/` | Vitest suites, one per module (`auth`, `users`, `hosts`, `client`, `registerRules`, `profileSections`, `dashboardData`, `format`, `securityData`, `requireAuth`, `clearOnEdit`, `emailRule`, `errorCopy`, `errorStatus`) |

## Conventions

- **Code style**: no semicolons, single quotes, 2-space indent, function components with a default export, `type` aliases for props. No comments in code. Match neighbouring files rather than adding a formatter's style.
- **API calls** live in `src/api/<area>.ts`, never in components. Type bodies from `components['schemas'][...]`. Normalize like the backend validator: trim names and usernames, trim and lower-case emails, and send passwords as typed. Wrap calls with `.catch(unreachable)` ("Cannot reach the server. Try again."). On failure, throw `error?.message || fallback`, so the backend's wording always wins and an empty-body error still shows something. The status-specific fallbacks are sign-in 401 → "Wrong username, email or password." and confirm 401 → "This link is invalid or has expired." (the confirm 401 overrides the server text). The profile calls add "Could not request an email change. Try again." (email 401 keeps the session when the body says `Invalid credentials`), "Could not change your password. Try again." (same), "Could not load your profile. Try again.", "Could not update your profile. Try again." and "Could not delete your account. Try again." The security calls add "Could not load your hosts. Try again.", "Could not update this host. Try again.", "Could not load the event logs. Try again." and "Could not load this event. Try again." For endpoints chosen at runtime, use a `switch` with one literal `api.POST('/path/{token}', ...)` per case so openapi-fetch keeps the types.
- **Error text belongs to the backend.** Show `error.message` verbatim. A request to change an error means changing its presentation, not its text, unless copy changes are asked for.
- **Forms**: `useMutation` with `noValidate` and client validation shown after the first submit (`tried`), which then focuses the first invalid field. The submit button is disabled while pending and gets an "…ing…" label. The success view comes from `isSuccess` (`Sent` for emailed-link flows). Submit errors render through `FormError` (a persistent `role="alert"` box). Editing a field resets the mutation error (`clearOnEdit`, or `reset()` in the field's `onChange`). `Verify.tsx` still uses a plain red alert line.
- **Auth**: the API never returns a JWT from `POST /auth/register` or `POST /auth/login` (both answer 202 and email a link). The token only comes from `POST /auth/mfa/confirm/{register|login}/{token}` on the `/verify/:flow/:token` page. That page POSTs on the Confirm click, never on mount, because mail scanners prefetch links and tokens work once. Then it navigates to `/dashboard` with `replace`. The JWT is IP-bound with a 1h TTL and no refresh, so it stays in `sessionStorage`, one tab at a time. `RequireAuth` decodes `exp` and clears expired or malformed tokens. Emailed-link flows are `register`, `login`, `unlock-account` and `change-email`. The backend emails `<app.frontend-url>/verify/<flow>/<token>`.
- **API types**: run `npm run gen:api` after any backend spec change, and mention any unrelated drift it brings in. It runs openapi-typescript through `npx` because that tool needs TypeScript 5. During a review, generate to `$TMPDIR` and diff instead of regenerating in place.
- **AI output is untrusted text**: render it as React text, never through `dangerouslySetInnerHTML` or markdown that loads content. Label it with `AiTag`.
- **Look**: a dark stone palette (`bg-stone-950`, `text-stone-100`/`400`/`500`) with `gold` accents. Titles use `font-title` (Greek Freak), body text uses `font-serif` (Gentium Book Plus 400 and 700 italic), and password fields use Diamond Mask bullets. Focus rings are `outline-teal-500` (`focusRing` in `DashShell`), errors are `text-red-300`, and "online" is `text-online`. Event severity uses the `severity-*` tokens in `index.css`: info is a stone outline, low green, medium yellow mixed with gold, high orange mixed with gold, critical red; `components/severity.ts` maps them to the mark and text classes. Animate only under `motion-safe:` or a `prefers-reduced-motion` check. Mark decorative elements `aria-hidden`. Every page has the Greek border on top and the meander at the bottom.
- **Dashboard**: the view comes from the URL (`/dashboard/{ai|users|security|profile}/...`, and the open DM from `?dm=`). Unknown views redirect. State is held in `useState` and seeded from `dashboardData.ts`, except security: it queries `api/hosts.ts` with the shared `hostsQuery` (the dashboard badge counts banned hosts from the same cache). A user's details open at `/users/:userId` (from the cached list page, else `GET /users/{userId}`). Security routes are `/security/hosts`, `/security/hosts/:hostId`, `/security/activity`, `/security/activity/:hostId` and `/security/activity/:hostId/:logId`. The host list has no GeoIP (only `EventLogDetails.host` does), so the account-wide map and incidents of the old mock are gone; location and network render on a log's detail page, including a single-host `WorldMap`. Hosts are paged client-side, 20 per page, over the 100 fetched. The current host is the one whose `ipAddress` matches the JWT's `ip_address` claim, because the token is IP-bound; its ban button is hidden because the API rejects it (422). When no host matches, the activity tab opens the newest `lastSeenAt` host as a default, but that host is not treated as the current one: it keeps its ban button and is not labelled "this device". A ban/authorize invalidates the host queries and the `['logs', userId]` prefix; log page size is 20 and the API logs a `[HOST]: Event logs read` event on the caller's host for every log list, which the UI states. AI replies are `MOCK_AI_REPLY` after `THINK_MS`. "Message" on a user opens `?dm=<id>` for any listed user: the name comes from the users query cache (`cachedUser`), and the thread stays mock until messages are wired. When wiring another dashboard view to the API, replace its mock data with a query in `src/api/` and keep the schema types the mock already uses.

## Tests

- No DOM environment. Test logic in pure modules (`registerRules`, `dashboardData`, `format`, `securityData`, `clearOnEdit`, `errorCopy`, `errorStatus`). Components without hooks can be called as functions (`(RequireAuth() as ReactElement).type`). Logic in a page that uses hooks gets extracted into a pure helper next to the page before it is tested. Don't add jsdom, happy-dom or Testing Library without asking.
- API tests stub `fetch` with `vi.fn<(req: Request) => Promise<Response>>()`, call `vi.stubEnv('VITE_API_URL', 'http://api.test')` before the dynamic import of the module, and use a Map-backed `sessionStorage` stub that is cleared in `beforeEach`. Assert `req.method`, `req.url`, `await req.json()`, the stored token, and every error path: the server message, an empty body, and a network failure.
- Verify against a running backend only with invalid input or fake tokens. Real sign-ups create accounts and send email.

## Git

One branch per feature. Commit only when asked, with a short conventional subject (`feat: …`, `style: …`, `refactor: …`), and never push. Before committing, check `git status` in both this repo and Relay: a change that depends on backend files has to land in both.
