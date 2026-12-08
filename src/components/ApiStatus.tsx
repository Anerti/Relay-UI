import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'

export default function ApiStatus() {
  const { data: up, isPending } = useQuery({
    queryKey: ['syn'],
    queryFn: async () => (await api.GET('/syn', { parseAs: 'text' })).data === 'syn-ack',
    retry: false,
  })
  const label = isPending ? 'checking system' : up ? 'system online' : 'system offline'

  return (
    <p className={`flex items-center gap-2 text-sm ${up ? 'text-online' : 'text-stone-400'}`}>
      <span className={`size-1.5 rounded-full ${up ? 'bg-online' : 'bg-stone-500'}`} />
      {label}
    </p>
  )
}
