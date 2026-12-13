import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import { currentUserId } from '../../api/client'
import { hostLogsKey, listEventLogs } from '../../api/hosts'
import { actionButton } from '../../components/actionButton'
import FormError from '../../components/FormError'
import { plural } from '../format'
import { lastPage, sortedHosts, type Host } from '../securityData'
import EventList from './EventList'
import { BASE, Order, Pager, Pick } from './parts'

export default function Activity({ host, hosts, current }: { host: Host; hosts: Host[]; current?: string }) {
  const userId = currentUserId()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const pageParam = params.get('page')
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1)
  const asc = params.get('order') === 'asc'
  const order = asc ? 'asc' : 'desc'
  const logs = useQuery({
    queryKey: hostLogsKey(userId, host.id, { order, page: pageParam === null ? undefined : page }),
    queryFn: () => listEventLogs(userId!, host.id, { order, page: pageParam === null ? undefined : page }),
    enabled: !!userId,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const pages = lastPage(logs.data?.meta)
  const go = (n: number) =>
    setParams(
      (p) => {
        p.set('page', String(n))
        return p
      },
      { replace: true },
    )
  const changeOrder = (v: boolean) =>
    setParams(
      (p) => {
        if (v) p.set('order', 'asc')
        else p.delete('order')
        p.delete('page')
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
        <Order asc={asc} onChange={changeOrder} />
        <p className="max-w-md text-sm text-stone-500 xl:ml-auto xl:text-right">
          Every event recorded on <span className="font-mono text-xs text-stone-400">{host.ipAddress}</span>. Reading this log also records an event on this device.
        </p>
      </div>
      <p className="mb-2 text-sm text-stone-500">
        {logs.data ? `${plural(logs.data.meta.total, 'event')} · page ${logs.data.meta.page} of ${pages}` : logs.isError ? '' : 'Loading events…'}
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
      <Pager page={logs.data?.meta.page ?? page} pages={pages} onGo={go} label="Event log pages" />
    </section>
  )
}
