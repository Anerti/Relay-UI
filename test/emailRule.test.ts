import { describe, expect, it } from 'vitest'
import { validateEmail } from '../src/pages/emailRule'

describe('validateEmail', () => {
  it('accepts an address after trimming', () => {
    expect(validateEmail(' JDoe@Example.com ')).toBeUndefined()
  })

  it('requires an address', () => {
    expect(validateEmail('   ')).toBe('Email address is required.')
  })

  it.each(['jdoe@example', 'jdoe@', '@example.com', 'j doe@example.com', 'j+tag@example.com', 'a@b.c'])(
    'rejects %s',
    (email) => {
      expect(validateEmail(email)).toBe('Enter a valid email address.')
    },
  )

  it('limits the address to 100 characters', () => {
    expect(validateEmail(`${'a'.repeat(88)}@example.com`)).toBeUndefined()
    expect(validateEmail(`${'a'.repeat(89)}@example.com`)).toBe('Email address must be 100 characters or fewer.')
  })
})
