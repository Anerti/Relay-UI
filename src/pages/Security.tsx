import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { currentUserIp, currentUserId } from '../api/client'
import { hostsKey, hostsQuery, logKey, logsKey, updateHostStatus } from '../api/hosts'
import { actionButton } from '../components/actionButton'
import FormError from '../components/FormError'
import { currentHost, defaultHost, type Host } from './securityData'
import Activity from './security/Activity'
import HostDetail from './security/HostDetail'
import Hosts from './security/Hosts'
import LogDetail from './security/LogDetail'
import Overview from './security/Overview'
import Tabs from './security/Tabs'
import { BASE, Missing, NoHosts, type Toggle } from './security/parts'

type Props = { sub?: string; id?: string; log?: string }

export default function Security({ sub, id, log }: Props) {
  const userId = currentUserId()
  const queryClient = useQueryClient()
  const isHostList = sub === 'hosts' && !id
  const hosts = useQuery({
    ...hostsQuery(userId),
    enabled: !!userId && !isHostList,
  })
  const toggle = useMutation({
    mutationFn: ({ host, status }: { host: Host; status: Host['status'] }) => updateHostStatus(userId!, host.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hostsKey(userId) })
      queryClient.invalidateQueries({ queryKey: logsKey(userId) })
      queryClient.invalidateQueries({ queryKey: logKey(userId) })
    },
  })
  const onToggle: Toggle = (host) => toggle.mutate({ host, status: host.status === 'banned' ? 'authorized' : 'banned' })
  const pendingId = toggle.isPending ? toggle.variables?.host.id : undefined
  const list = hosts.data?.data ?? []
  const address = currentUserIp()
  const current = currentHost(list, address)
  const fallback = defaultHost(list, address)
  const controls = { current: current?.id, pendingId, onToggle }

  let body: ReactNode
  if (!userId) body = <p className="text-stone-400">Sign in again to view your security settings.</p>
  else if (isHostList) body = <Hosts pendingId={pendingId} onToggle={onToggle} />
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
  else if (!sub) body = <Overview hosts={list} {...controls} />
  else if (sub === 'activity' && !id) body = fallback ? <Activity key={fallback.id} host={fallback} hosts={list} current={current?.id} /> : <NoHosts />
  else if (sub === 'activity' && !log) {
    const host = list.find((h) => h.id === id)
    body = host ? <Activity key={host.id} host={host} hosts={list} current={current?.id} /> : <Missing what="host" back={`${BASE}/hosts`} />
  } else if (sub === 'activity' && id && log) body = <LogDetail hostId={id} logId={log} current={current?.id} />
  else if (sub === 'hosts' && id) {
    const host = list.find((h) => h.id === id)
    body = host ? <HostDetail host={host} {...controls} /> : <Missing what="host" back={`${BASE}/hosts`} />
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
