import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { currentUserId } from '../../api/client'
import { getEventLog, hostLogKey } from '../../api/hosts'
import { actionButton } from '../../components/actionButton'
import { focusRing, SeverityMark, When } from '../../components/DashShell'
import { severityText } from '../../components/severity'
import FormError from '../../components/FormError'
import WorldMap from '../../components/WorldMap'
import { agentOf, splitEvent, stamp } from '../format'
import { Status } from './HostList'
import { Back, BASE, columns, Details, rule, stack } from './parts'

const place = (h: { city: string | null; country: string | null }) => [h.city, h.country].filter(Boolean).join(', ') || 'Unknown location'

export default function LogDetail({ hostId, logId, current }: { hostId: string; logId: string; current?: string }) {
  const userId = currentUserId()
  const query = useQuery({
    queryKey: hostLogKey(userId, hostId, logId),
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
