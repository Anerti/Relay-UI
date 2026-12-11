import { describe, expect, it } from 'vitest'
import { PASSWORD_RULES, validate, validateIdentity, validatePasswordChange, type ChangePasswordForm, type RegisterForm } from '../src/pages/registerRules'

const valid: RegisterForm = {
  firstName: 'Anne-Marie',
  lastName: 'O’Brien',
  username: 'jdoe_1',
  email: ' JDoe@Example.com ',
  password: 's3cur3P@ssw0rd!',
  confirmPassword: 's3cur3P@ssw0rd!',
}
const errorsWith = (patch: Partial<RegisterForm>) => validate({ ...valid, ...patch })
const password = (p: string) => errorsWith({ password: p, confirmPassword: p }).password

describe('validate', () => {
  it('accepts a valid form, trimming email and names', () => {
    expect(validate(valid)).toEqual({})
    expect(errorsWith({ firstName: '  Jean  ' })).toEqual({})
  })

  it('reports every empty field as required', () => {
    expect(validate({ firstName: '', lastName: '', username: '', email: '', password: '', confirmPassword: '' })).toEqual({
      firstName: 'First name is required.',
      lastName: 'Last name is required.',
      username: 'Username is required.',
      email: 'Email address is required.',
      password: 'Password is required.',
      confirmPassword: 'Please confirm your password.',
    })
  })

  describe('names', () => {
    it.each(['Ήρα', 'van der Berg', 'Zoë', 'Nguyễn', "D'Arcy", 'Jean-Luc'])('accepts %s', (name) => {
      expect(errorsWith({ firstName: name }).firstName).toBeUndefined()
    })

    it.each(['Jean  Luc', 'R2D2', 'Ann-', '-Ann', 'Jo--Ann'])('rejects %s', (name) => {
      expect(errorsWith({ lastName: name }).lastName).toBe(
        'Last name can only contain letters, spaces, hyphens and apostrophes.',
      )
    })

    it('limits names to 100 characters, counting Unicode characters', () => {
      expect(errorsWith({ firstName: 'é'.repeat(100) }).firstName).toBeUndefined()
      expect(errorsWith({ firstName: 'a'.repeat(101) }).firstName).toBe('First name must be 100 characters or fewer.')
    })
  })

  describe('username', () => {
    it('accepts letters, digits, hyphens and underscores', () => {
      expect(errorsWith({ username: 'ab' }).username).toBeUndefined()
      expect(errorsWith({ username: 'A-b_9' }).username).toBeUndefined()
    })

    it('rejects other characters', () => {
      expect(errorsWith({ username: 'j.doe' }).username).toBe(
        'Username can only contain letters, digits, hyphens and underscores.',
      )
    })

    it('requires 2 to 50 characters', () => {
      expect(errorsWith({ username: 'j' }).username).toBe('Username must be at least 2 characters.')
      expect(errorsWith({ username: 'a'.repeat(50) }).username).toBeUndefined()
      expect(errorsWith({ username: 'a'.repeat(51) }).username).toBe('Username must be 50 characters or fewer.')
    })
  })

  describe('email', () => {
    it.each(['jdoe@example', 'jdoe@', '@example.com', 'j doe@example.com', 'j+tag@example.com', 'a@b.c'])('rejects %s', (email) => {
      expect(errorsWith({ email }).email).toBe('Enter a valid email address.')
    })

    it('limits email to 100 characters', () => {
      expect(errorsWith({ email: `${'a'.repeat(89)}@example.com` }).email).toBe(
        'Email address must be 100 characters or fewer.',
      )
    })
  })

  describe('password', () => {
    it('requires every rule', () => {
      expect(password('Short1!')).toBe('Password requirements not met.')
      expect(password('nouppercase1!x')).toBe('Password requirements not met.')
      expect(password('NOLOWERCASE1!X')).toBe('Password requirements not met.')
      expect(password('NoDigitsHere!!')).toBe('Password requirements not met.')
      expect(password('NoSpecial12345')).toBe('Password requirements not met.')
    })

    it('counts only the characters the server counts', () => {
      expect(password('Ébène-école12')).toBe('Password requirements not met.')
      expect(password('Password1234€')).toBe('Password requirements not met.')
    })

    it('rejects line breaks and control characters', () => {
      expect(password('Line\nbreak123!x')).toBe('Password cannot contain line breaks or control characters.')
      expect(password('Tab\tchar123!xx')).toBe('Password cannot contain line breaks or control characters.')
    })

    it('limits passwords to 255 characters', () => {
      expect(password(`Aa1!${'x'.repeat(251)}`)).toBeUndefined()
      expect(password(`Aa1!${'x'.repeat(252)}`)).toBe('Password must be 255 characters or fewer.')
    })

    it('needs a matching confirmation', () => {
      expect(errorsWith({ confirmPassword: 'other' }).confirmPassword).toBe('Passwords do not match.')
    })
  })
})

describe('validateIdentity', () => {
  const identity = { firstName: 'Anne-Marie', lastName: 'O’Brien', username: 'jdoe_1' }

  it('accepts the fields edited in the profile details card', () => {
    expect(validateIdentity(identity)).toEqual({})
  })

  it('applies the same name and username rules as registration', () => {
    expect(validateIdentity({ firstName: '', lastName: 'R2D2', username: 'j.doe' })).toEqual({
      firstName: 'First name is required.',
      lastName: 'Last name can only contain letters, spaces, hyphens and apostrophes.',
      username: 'Username can only contain letters, digits, hyphens and underscores.',
    })
  })
})

describe('PASSWORD_RULES', () => {
  const met = (p: string) => PASSWORD_RULES.filter(([, ok]) => ok(p)).map(([label]) => label)

  it('reports which rules a password meets, for the live checklist', () => {
    expect(met('')).toEqual([])
    expect(met('a')).toEqual(['One lowercase letter'])
    expect(met('s3cur3P@ssw0rd!')).toEqual(PASSWORD_RULES.map(([label]) => label))
  })

  it('counts Unicode characters toward the length', () => {
    expect(met('ééééééééééé')).not.toContain('At least 12 characters')
    expect(met('éééééééééééé')).toContain('At least 12 characters')
  })
})

describe('validatePasswordChange', () => {
  const validChange: ChangePasswordForm = {
    oldPassword: 'Old-Password1!',
    newPassword: 'New-Password2!',
    confirmNewPassword: 'New-Password2!',
  }
  const errorsWith = (patch: Partial<ChangePasswordForm>) => validatePasswordChange({ ...validChange, ...patch })

  it('accepts a valid change with a different password', () => {
    expect(validatePasswordChange(validChange)).toEqual({})
  })

  it('requires all fields and matching confirmation', () => {
    expect(validatePasswordChange({ oldPassword: '', newPassword: '', confirmNewPassword: '' })).toEqual({
      oldPassword: 'Current password is required.',
      newPassword: 'New password is required.',
      confirmNewPassword: 'Please confirm your new password.',
    })
    expect(errorsWith({ confirmNewPassword: 'Other-password1!' }).confirmNewPassword).toBe('Passwords do not match.')
  })

  it('rejects reusing the current password and invalid new-password characters', () => {
    expect(
      validatePasswordChange({
        oldPassword: 'Same-Password1!',
        newPassword: 'Same-Password1!',
        confirmNewPassword: 'Same-Password1!',
      }).newPassword,
    ).toBe('New password must differ from the current password.')
    expect(errorsWith({ newPassword: 'Line\nbreak123!x', confirmNewPassword: 'Line\nbreak123!x' }).newPassword).toBe(
      'Password cannot contain line breaks or control characters.',
    )
  })

  it('enforces the 255-character maximum', () => {
    expect(errorsWith({ oldPassword: 'x'.repeat(256) }).oldPassword).toBe('Password must be 255 characters or fewer.')
    expect(
      errorsWith({ newPassword: `Aa1!${'x'.repeat(252)}`, confirmNewPassword: `Aa1!${'x'.repeat(252)}` }).newPassword,
    ).toBe('Password must be 255 characters or fewer.')
  })
})
