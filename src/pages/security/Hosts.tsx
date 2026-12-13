import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { currentUserId, currentUserIp } from '../../api/client'
import { hostsPageQuery } from '../../api/hosts'
import { actionButton } from '../../components/actionButton'
import FormError from '../../components/FormError'
import { plural } from '../format'
import { currentHost, lastPage } from '../securityData'
import HostList from './HostList'
import { Choice, Order, Pager, type Toggle } from './parts'

export default function Hosts({ pendingId, onToggle }: { pendingId?: string; onToggle: Toggle }) {
  const userId = currentUserId()
  const [params, setParams] = useSearchParams()
  const pageParam = params.get('page')
  const page = Math.max(1, Math.trunc(Number(pageParam)) || 1)
  const status = params.get('status') ?? ''
  const asc = params.get('order') === 'asc'
  const hosts = useQuery(
    hostsPageQuery(userId, {
      page: pageParam === null ? undefined : page,
      order: asc ? 'asc' : undefined,
    }),
  )

  const set = (key: string, value: string) =>
    setParams(
      (current) => {
        if (value) current.set(key, value)
        else current.delete(key)
        current.delete('page')
        return current
      },
      { replace: true },
    )
  const go = (nextPage: number) =>
    setParams(
      (current) => {
        current.set('page', String(nextPage))
        return current
      },
      { replace: true },
    )

  if (!userId) return <p className="text-stone-400">Sign in again to view your hosts.</p>
  if (hosts.isPending) return <p className="text-stone-500">Loading your hosts…</p>
  if (hosts.isError)
    return (
      <div className="max-w-xl border border-red-400/25 bg-stone-950/60 p-5">
        <FormError message={hosts.error.message} compact focus />
        <button type="button" onClick={() => hosts.refetch()} className={`mt-3 ${actionButton}`}>
          Try again
        </button>
      </div>
    )

  const pageHosts = hosts.data.data
  const meta = hosts.data.meta
  const shown = pageHosts.filter((host) => !status || host.status === status)
  const pages = lastPage(meta)
  const controls = { current: currentHost(pageHosts, currentUserIp())?.id, pendingId, onToggle }
  const empty = status ? 'No hosts on this page match.' : meta.total ? 'No hosts on this page.' : 'No hosts recorded yet.'

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end gap-x-8 gap-y-4">
        <Choice
          label="Status"
          value={status}
          onChange={(value) => set('status', value)}
          options={[
            ['', 'All'],
            ['authorized', 'Authorized'],
            ['banned', 'Banned'],
          ]}
        />
        <Order asc={asc} onChange={(value) => set('order', value ? 'asc' : '')} />
        <p className="max-w-md text-sm text-stone-500 xl:ml-auto xl:text-right">
          {plural(shown.length, 'host')} shown on this page{meta.total > pageHosts.length && ` of ${meta.total} recorded`}: every address that registered, signed in or acted on your account. A
          banned host can no longer sign in. {status && 'The status filter applies only to this page.'}
        </p>
      </div>
      <HostList hosts={shown} empty={empty} {...controls} />
      <Pager page={meta.page} pages={pages} onGo={go} label="Host pages" />
    </section>
  )
}
