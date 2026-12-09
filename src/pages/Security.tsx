import { useId, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router'
import { focusRing, heading, SeverityMark, When } from '../components/DashShell'
import WorldMap from '../components/WorldMap'
import { agentOf, ago, CURRENT_HOST, incidents, isAlert, newer, plural, SEVERITIES, splitEvent, stamp, summary, type S } from './dashboardData'

type Host = S['HostDetails']
type Props = { sub?: string; id?: string; hosts: Host[]; events: S['EventLog'][]; onToggle: (id: string) => void }

const BASE = '/dashboard/security'
const rule = `border-b border-gold/30 pb-2 ${heading} text-stone-400`
const columns = 'grid items-start gap-x-12 gap-y-6 xl:grid-cols-2'
const stack = 'flex flex-col gap-6'
const place = (h: Host) => [h.city, h.country].filter(Boolean).join(', ') || 'Unknown location'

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

function HostAction({ host, onToggle }: { host: Host; onToggle: (id: string) => void }) {
  if (host.id === CURRENT_HOST) return <span className="w-24 text-center text-sm text-stone-500">this device</span>
  const banned = host.status === 'banned'
  return (
    <button
      type="button"
      onClick={() => onToggle(host.id)}
      className={`w-24 cursor-pointer border py-1 text-sm transition-colors ${focusRing} ${
        banned ? 'border-stone-600 text-stone-300 hover:border-teal-400 hover:text-teal-400' : 'border-red-400/40 text-red-300 hover:border-red-400'
      }`}
    >
      {banned ? 'Authorize' : 'Ban'}
    </button>
  )
}

const Status = ({ host }: { host: Host }) => (
  <span className={`text-sm ${host.status === 'banned' ? 'text-red-300' : 'text-teal-400'}`}>{host.status}</span>
)

function EventList({ events, hosts, empty }: { events: S['EventLog'][]; hosts: Host[]; empty: string }) {
  return (
    <ul className="@container divide-y divide-stone-800">
      {events.map((e) => {
        const { area, text } = splitEvent(e.description)
        return (
          <li key={e.id}>
            <Link to={`${BASE}/activity/${e.id}`} className={`flex items-baseline gap-3 py-3 transition-colors hover:text-gold @2xl:py-2 ${focusRing}`}>
              <SeverityMark severity={e.severity} />
              <span className="min-w-0 flex-1 @2xl:flex @2xl:items-baseline @2xl:gap-6">
                <span className={`@2xl:min-w-0 @2xl:flex-1 @2xl:truncate ${isAlert(e) ? 'text-orange-200' : ''}`}>{text}</span>
                <span className="block truncate text-sm text-stone-500 @2xl:w-64 @2xl:shrink-0">
                  {area && <span className="tracking-[0.15em] uppercase">{area}</span>}
                  {area && ' · '}
                  <span className="font-mono text-xs">{hosts.find((h) => h.id === e.hostId)?.ipAddress ?? 'unknown host'}</span>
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

function HostList({ hosts, onToggle, empty }: { hosts: Host[]; onToggle: (id: string) => void; empty: string }) {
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
              {place(h)}
              {h.autonomousSystemOrganization && ` · ${h.autonomousSystemOrganization}`}
            </span>
          </Link>
          <Status host={h} />
          <HostAction host={h} onToggle={onToggle} />
        </li>
      ))}
      {hosts.length === 0 && <li className="py-3 text-sm text-stone-500">{empty}</li>}
    </ul>
  )
}

function Verdict({ hosts, events }: Pick<Props, 'hosts' | 'events'>) {
  const s = summary(hosts, events)
  const stats: [string, number][] = [
    ['Trusted', s.stats.trusted],
    ['Banned', s.stats.banned],
    ['Events · 7d', s.stats.events],
    ['Alerts · 7d', s.stats.alerts],
  ]
  return (
    <section className={`border-l-2 pl-5 ${s.tone === 'alert' ? 'border-orange-400' : 'border-teal-500'}`}>
      <h2 className={`text-2xl font-bold italic ${s.tone === 'alert' ? 'text-orange-200' : ''}`}>{s.title}</h2>
      <p className="mt-1 text-stone-400">{s.line}</p>
      <dl className="mt-4 grid grid-cols-4 gap-4">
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

function Incidents({ hosts, events, onToggle }: Omit<Props, 'sub' | 'id'>) {
  const found = incidents(events)
  if (!found.length) return null
  return (
    <section>
      <h2 className={rule}>Incidents this week</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {found.map((i) => {
          const host = hosts.find((h) => h.id === i.hostId)
          const handled = host?.status === 'banned'
          const when = ago(i.first) === ago(i.last) ? ago(i.last) : `${ago(i.first)} to ${ago(i.last)}`
          return (
            <li key={i.key} className={`border p-4 ${handled ? 'border-stone-800' : 'border-orange-400/50'}`}>
              <p className="flex items-baseline gap-3">
                <SeverityMark severity={i.severity} />
                <span className={`flex-1 ${handled ? '' : 'text-orange-200'}`}>
                  {i.count > 1 && `${i.count} × `}
                  {i.text}
                </span>
              </p>
              <p className="mt-1 pl-4.5 text-sm text-stone-500">
                <span className="font-mono text-xs">{host?.ipAddress ?? 'unknown host'}</span>
                {host && ` · ${place(host)}`} · {when}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-4 pl-4.5">
                {handled ? <span className="text-sm text-teal-400">Host banned ✓</span> : host && <HostAction host={host} onToggle={onToggle} />}
                <Link
                  to={`${BASE}/activity?host=${i.hostId}&q=${encodeURIComponent(i.text)}`}
                  className={`ml-auto text-sm text-stone-400 hover:text-gold ${focusRing}`}
                >
                  Inspect {i.count > 1 ? `${i.count} events` : 'event'} →
                </Link>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Devices({ hosts, events, onToggle }: Omit<Props, 'sub' | 'id'>) {
  const order = (h: Host) => (h.id === CURRENT_HOST ? 0 : h.status === 'banned' ? 2 : 1)
  const shown = [...hosts].sort((a, b) => order(a) - order(b) || b.lastSeenAt.localeCompare(a.lastSeenAt))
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
          const latest = events.filter((e) => e.hostId === h.id).sort(newer)[0]
          const current = h.id === CURRENT_HOST
          return (
            <li key={h.id} className={`flex items-center gap-4 border px-4 py-2.5 ${current ? 'border-gold/50' : 'border-stone-800'}`}>
              <Link to={`${BASE}/hosts/${h.id}`} className={`min-w-0 flex-1 hover:text-gold ${focusRing}`}>
                <span className="flex items-baseline gap-3">
                  <span className="min-w-0 truncate">{latest ? agentOf(latest.userAgent) : 'Unknown software'}</span>
                  {h.status === 'banned' && <Status host={h} />}
                  <span className="ml-auto shrink-0 text-sm text-stone-500">{current ? 'active now' : `seen ${ago(h.lastSeenAt)}`}</span>
                </span>
                <span className="block truncate text-sm text-stone-500">
                  {place(h)} · <span className="font-mono text-xs">{h.ipAddress}</span>
                </span>
              </Link>
              <HostAction host={h} onToggle={onToggle} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Overview(props: Omit<Props, 'sub' | 'id'>) {
  return (
    <div className={columns}>
      <div className={stack}>
        <Verdict {...props} />
        <Incidents {...props} />
      </div>
      <div className={stack}>
        <section>
          <h2 className={rule}>Where your account was used</h2>
          <div className="mt-3">
            <WorldMap hosts={props.hosts} current={CURRENT_HOST} hostPath={(id) => `${BASE}/hosts/${id}`} />
          </div>
        </section>
        <Devices {...props} />
      </div>
    </div>
  )
}

function Hosts({ hosts, onToggle }: Pick<Props, 'hosts' | 'onToggle'>) {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const asc = params.get('order') === 'asc'
  const set = (k: string, v: string) => setParams((p) => (v ? p.set(k, v) : p.delete(k), p), { replace: true })
  const shown = hosts
    .filter((h) => !status || h.status === status)
    .sort((a, b) => (asc ? 1 : -1) * a.lastSeenAt.localeCompare(b.lastSeenAt))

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
          {plural(shown.length, 'host')}: every address that registered, signed in or acted on your account. A banned host can no longer sign in.
        </p>
      </div>
      <HostList hosts={shown} onToggle={onToggle} empty="No hosts match." />
    </section>
  )
}

function HostDetail({ host, hosts, events, onToggle }: { host: Host } & Omit<Props, 'sub' | 'id'>) {
  const own = events.filter((e) => e.hostId === host.id).sort(newer)
  const map = host.latitude != null && host.longitude != null
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <Back to={`${BASE}/hosts`} label="Back" />
        <h2 className="min-w-0 flex-1 truncate font-mono text-2xl">{host.ipAddress}</h2>
        <Status host={host} />
        <HostAction host={host} onToggle={onToggle} />
      </div>
      <div className={columns}>
        <div className={stack}>
          <section>
            <h3 className={rule}>Host</h3>
            <Details
              rows={[
                ['Last seen', stamp(host.lastSeenAt)],
                ['Status changed', host.updatedAt ? stamp(host.updatedAt) : 'never'],
                ['Events recorded', own.length],
              ]}
            />
          </section>
          <section>
            <h3 className={rule}>Location</h3>
            <Details
              rows={[
                ['City', host.city],
                ['Country', host.country && `${host.country}${host.countryCode ? ` (${host.countryCode})` : ''}`],
                ['Continent', host.continent],
                ['Time zone', host.timezone],
                [
                  'Coordinates',
                  map && (
                    <a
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
        </div>
        <div className={stack}>
          <section>
            <h3 className={rule}>Network</h3>
            <Details
              rows={[
                ['Provider', host.autonomousSystemOrganization],
                ['AS number', host.autonomousSystemNumber != null && `AS${host.autonomousSystemNumber}`],
              ]}
            />
          </section>
          <section>
            <h3 className={rule}>Events from this host</h3>
            <EventList events={own} hosts={hosts} empty="No events recorded on this host." />
          </section>
        </div>
      </div>
    </>
  )
}

function Activity({ hosts, events }: Pick<Props, 'hosts' | 'events'>) {
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => setParams((p) => (v ? p.set(k, v) : p.delete(k), p), { replace: true })
  const q = get('q').trim().toLowerCase()
  const areas = [...new Set(events.map((e) => splitEvent(e.description).area).filter(Boolean))].sort()
  const shown = events
    .filter((e) => {
      const { area, text } = splitEvent(e.description)
      return (
        (!get('severity') || SEVERITIES.indexOf(e.severity) >= SEVERITIES.indexOf(get('severity') as S['EventLogSeverity'])) &&
        (!get('area') || area === get('area')) &&
        (!get('host') || e.hostId === get('host')) &&
        (!q || text.toLowerCase().includes(q) || e.userAgent.toLowerCase().includes(q))
      )
    })
    .sort((a, b) => (get('order') === 'asc' ? -1 : 1) * newer(a, b))

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <Control label="Search">
          {(id) => (
            <input
              type="search"
              aria-labelledby={id}
              value={get('q')}
              placeholder="Description or user agent"
              onChange={(e) => set('q', e.target.value)}
              className={`w-56 border border-stone-800 bg-transparent px-3 py-1 text-sm caret-gold outline-none placeholder:text-stone-600 hover:border-stone-600 focus:border-gold`}
            />
          )}
        </Control>
        <Choice
          label="Minimum severity"
          value={get('severity')}
          onChange={(v) => set('severity', v)}
          options={[['', 'Any'], ...SEVERITIES.slice(1).map((v): [string, ReactNode] => [v, <><SeverityMark severity={v} /><span className="capitalize">{v}</span></>])]}
        />
        <Pick label="Area" value={get('area')} onChange={(v) => set('area', v)} options={[['', 'All areas'], ...areas.map((a): [string, string] => [a, a.charAt(0).toUpperCase() + a.slice(1)])]} />
        <Pick label="Host" value={get('host')} onChange={(v) => set('host', v)} options={[['', 'All hosts'], ...hosts.map((h): [string, string] => [h.id, h.ipAddress])]} />
        <Order asc={get('order') === 'asc'} onChange={(v) => set('order', v ? 'asc' : '')} />
      </div>
      <p className="mb-2 text-sm text-stone-500">
        {shown.length} of {events.length} events
      </p>
      <EventList events={shown} hosts={hosts} empty="No events match these filters." />
    </section>
  )
}

function LogDetail({ log, hosts, events }: { log: S['EventLog'] } & Pick<Props, 'hosts' | 'events'>) {
  const host = hosts.find((h) => h.id === log.hostId)
  const { area, text } = splitEvent(log.description)
  const hostTime = host?.timezone && stamp(log.createdAt, host.timezone)
  const nearby = events.filter((e) => e.hostId === log.hostId && e.id !== log.id).sort(newer).slice(0, 5)
  return (
    <>
      <div>
        <Back to={`${BASE}/activity`} label="Back" />
        <h2 className={`mt-4 text-2xl ${isAlert(log) ? 'text-orange-200' : ''}`}>{text}</h2>
        <p className="mt-2 flex items-center gap-3 text-sm text-stone-400">
          <SeverityMark severity={log.severity} />
          <span className="tracking-[0.15em] uppercase">{log.severity}</span>
          {area && <span className="border border-stone-700 px-1.5 text-xs tracking-[0.15em] uppercase">{area}</span>}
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
                ['Host time', hostTime && `${hostTime} (${host!.timezone})`],
                ['UTC', <span key="utc" className="font-mono text-sm">{log.createdAt}</span>],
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
            {host ? (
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
                  ['Provider', host.autonomousSystemOrganization],
                ]}
              />
            ) : (
              <p className="py-2.5 text-stone-500">This host is no longer recorded.</p>
            )}
          </section>
          <section>
            <h3 className={rule}>Also from this host</h3>
            <EventList events={nearby} hosts={hosts} empty="No other events from this host." />
          </section>
        </div>
      </div>
    </>
  )
}

export default function Security({ sub, id, hosts, events, onToggle }: Props) {
  let body
  if (!sub) body = <Overview hosts={hosts} events={events} onToggle={onToggle} />
  else if (sub === 'hosts' && !id) body = <Hosts hosts={hosts} onToggle={onToggle} />
  else if (sub === 'activity' && !id) body = <Activity hosts={hosts} events={events} />
  else if (sub === 'hosts') {
    const host = hosts.find((h) => h.id === id)
    body = host ? <HostDetail host={host} hosts={hosts} events={events} onToggle={onToggle} /> : <Missing what="host" back={`${BASE}/hosts`} />
  } else if (sub === 'activity') {
    const log = events.find((e) => e.id === id)
    body = log ? <LogDetail log={log} hosts={hosts} events={events} /> : <Missing what="event" back={`${BASE}/activity`} />
  } else return <Navigate to={BASE} replace />

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold italic">Security</h1>
        <Tabs />
      </div>
      {body}
    </div>
  )
}
