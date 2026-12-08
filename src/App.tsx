import { useQuery } from '@tanstack/react-query'
import { api } from './api/client'

export default function App() {
  const { data, error, isPending } = useQuery({
    queryKey: ['syn'],
    queryFn: async () => {
      const { data, error } = await api.GET('/syn', { parseAs: 'text' })
      if (error !== undefined) throw new Error('API unreachable')
      return data
    },
  })

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-semibold">Relay</h1>
      <p className="mt-2 text-sm text-gray-600">
        API: {isPending ? 'checking…' : error ? error.message : data}
      </p>
    </main>
  )
}
