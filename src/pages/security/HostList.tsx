import { Link } from 'react-router'
import { focusRing } from '../../components/DashShell'
import { ago } from '../format'
import type { Host } from '../securityData'
import { BASE, type Controls } from './parts'

export const Status = ({ host }: { host: Host }) => (
  <span className={`text-sm ${host.status === 'banned' ? 'text-red-300' : 'text-teal-400'}`}>{host.status}</span>
)

export function HostAction({ host, current, pendingId, onToggle }: { host: Host } & Controls) {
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

export default function HostList({ hosts, empty, ...controls }: { hosts: Host[]; empty: string } & Controls) {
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
