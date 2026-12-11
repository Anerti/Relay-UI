import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useBeforeUnload, useBlocker, useParams } from 'react-router'
import { currentUserId } from '../api/client'
import { getUser } from '../api/users'
import { focusRing, heading } from '../components/DashShell'
import FormError from '../components/FormError'
import { isProfileSection, PROFILE_SECTIONS, profilePath, type ProfileSection } from './profileSections'
import DeleteCard from './profile/DeleteCard'
import DetailsCard from './profile/DetailsCard'
import EmailCard from './profile/EmailCard'
import IdentityHeader from './profile/IdentityHeader'
import LeaveDialog from './profile/LeaveDialog'
import PasswordCard from './profile/PasswordCard'
import ProfileButton from './profile/ProfileButton'
import ProfileSkeleton from './profile/ProfileSkeleton'

export default function Profile() {
  const { sub } = useParams()
  const userId = currentUserId()
  const query = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId!),
    enabled: !!userId,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  })
  const user = query.data
  const activeSection: ProfileSection = isProfileSection(sub) ? sub : 'details'
  const [dirty, setDirty] = useState(false)
  const [resetToken, setResetToken] = useState(0)
  const blocker = useBlocker(dirty)
  const firstRender = useRef(true)

  useBeforeUnload((event) => {
    if (!dirty) return
    event.preventDefault()
    event.returnValue = ''
  })

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    document
      .getElementById(`profile-section-${activeSection}`)
      ?.querySelector<HTMLElement>('[data-section-heading]')
      ?.focus()
  }, [activeSection])

  if (!userId)
    return (
      <div className="max-w-xl border border-stone-800 bg-stone-950/60 p-5">
        <p className="text-stone-400">Sign in again to view your profile.</p>
        <Link
          to="/login"
          className={`mt-3 inline-flex min-h-11 items-center border border-gold/40 px-4 font-bold italic text-gold transition-colors hover:border-gold hover:bg-gold/10 ${focusRing}`}
        >
          Go to sign in
        </Link>
      </div>
    )

  if (query.isPending) return <ProfileSkeleton />

  if (query.isError || !user)
    return (
      <div className="max-w-xl border border-red-400/25 bg-stone-950/60 p-5">
        <FormError message={query.error?.message ?? 'Could not load your profile. Try again.'} compact focus />
        <ProfileButton variant="secondary" centered={false} className="mt-3" onClick={() => query.refetch()}>
          Try again
        </ProfileButton>
      </div>
    )

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 sm:gap-5">
      <IdentityHeader user={user} />

      <nav aria-label="Profile sections" className="mt-2 w-full">
        <ul className={`flex w-full items-end gap-1 ${heading}`}>
          {PROFILE_SECTIONS.map(({ id, label, short }) => {
            const selected = activeSection === id
            return (
              <li key={id} className="min-w-0 flex-1">
                <Link
                  to={profilePath(id)}
                  title={label}
                  aria-label={label}
                  aria-current={selected ? 'page' : undefined}
                  onClick={(e) => {
                    if (selected) e.preventDefault()
                  }}
                  className={`flex min-h-11 items-center justify-center border-b-2 px-1 pb-1 text-center text-xs leading-tight whitespace-nowrap transition-colors sm:text-sm ${focusRing} ${selected ? 'border-gold text-gold' : 'border-transparent text-stone-400 hover:text-stone-100'}`}
                >
                  <span className="sm:hidden">{short}</span>
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="min-h-0">
        <div id="profile-section-details" hidden={activeSection !== 'details'}>
          <DetailsCard key={resetToken} user={user} onDirtyChange={setDirty} />
        </div>
        <div id="profile-section-email" hidden={activeSection !== 'email'}>
          <EmailCard currentEmail={user.email} />
        </div>
        <div id="profile-section-password" hidden={activeSection !== 'password'}>
          <PasswordCard />
        </div>
        <div id="profile-section-delete" hidden={activeSection !== 'delete'}>
          <DeleteCard user={user} />
        </div>
      </div>

      <LeaveDialog
        open={blocker.state === 'blocked'}
        onStay={() => blocker.reset?.()}
        onLeave={() => {
          setResetToken((current) => current + 1)
          blocker.proceed?.()
        }}
      />
    </div>
  )
}
