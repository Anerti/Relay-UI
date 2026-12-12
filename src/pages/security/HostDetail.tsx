import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { currentUserId } from '../../api/client'
import { hostLogsKey, listEventLogs } from '../../api/hosts'
import { actionButton } from '../../components/actionButton'
import { focusRing } from '../../components/DashShell'
import FormError from '../../components/FormError'
import { stamp } from '../format'
import type { Host } from '../securityData'
import EventList from './EventList'
import { HostAction, Status } from './HostList'
import { Back, BASE, columns, Details, rule, stack, type Controls } from './parts'

export default function HostDetail({ host, ...controls }: { host: Host } & Controls) {
  const userId = currentUserId()
  const logs = useQuery({
    queryKey: hostLogsKey(userId, host.id, { size: 5 }),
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
