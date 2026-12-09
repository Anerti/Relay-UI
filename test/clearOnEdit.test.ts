import type { ChangeEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { clearOnEdit } from '../src/pages/clearOnEdit'

const typed = (value: string) => ({ target: { value } }) as ChangeEvent<HTMLInputElement>

describe('clearOnEdit', () => {
  it('stores the typed value and clears a shown error', () => {
    const mutation = { isError: true, reset: vi.fn() }
    const set = vi.fn()
    clearOnEdit(mutation)(set)(typed('jdoe'))
    expect(set).toHaveBeenCalledWith('jdoe')
    expect(mutation.reset).toHaveBeenCalledOnce()
  })

  it('leaves the mutation alone when there is no error', () => {
    const mutation = { isError: false, reset: vi.fn() }
    const set = vi.fn()
    clearOnEdit(mutation)(set)(typed('jdoe'))
    expect(set).toHaveBeenCalledWith('jdoe')
    expect(mutation.reset).not.toHaveBeenCalled()
  })
})
