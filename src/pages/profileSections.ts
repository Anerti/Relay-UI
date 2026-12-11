export const PROFILE_SECTIONS = [
  { id: 'details', label: 'Profile details', short: 'Details' },
  { id: 'email', label: 'Change email', short: 'Email' },
  { id: 'password', label: 'Change password', short: 'Password' },
  { id: 'delete', label: 'Delete account', short: 'Delete' },
] as const

export type ProfileSection = (typeof PROFILE_SECTIONS)[number]['id']

export const isProfileSection = (value?: string): value is ProfileSection =>
  PROFILE_SECTIONS.some((section) => section.id === value)

export const profilePath = (section: ProfileSection) =>
  section === 'details' ? '/dashboard/profile' : `/dashboard/profile/${section}`
