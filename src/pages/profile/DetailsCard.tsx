import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { updateUser } from '../../api/users'
import Field from '../../components/Field'
import FormError from '../../components/FormError'
import { validateIdentity } from '../registerRules'
import ProfileButton from './ProfileButton'
import ProfileCard from './ProfileCard'
import type { ProfileUser } from './types'

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })

export default function DetailsCard({ user, onDirtyChange }: { user: ProfileUser; onDirtyChange: (dirty: boolean) => void }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ username: user.username, firstName: user.firstName, lastName: user.lastName })
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = validateIdentity(form)
  const ok = !errors.username && !errors.firstName && !errors.lastName
  const dirty = form.username !== user.username || form.firstName !== user.firstName || form.lastName !== user.lastName

  const update = useMutation({
    mutationFn: () =>
      updateUser(user.id, { username: form.username.trim(), firstName: form.firstName.trim(), lastName: form.lastName.trim() }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['user', user.id], updated)
      setForm({ username: updated.username, firstName: updated.firstName, lastName: updated.lastName })
      setSaved(true)
    },
  })

  useEffect(() => {
    onDirtyChange(dirty)
  }, [dirty, onDirtyChange])

  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => setSaved(false), 4000)
    return () => window.clearTimeout(timer)
  }, [saved])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTried(true)
    if (!ok) {
      const firstInvalid = (['username', 'firstName', 'lastName'] as const).find((key) => errors[key])
      if (firstInvalid) formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }
    setSaved(false)
    update.mutate()
  }

  const field = (key: 'username' | 'firstName' | 'lastName') => (
    <Field
      name={key}
      label={key === 'username' ? 'Username' : key === 'firstName' ? 'First name' : 'Last name'}
      autoComplete={key === 'username' ? 'username' : key === 'firstName' ? 'given-name' : 'family-name'}
      spellCheck={false}
      autoCapitalize="none"
      value={form[key]}
      error={tried ? errors[key] : undefined}
      disabled={update.isPending}
      serifLabel
      compact
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        setForm((current) => ({ ...current, [key]: e.target.value }))
        setSaved(false)
        update.reset()
      }}
    />
  )

  return (
    <ProfileCard
      title="Identity"
      section="details"
      meta={
        <div className="text-right text-xs text-stone-500">
          <span className="block tracking-[0.08em]">Member since</span>
          <strong className="mt-0.5 block text-sm font-normal text-stone-300">{formatDate(user.createdAt)}</strong>
        </div>
      }
    >
      <form ref={formRef} noValidate onSubmit={submit}>
        <div className="space-y-4">
          {field('username')}
          <div className="grid gap-4 sm:grid-cols-2">
            {field('firstName')}
            {field('lastName')}
          </div>
        </div>
        <FormError message={update.error?.message} compact focus />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p role="status" aria-live="polite" className={`text-xs ${saved ? 'text-teal-400' : 'text-stone-500'}`}>
            {saved
              ? 'Changes saved.'
              : dirty
                ? 'Unsaved changes'
                : user.updatedAt
                  ? `Last updated ${formatDate(user.updatedAt)}`
                  : ''}
          </p>
          <ProfileButton type="submit" variant="solid" disabled={update.isPending || !dirty || saved} centered={false}>
            {update.isPending ? 'Saving…' : 'Save changes'}
          </ProfileButton>
        </div>
      </form>
    </ProfileCard>
  )
}
