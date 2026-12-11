import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { changeEmail } from '../../api/auth'
import Field from '../../components/Field'
import FormError from '../../components/FormError'
import ResendLink from '../../components/ResendLink'
import { validateEmail } from '../emailRule'
import ProfileButton from './ProfileButton'
import ProfileCard from './ProfileCard'

export default function EmailCard({ currentEmail }: { currentEmail: string }) {
  const [newEmail, setNewEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const request = useMutation({
    mutationFn: () => changeEmail(newEmail, password),
    onSuccess: () => {
      setPassword('')
    },
  })
  const emailError = tried ? validateEmail(newEmail) : undefined
  const passwordError = tried
    ? !password
      ? 'Current password is required.'
      : [...password].length > 255
        ? 'Password must be 255 characters or fewer.'
        : undefined
    : undefined
  const normalizedEmail = newEmail.trim().toLowerCase()

  return (
    <ProfileCard
      title="Email address"
      section="email"
      meta={
        <div className="text-right text-xs text-stone-500">
          <span className="block tracking-[0.08em]">Current address</span>
          <strong className="mt-0.5 block max-w-56 truncate text-sm font-normal text-stone-300">{currentEmail}</strong>
        </div>
      }
    >
      {request.isSuccess ? (
        <div>
          <p role="status" aria-live="polite" className="font-title text-sm tracking-[0.12em] text-gold uppercase">
            Confirmation email sent
          </p>
          <p className="mt-1 break-words text-stone-200">{normalizedEmail}</p>
          <p className="mt-2 leading-relaxed text-stone-400">{request.data}</p>
          <p className="mt-2 text-sm leading-relaxed text-stone-500">
            Your current address remains active until you confirm the link within 15 minutes.
          </p>
          <ResendLink email={currentEmail} flow="change-email" centered compact />
          <div className="mt-4 flex justify-center">
            <ProfileButton
              variant="ghost"
              onClick={() => {
                request.reset()
                setNewEmail('')
                setTried(false)
              }}
            >
              Use a different address
            </ProfileButton>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm leading-relaxed text-stone-400">
            We’ll send a confirmation link to the new address. Your current password is required.
          </p>
          <form
            ref={formRef}
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              setTried(true)
              const invalidEmail = validateEmail(newEmail)
              const invalidPassword = !password || [...password].length > 255
              if (invalidEmail || invalidPassword) {
                const firstInvalid = invalidEmail ? 'new-email' : 'email-current-password'
                formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
                return
              }
              request.mutate()
            }}
          >
            <div className="space-y-4">
              <Field
                name="new-email"
                label="New email"
                type="email"
                autoComplete="email"
                maxLength={100}
                spellCheck={false}
                autoCapitalize="none"
                value={newEmail}
                error={emailError}
                disabled={request.isPending}
                serifLabel
                compact
                onChange={(e) => {
                  setNewEmail(e.target.value)
                  request.reset()
                }}
              />
              <Field
                name="email-current-password"
                label="Current password"
                type="password"
                autoComplete="current-password"
                maxLength={255}
                value={password}
                error={passwordError}
                disabled={request.isPending}
                serifLabel
                compact
                onChange={(e) => {
                  setPassword(e.target.value)
                  request.reset()
                }}
              />
            </div>
            <FormError message={request.error?.message} compact focus />
            <div className="mt-4 flex flex-wrap items-center justify-end">
              <ProfileButton type="submit" variant="solid" disabled={request.isPending} centered={false}>
                {request.isPending ? 'Sending…' : 'Send confirmation link'}
              </ProfileButton>
            </div>
          </form>
        </>
      )}
    </ProfileCard>
  )
}
