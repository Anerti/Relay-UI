import { describe, expect, it } from 'vitest'
import { isProfileSection, PROFILE_SECTIONS, profilePath } from '../src/pages/profileSections'

describe('profileSections', () => {
  it('lists the four profile sections', () => {
    expect(PROFILE_SECTIONS.map((section) => section.id)).toEqual(['details', 'email', 'password', 'delete'])
  })

  it('narrows known section ids', () => {
    expect(isProfileSection('details')).toBe(true)
    expect(isProfileSection('password')).toBe(true)
    expect(isProfileSection('account')).toBe(false)
    expect(isProfileSection(undefined)).toBe(false)
  })

  it('keeps details on the profile root and nests the other sections', () => {
    expect(profilePath('details')).toBe('/dashboard/profile')
    expect(profilePath('email')).toBe('/dashboard/profile/email')
    expect(profilePath('delete')).toBe('/dashboard/profile/delete')
  })
})
