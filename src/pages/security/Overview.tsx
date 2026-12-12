import { Link } from 'react-router'
import { focusRing } from '../../components/DashShell'
import { ago } from '../format'
import { sortedHosts, verdict, type Host } from '../securityData'
import { HostAction, Status } from './HostList'
import { BASE, columns, rule, stack, type Controls } from './parts'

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
              <Link to={`${BASE}/hosts/${h.id}`} className={`flex min-w-0 flex-1 items-center gap-4 hover:text-gold ${focusRing}`}>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-3">
                    <span className="min-w-0 truncate font-mono text-sm">{h.ipAddress}</span>
                    {h.status === 'banned' && <Status host={h} />}
                  </span>
                  <span className="block truncate text-sm text-stone-500">{h.status === 'banned' ? 'Banned from signing in' : 'Authorized device'}</span>
                </span>
                <span className="shrink-0 text-sm text-stone-500">{current ? 'active now' : `seen ${ago(h.lastSeenAt)}`}</span>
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

export default function Overview({ hosts, ...controls }: { hosts: Host[] } & Controls) {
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
