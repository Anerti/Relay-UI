import { describe, expect, it } from 'vitest'
import { validateSearch } from '../src/pages/searchRule'

describe('validateSearch', () => {
  it.each(['', 'Jane Doe', 'j.doe_42-x', 'jdoe@relay', 'Hélène', 'crêpe'])('accepts %j', (search) => {
    expect(validateSearch(search)).toBeUndefined()
  })

  it.each(["o'brien", 'a%b', 'ü', 'tab\there'])('rejects %j with the backend wording', (search) => {
    expect(validateSearch(search)).toBe('Search may only contain letters, digits, dot, @, underscore, hyphen, space, and éèê')
  })
})
