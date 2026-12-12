import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router'
import { currentUserIp, currentUserId } from '../api/client'
import { getEventLog, hostsKey, hostsQuery, listEventLogs, updateHostStatus } from '../api/hosts'
import { actionButton } from '../components/actionButton'
import { focusRing, heading, SeverityMark, When } from '../components/DashShell'
import { severityText } from '../components/severity'
import FormError from '../components/FormError'
import WorldMap from '../components/WorldMap'
import { agentOf, ago, plural, splitEvent, stamp, type S } from './dashboardData'
import { currentHost, lastPage, paged, sortedHosts, verdict, type Host } from './securityData'

type Props = { sub?: string; id?: string; log?: string }
type Toggle = (host: Host) => void
type Controls = { current?: string; pendingId?: string; onToggle: Toggle }

const BASE = '/dashboard/security'
const PAGE_SIZE = 20
const rule = `border-b border-gold/30 pb-2 ${heading} text-stone-400`
const columns = 'grid items-start gap-x-12 gap-y-6 xl:grid-cols-2'
const stack = 'flex flex-col gap-6'
const pagerButton = `cursor-pointer border border-stone-800 px-3 py-1 text-sm text-stone-300 transition-colors hover:border-gold hover:text-gold disabled:cursor-default disabled:text-stone-600 disabled:hover:border-stone-800 ${focusRing}`
const place = (h: { city: string | null; country: string | null }) => [h.city, h.country].filter(Boolean).join(', ') || 'Unknown location'

function Tabs() {
  const tab = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 pb-1 transition-colors ${focusRing} ${isActive ? 'border-gold text-gold' : 'border-transparent text-stone-400 hover:text-stone-100'}`
  return (
    <nav aria-label="Security sections" className="mt-4">
      <ul className={`flex gap-6 ${heading}`}>
        <li>
          <NavLink to={BASE} end className={tab}>
            Overview
          </NavLink>
        </li>
        <li>
          <NavLink to={`${BASE}/hosts`} className={tab}>
            Hosts
          </NavLink>
        </li>
        <li>
          <NavLink to={`${BASE}/activity`} className={tab}>
            Activity
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}

function Control({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className={heading}>
        {label}
      </span>
      {children(id)}
    </div>
  )
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: [string, ReactNode][]; onChange: (v: string) => void }) {
  return (
    <Control label={label}>
      {(id) => (
        <div role="group" aria-labelledby={id} className="flex divide-x divide-stone-800 border border-stone-800">
          {options.map(([v, l]) => (
            <button
              key={v}
              type="button"
              aria-pressed={value === v}
              onClick={() => onChange(v)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-1 text-sm transition-colors ${focusRing} ${
                value === v ? 'bg-gold/10 text-gold' : 'text-stone-400 hover:bg-stone-900 hover:text-stone-100'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      )}
    </Control>
  )
}

function Pick({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <Control label={label}>
      {(id) => (
        <select aria-labelledby={id} value={value} onChange={(e) => onChange(e.target.value)} className="select">
          {options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      )}
    </Control>
  )
}

function Order({ asc, onChange }: { asc: boolean; onChange: (asc: boolean) => void }) {
  return (
    <Control label="Order">
      {() => (
        <button
          type="button"
          onClick={() => onChange(!asc)}
          title="Reverse the order"
          className={`flex cursor-pointer items-center gap-2 border border-stone-800 px-3 py-1 text-sm text-stone-300 transition-colors hover:border-gold hover:text-gold ${focusRing}`}
        >
          <span aria-hidden className={`text-gold transition-transform ${asc ? 'rotate-180' : ''}`}>
            ↓
          </span>
          {asc ? 'Oldest first' : 'Newest first'}
        </button>
      )}
    </Control>
  )
}

function HostAction({ host, current, pendingId, onToggle }: { host: Host } & Controls) {
  if (host.id === current) return <span className="w-24 shrink-0 text-center text-sm text-stone-500">this device</span>
  const banned = host.status === 'banned'
  return (
    <button
      type="button"
      disabled={!!pendingId}
      onClick={() => onToggle(host)}
      className={`w-24 shrink-0 cursor-pointer border py-1 text-sm transition-colors disabled:cursor-wait disabled:opacity-60 ${focusRing} ${
        banned ? 'border-stone-600 text-stone-300 hover:border-teal-400 hover:text-teal-400' : 'border-red-400/40 text-red-300 hover:border-red-400'
      }`}
    >
      {pendingId === host.id ? 'Saving…' : banned ? 'Authorize' : 'Ban'}
    </button>
  )
}

const Status = ({ host }: { host: Host }) => (
  <span className={`text-sm ${host.status === 'banned' ? 'text-red-300' : 'text-teal-400'}`}>{host.status}</span>
)

function EventList({ events, host, base, empty }: { events: S['EventLog'][]; host?: Host; base: string; empty: string }) {
  return (
    <ul className="@container divide-y divide-stone-800">
      {events.map((e) => {
        const { area, text } = splitEvent(e.description)
        return (
          <li key={e.id}>
            <Link to={`${base}/${e.id}`} className={`flex items-baseline gap-3 py-3 transition-colors hover:text-gold @2xl:py-2 ${focusRing}`}>
              <SeverityMark severity={e.severity} />
              <span className="min-w-0 flex-1 @2xl:flex @2xl:items-baseline @2xl:gap-6">
                <span className={`@2xl:min-w-0 @2xl:flex-1 @2xl:truncate ${severityText[e.severity]}`}>
                  {area && <span className="tracking-[0.15em] text-stone-500 uppercase">[{area}]: </span>}
                  {text}
                </span>
                <span className="block truncate text-sm text-stone-500 @2xl:w-64 @2xl:shrink-0">
                  <span className="font-mono text-xs">{host?.ipAddress ?? 'unknown host'}</span>
                </span>
              </span>
              <When iso={e.createdAt} className="@2xl:w-28 @2xl:text-right" />
            </Link>
          </li>
        )
      })}
      {events.length === 0 && <li className="py-3 text-sm text-stone-500">{empty}</li>}
    </ul>
  )
}

function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-stone-800">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-6 py-2">
          <dt className="shrink-0 text-stone-500">{k}</dt>
          <dd className="min-w-0 text-right break-words">{v == null || v === false || v === '' ? <span className="text-stone-600">unknown</span> : v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Back({ to, label }: { to: string; label: string }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return (
    <Link
      to={to}
      onClick={(e) => {
        if (key === 'default') return
        e.preventDefault()
        navigate(-1)
      }}
      className={`text-stone-400 hover:text-gold ${focusRing}`}
    >
      ← {label}
    </Link>
  )
}

const Missing = ({ what, back }: { what: string; back: string }) => (
  <p className="text-stone-400">
    This {what} does not exist or is recorded on another account.{' '}
    <Link to={back} className={`text-gold hover:underline ${focusRing}`}>
      Go back
    </Link>
  </p>
)

const NoHosts = () => (
  <p className="text-stone-400">
    No hosts are recorded on your account yet.{' '}
    <Link to={BASE} className={`text-gold hover:underline ${focusRing}`}>
      Back to overview
    </Link>
  </p>
)

function HostList({ hosts, empty, ...controls }: { hosts: Host[]; empty: string } & Controls) {
  return (
    <ul className="@container divide-y divide-stone-800">
      {hosts.map((h) => (
        <li key={h.id} className="flex items-center gap-3 py-3 @2xl:py-2">
          <Link to={`${BASE}/hosts/${h.id}`} className={`min-w-0 flex-1 hover:text-gold @2xl:flex @2xl:items-baseline @2xl:gap-6 ${focusRing}`}>
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 @2xl:contents">
              <span className="font-mono text-sm @2xl:w-36 @2xl:shrink-0">{h.ipAddress}</span>
              <span className="text-sm whitespace-nowrap text-stone-500 @2xl:order-last @2xl:w-32 @2xl:shrink-0 @2xl:text-right">seen {ago(h.lastSeenAt)}</span>
            </span>
            <span className="block truncate text-sm text-stone-500 @2xl:min-w-0 @2xl:flex-1">
              {h.status === 'banned' ? 'Banned from signing in' : 'Authorized device'}
            </span>
          </Link>
          <Status host={h} />
          <HostAction host={h} {...controls} />
        </li>
      ))}
      {hosts.length === 0 && <li className="py-3 text-sm text-stone-500">{empty}</li>}
    </ul>
  )
}

function Verdict({ hosts }: { hosts: Host[] }) {
  const s = verdict(hosts)
  const stats: [string, number][] = [
    ['Trusted', s.stats.trusted],
    ['Banned', s.stats.banned],
    ['Hosts', s.stats.total],
  ]
  return (
    <section className="border-l-2 border-teal-500 pl-5">
      <h2 className="text-2xl font-bold italic">{s.title}</h2>
      <p className="mt-1 text-stone-400">{s.line}</p>
      <dl className="mt-4 grid grid-cols-3 gap-4">
        {stats.map(([k, v]) => (
          <div key={k} className="flex flex-col-reverse">
            <dt className="font-title text-xs tracking-[0.1em] whitespace-nowrap text-stone-500 uppercase">{k}</dt>
            <dd className="text-2xl">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Devices({ hosts, ...controls }: { hosts: Host[] } & Controls) {
  const order = (h: Host) => (h.id === controls.current ? 0 : h.status === 'banned' ? 2 : 1)
  const shown = sortedHosts(hosts).sort((a, b) => order(a) - order(b))
  return (
    <section>
      <h2 className={`flex justify-between ${rule}`}>
        Your devices
        <Link to={`${BASE}/hosts`} className={`hover:text-gold ${focusRing}`}>
          All hosts →
        </Link>
      </h2>
      <ul className="mt-3 flex flex-col gap-2">
        {shown.map((h) => {
          const current = h.id === controls.current
          return (
            <li key={h.id} className={`flex items-center gap-4 border px-4 py-2.5 ${current ? 'border-gold/50' : 'border-stone-800'}`}>
              <Link to={`${BASE}/hosts/${h.id}`} className={`min-w-0 flex-1 hover:text-gold ${focusRing}`}>
                <span className="flex items-baseline gap-3">
                  <span className="min-w-0 truncate font-mono text-sm">{h.ipAddress}</span>
                  {h.status === 'banned' && <Status host={h} />}
                  <span className="ml-auto shrink-0 text-sm text-stone-500">{current ? 'active now' : `seen ${ago(h.lastSeenAt)}`}</span>
                </span>
                <span className="block truncate text-sm text-stone-500">{h.status === 'banned' ? 'Banned from signing in' : 'Authorized device'}</span>
              </Link>
              <HostAction host={h} {...controls} />
            </li>
          )
        })}
        {shown.length === 0 && <li className="py-3 text-sm text-stone-500">No hosts recorded yet.</li>}
      </ul>
    </section>
  )
}

function Banned({ hosts, ...controls }: { hosts: Host[] } & Controls) {
  const banned = sortedHosts(hosts).filter((h) => h.status === 'banned')
  return (
    <section>
      <h2 className={rule}>Banned hosts</h2>
      {banned.length ? (
        <ul className="mt-3 divide-y divide-stone-800">
          {banned.map((h) => (
            <li key={h.id} className="flex items-center gap-3 py-2">
              <Link to={`${BASE}/hosts/${h.id}`} className={`min-w-0 flex-1 truncate font-mono text-sm hover:text-gold ${focusRing}`}>
                {h.ipAddress}
              </Link>
              <span className="text-sm whitespace-nowrap text-stone-500">banned {ago(h.updatedAt ?? h.lastSeenAt)}</span>
              <HostAction host={h} {...controls} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-stone-500">No banned hosts. Every address that reached your account can still sign in.</p>
      )}
    </section>
  )
}

function HowItWorks() {
  return (
    <section>
      <h2 className={rule}>How this works</h2>
      <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-sm text-stone-400 marker:text-gold">
        <li>A host is recorded whenever an address registers, signs in or acts on your account.</li>
        <li>A banned host cannot sign in or request an unlock link.</li>
        <li>Open a host's activity to see what it did; each event carries its location, network and client.</li>
        <li>Reading a host's log is itself recorded on this device.</li>
      </ul>
    </section>
  )
}

function Overview({ hosts, ...controls }: { hosts: Host[] } & Controls) {
  return (
    <div className={columns}>
      <div className={stack}>
        <Verdict hosts={hosts} />
        <Devices hosts={hosts} {...controls} />
      </div>
      <div className={stack}>
        <Banned hosts={hosts} {...controls} />
        <HowItWorks />
      </div>
    </div>
  )
}

function Pager({ page, pages, onGo, label }: { page: number; pages: number; onGo: (page: number) => void; label: string }) {
  if (pages <= 1) return null
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-center gap-4">
      <button type="button" disabled={page <= 1} onClick={() => onGo(page - 1)} className={pagerButton}>
        ← Previous
      </button>
      <span className="text-sm text-stone-500">
        Page {page} of {pages}
      </span>
      <button type="button" disabled={page >= pages} onClick={() => onGo(page + 1)} className={pagerButton}>
        Next →
      </button>
    </nav>
  )
}

function Hosts({ hosts, total, ...controls }: { hosts: Host[]; total: number } & Controls) {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const asc = params.get('order') === 'asc'
  const set = (k: string, v: string) =>
    setParams(
      (p) => {
        if (v) p.set(k, v)
        else p.delete(k)
        p.delete('page')
        return p
      },
      { replace: true },
    )
  const shown = sortedHosts(
    hosts.filter((h) => !status || h.status === status),
    asc,
  )
  const list = paged(shown, Math.trunc(Number(params.get('page'))) || 1, PAGE_SIZE)
  const go = (n: number) =>
    setParams(
      (p) => {
        if (n > 1) p.set('page', String(n))
        else p.delete('page')
        return p
      },
      { replace: true },
    )

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end gap-x-8 gap-y-4">
        <Choice
          label="Status"
          value={status}
          onChange={(v) => set('status', v)}
          options={[
            ['', 'All'],
            ['authorized', 'Authorized'],
            ['banned', 'Banned'],
          ]}
        />
        <Order asc={asc} onChange={(v) => set('order', v ? 'asc' : '')} />
        <p className="max-w-md text-sm text-stone-500 xl:ml-auto xl:text-right">
          {plural(shown.length, 'host')} shown{total > hosts.length && ` of ${total} recorded`}: every address that registered, signed in or acted on your account. A
          banned host can no longer sign in.
        </p>
      </div>
      <HostList hosts={list.items} empty="No hosts match." {...controls} />
      <Pager page={list.page} pages={list.pages} onGo={go} label="Host pages" />
    </section>
  )
}

function HostDetail({ host, ...controls }: { host: Host } & Controls) {
  const userId = currentUserId()
  const logs = useQuery({
    queryKey: ['logs', userId, host.id, 'desc', 1, 5],
    queryFn: () => listEventLogs(userId!, host.id, { size: 5 }),
    enabled: !!userId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <Back to={`${BASE}/hosts`} label="Back" />
        <h2 className="min-w-0 flex-1 truncate font-mono text-2xl">{host.ipAddress}</h2>
        <Status host={host} />
        <HostAction host={host} {...controls} />
      </div>
      <div className={columns}>
        <div className={stack}>
          <section>
            <h3 className={rule}>Host</h3>
            <Details
              rows={[
                ['Last seen', stamp(host.lastSeenAt)],
                ['Status changed', host.updatedAt ? stamp(host.updatedAt) : 'never'],
                ['Events recorded', logs.data?.meta.total ?? '—'],
              ]}
            />
            <p className="mt-3 text-sm leading-relaxed text-stone-500">
              Locations and network details are recorded with each event. Open one from this host to see where it came from.
            </p>
          </section>
        </div>
        <div className={stack}>
          <section>
            <h2 className={`flex justify-between ${rule}`}>
              Recent activity
              <Link to={`${BASE}/activity/${host.id}`} className={`hover:text-gold ${focusRing}`}>
                All activity →
              </Link>
            </h2>
            {logs.isPending ? (
              <p className="mt-3 text-sm text-stone-500">Loading events…</p>
            ) : logs.isError ? (
              <div className="mt-2">
                <FormError message={logs.error.message} compact />
                <button type="button" onClick={() => logs.refetch()} className={`mt-3 ${actionButton}`}>
                  Try again
                </button>
              </div>
            ) : (
              <EventList events={logs.data.data} host={host} base={`${BASE}/activity/${host.id}`} empty="No events recorded on this host yet." />
            )}
          </section>
        </div>
      </div>
    </>
  )
}

function Activity({ host, hosts, current }: { host: Host; hosts: Host[]; current?: string }) {
  const userId = currentUserId()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1)
  const asc = params.get('order') === 'asc'
  const logs = useQuery({
    queryKey: ['logs', userId, host.id, asc ? 'asc' : 'desc', page],
    queryFn: () => listEventLogs(userId!, host.id, { order: asc ? 'asc' : 'desc', page, size: PAGE_SIZE }),
    enabled: !!userId,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const pages = lastPage(logs.data?.meta)
  const go = (n: number) =>
    setParams(
      (p) => {
        if (n > 1) p.set('page', String(n))
        else p.delete('page')
        return p
      },
      { replace: true },
    )
  const options = sortedHosts(hosts).map((h): [string, string] => [
    h.id,
    `${h.ipAddress}${h.id === current ? ' · this device' : ''}${h.status === 'banned' ? ' · banned' : ''}`,
  ])

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end gap-x-8 gap-y-4">
        <Pick label="Host" value={host.id} onChange={(v) => navigate(`${BASE}/activity/${v}${asc ? '?order=asc' : ''}`, { replace: true })} options={options} />
        <Order asc={asc} onChange={(v) => setParams((p) => (v ? p.set('order', 'asc') : p.delete('order'), p.delete('page'), p), { replace: true })} />
        <p className="max-w-md text-sm text-stone-500 xl:ml-auto xl:text-right">
          Every event recorded on <span className="font-mono text-xs text-stone-400">{host.ipAddress}</span>. Reading this log also records an event on this device.
        </p>
      </div>
      <p className="mb-2 text-sm text-stone-500">
        {logs.data ? `${plural(logs.data.meta.total, 'event')} · page ${page} of ${pages}` : logs.isError ? '' : 'Loading events…'}
      </p>
      {logs.isError ? (
        <div>
          <FormError message={logs.error.message} compact />
          <button type="button" onClick={() => logs.refetch()} className={`mt-3 ${actionButton}`}>
            Try again
          </button>
        </div>
      ) : (
        <EventList events={logs.data?.data ?? []} host={host} base={`${BASE}/activity/${host.id}`} empty="No events recorded on this host yet." />
      )}
      <Pager page={page} pages={pages} onGo={go} label="Event log pages" />
    </section>
  )
}

function LogDetail({ hostId, logId, current }: { hostId: string; logId: string; current?: string }) {
  const userId = currentUserId()
  const query = useQuery({
    queryKey: ['log', userId, hostId, logId],
    queryFn: () => getEventLog(userId!, hostId, logId),
    enabled: !!userId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  if (query.isPending) return <p className="text-stone-500">Loading event…</p>

  if (query.isError || !query.data)
    return (
      <div className="max-w-xl">
        <Back to={`${BASE}/activity/${hostId}`} label="Back to activity" />
        <div className="mt-4 border border-red-400/25 bg-stone-950/60 p-5">
          <FormError message={query.error?.message ?? 'Could not load this event. Try again.'} compact focus />
          <button type="button" onClick={() => query.refetch()} className={`mt-3 ${actionButton}`}>
            Try again
          </button>
        </div>
      </div>
    )

  const log = query.data
  const host = log.host
  const { area, text } = splitEvent(log.description)
  const hostTime = host.timezone && stamp(log.createdAt, host.timezone)
  const map = host.latitude != null && host.longitude != null

  return (
    <>
      <div>
        <Back to={`${BASE}/activity/${host.id}`} label="Back to activity" />
        <h2 className={`mt-4 text-2xl ${severityText[log.severity]}`}>
          {area && <span className="tracking-[0.15em] text-stone-500 uppercase">[{area}]: </span>}
          {text}
        </h2>
        <p className="mt-2 flex items-center gap-3 text-sm text-stone-400">
          <SeverityMark severity={log.severity} />
          <span className={`tracking-[0.15em] uppercase ${severityText[log.severity]}`}>{log.severity}</span>
          <When iso={log.createdAt} />
        </p>
      </div>
      <div className={columns}>
        <div className={stack}>
          <section>
            <h3 className={rule}>When</h3>
            <Details
              rows={[
                ['Your time', stamp(log.createdAt)],
                ['Host time', hostTime && `${hostTime} (${host.timezone})`],
                [
                  'UTC',
                  <span key="utc" className="font-mono text-sm">
                    {log.createdAt}
                  </span>,
                ],
              ]}
            />
          </section>
          <section>
            <h3 className={rule}>Client</h3>
            <Details rows={[['Software', agentOf(log.userAgent)]]} />
            <p className="mt-1 font-mono text-xs leading-relaxed break-all text-stone-400">{log.userAgent}</p>
          </section>
          <p className="font-mono text-xs text-stone-600">event {log.id}</p>
        </div>
        <div className={stack}>
          <section>
            <h3 className={rule}>Host</h3>
            <Details
              rows={[
                [
                  'Address',
                  <Link key="ip" to={`${BASE}/hosts/${host.id}`} className={`font-mono text-sm text-gold hover:underline ${focusRing}`}>
                    {host.ipAddress}
                  </Link>,
                ],
                ['Status', <Status key="status" host={host} />],
                ['Location', place(host)],
                ['Country', host.country && `${host.country}${host.countryCode ? ` (${host.countryCode})` : ''}`],
                [
                  'Coordinates',
                  map && (
                    <a
                      key="coords"
                      href={`https://www.openstreetmap.org/?mlat=${host.latitude}&mlon=${host.longitude}#map=9/${host.latitude}/${host.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className={`text-gold hover:underline ${focusRing}`}
                    >
                      {host.latitude}, {host.longitude}
                      {host.accuracyRadius != null && ` ± ${host.accuracyRadius} km`}
                    </a>
                  ),
                ],
              ]}
            />
          </section>
          <section>
            <h3 className={rule}>Network</h3>
            <Details
              rows={[
                ['Continent', host.continent],
                ['Time zone', host.timezone],
                ['Provider', host.autonomousSystemOrganization],
                ['AS number', host.autonomousSystemNumber != null && `AS${host.autonomousSystemNumber}`],
              ]}
            />
          </section>
        </div>
      </div>
      {map && (
        <section>
          <h3 className={rule}>Where this host was</h3>
          <div className="mt-3">
            <WorldMap hosts={[host]} current={current ?? ''} hostPath={(id) => `${BASE}/hosts/${id}`} />
          </div>
        </section>
      )}
    </>
  )
}

export default function Security({ sub, id, log }: Props) {
  const userId = currentUserId()
  const queryClient = useQueryClient()
  const hosts = useQuery(hostsQuery(userId))
  const toggle = useMutation({
    mutationFn: ({ host, status }: { host: Host; status: S['HostStatus'] }) => updateHostStatus(userId!, host.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hostsKey(userId) })
      queryClient.invalidateQueries({ queryKey: ['logs', userId] })
      queryClient.invalidateQueries({ queryKey: ['log', userId] })
    },
  })
  const onToggle: Toggle = (host) => toggle.mutate({ host, status: host.status === 'banned' ? 'authorized' : 'banned' })
  const pendingId = toggle.isPending ? toggle.variables?.host.id : undefined
  const list = hosts.data?.data ?? []
  const current = currentHost(list, currentUserIp())
  const shared = { hosts: list, current: current?.id, pendingId, onToggle }

  let body: ReactNode
  if (!userId) body = <p className="text-stone-400">Sign in again to view your security settings.</p>
  else if (hosts.isPending) body = <p className="text-stone-500">Loading your hosts…</p>
  else if (hosts.isError)
    body = (
      <div className="max-w-xl border border-red-400/25 bg-stone-950/60 p-5">
        <FormError message={hosts.error.message} compact focus />
        <button type="button" onClick={() => hosts.refetch()} className={`mt-3 ${actionButton}`}>
          Try again
        </button>
      </div>
    )
  else if (!sub) body = <Overview {...shared} />
  else if (sub === 'hosts' && !id) body = <Hosts {...shared} total={hosts.data.meta.total} />
  else if (sub === 'activity' && !id) {
    body = current ? <Activity key={current.id} host={current} hosts={list} current={current.id} /> : <NoHosts />
  } else if (sub === 'activity' && !log) {
    const host = list.find((h) => h.id === id)
    body = host ? <Activity key={host.id} host={host} hosts={list} current={current?.id} /> : <Missing what="host" back={`${BASE}/hosts`} />
  } else if (sub === 'activity' && id && log) body = <LogDetail hostId={id} logId={log} current={current?.id} />
  else if (sub === 'hosts' && id) {
    const host = list.find((h) => h.id === id)
    body = host ? <HostDetail host={host} {...shared} /> : <Missing what="host" back={`${BASE}/hosts`} />
  } else return <Navigate to={BASE} replace />

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold italic">Security</h1>
        <Tabs />
      </div>
      {toggle.isError && <FormError message={toggle.error.message} compact />}
      {body}
    </div>
  )
}
