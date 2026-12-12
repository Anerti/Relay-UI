import { Link } from 'react-router'
import type { S } from '../../api/types'
import { focusRing, SeverityMark, When } from '../../components/DashShell'
import { severityText } from '../../components/severity'
import { splitEvent } from '../format'
import type { Host } from '../securityData'

export default function EventList({ events, host, base, empty }: { events: S['EventLog'][]; host?: Host; base: string; empty: string }) {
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
