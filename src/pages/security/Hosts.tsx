import { useSearchParams } from 'react-router'
import Pager from '../../components/Pager'
import { plural } from '../format'
import { paged, sortedHosts, type Host } from '../securityData'
import HostList from './HostList'
import { Choice, Order, PAGE_SIZE, type Controls } from './parts'

export default function Hosts({ hosts, total, ...controls }: { hosts: Host[]; total: number } & Controls) {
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
      <HostList hosts={list.items} empty={hosts.length ? 'No hosts match.' : 'No hosts recorded yet.'} {...controls} />
      <Pager page={list.page} pages={list.pages} onGo={go} label="Host pages" />
    </section>
  )
}
