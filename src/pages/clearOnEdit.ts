import type { ChangeEvent } from 'react'

type Resettable = { isError: boolean; reset: () => void }

export const clearOnEdit = (mutation: Resettable) => (set: (value: string) => void) => (e: ChangeEvent<HTMLInputElement>) => {
  set(e.target.value)
  if (mutation.isError) mutation.reset()
}
