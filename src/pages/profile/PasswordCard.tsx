import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { changePassword } from '../../api/auth'
import Field, { type FieldProps } from '../../components/Field'
import FormError from '../../components/FormError'
import { focusRing } from '../../components/DashShell'
import { PASSWORD_RULES, validatePasswordChange, type ChangePasswordForm } from '../registerRules'
import ProfileButton from './ProfileButton'
import ProfileCard from './ProfileCard'

function PasswordField({ visible, onToggle, ...field }: FieldProps & { visible: boolean; onToggle: () => void }) {
  const [caps, setCaps] = useState(false)

  return (
    <div>
      <Field
        {...field}
        type={visible ? 'text' : 'password'}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState('CapsLock'))}
        onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState('CapsLock'))}
        onBlur={() => setCaps(false)}
        action={
          <button
            type="button"
            aria-label={`${field.label} visibility`}
            aria-pressed={visible}
            onClick={onToggle}
            className={`mr-1 min-h-11 cursor-pointer px-2 text-xs tracking-[0.12em] text-stone-400 uppercase transition-colors hover:text-gold ${focusRing}`}
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        }
      />
      {caps && (
        <p role="status" className="mt-1 text-xs text-orange-300">
          Caps Lock is on.
        </p>
      )}
    </div>
  )
}

export default function PasswordCard() {
  const [form, setForm] = useState<ChangePasswordForm>({ oldPassword: '', newPassword: '', confirmNewPassword: '' })
  const [tried, setTried] = useState(false)
  const [visible, setVisible] = useState<Record<keyof ChangePasswordForm, boolean>>({
    oldPassword: false,
    newPassword: false,
    confirmNewPassword: false,
  })
  const formRef = useRef<HTMLFormElement>(null)
  const errors = validatePasswordChange(form)
  const controlFree = !!form.newPassword && !/\p{Cc}/u.test(form.newPassword)
  const checks = PASSWORD_RULES.map(([label, passes]) => ({ label, met: passes(form.newPassword) }))
  const met = checks.filter((check) => check.met).length + (controlFree ? 1 : 0)
  const total = checks.length + 1
  const toggle = (key: keyof ChangePasswordForm) => setVisible((current) => ({ ...current, [key]: !current[key] }))

  const change = useMutation({
    mutationFn: () => changePassword(form),
    onSuccess: () => {
      setForm({ oldPassword: '', newPassword: '', confirmNewPassword: '' })
      setTried(false)
    },
  })

  const resetChange = change.reset

  useEffect(() => {
    if (!change.data) return
    const timer = window.setTimeout(() => resetChange(), 6000)
    return () => window.clearTimeout(timer)
  }, [change.data, resetChange])

  const bind = (key: keyof ChangePasswordForm, label: string, autoComplete: string, hinted = false): FieldProps => ({
    name: key,
    label,
    autoComplete,
    hinted,
    compact: true,
    serifLabel: true,
    maxLength: 255,
    value: form[key],
    error: tried ? errors[key] : undefined,
    disabled: change.isPending,
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setForm((current) => ({ ...current, [key]: e.target.value }))
      change.reset()
    },
  })

  return (
    <ProfileCard title="Sign-in security" section="password">
      <p className="mb-4 text-sm leading-relaxed text-stone-400">
        Changes take effect immediately. We’ll email a security notification; existing sessions remain valid until expiry.
      </p>
      <form
        ref={formRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setTried(true)
          const firstInvalid = (['oldPassword', 'newPassword', 'confirmNewPassword'] as const).find((key) => errors[key])
          if (firstInvalid) {
            formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus()
            return
          }
          change.mutate()
        }}
      >
        <div className="space-y-6">
          <PasswordField
            {...bind('oldPassword', 'Current password', 'current-password')}
            visible={visible.oldPassword}
            onToggle={() => toggle('oldPassword')}
          />
          <div>
            <PasswordField
              {...bind('newPassword', 'New password', 'new-password', true)}
              visible={visible.newPassword}
              onToggle={() => toggle('newPassword')}
            />
            <p aria-live="polite" className="mt-2 text-xs text-stone-400">
              {met} of {total} requirements met
            </p>
            <ul id="newPassword-hint" className="mt-2 grid gap-x-5 gap-y-1.5 text-sm sm:grid-cols-2">
              {checks.map(({ label, met: passed }) => (
                <li key={label} className={`flex items-center gap-2 transition-colors ${passed ? 'text-gold' : 'text-stone-400'}`}>
                  <span aria-hidden className={`size-1.5 shrink-0 rotate-45 ${passed ? 'bg-gold' : 'border border-stone-600'}`} />
                  {label}
                  <span className="sr-only">{passed ? '(met)' : '(not met)'}</span>
                </li>
              ))}
              <li className={`flex items-center gap-2 transition-colors ${controlFree ? 'text-gold' : 'text-stone-400'}`}>
                <span aria-hidden className={`size-1.5 shrink-0 rotate-45 ${controlFree ? 'bg-gold' : 'border border-stone-600'}`} />
                No control characters
                <span className="sr-only">{controlFree ? '(met)' : '(not met)'}</span>
              </li>
            </ul>
          </div>
          <PasswordField
            {...bind('confirmNewPassword', 'Confirm new password', 'new-password')}
            visible={visible.confirmNewPassword}
            onToggle={() => toggle('confirmNewPassword')}
          />
        </div>
        <FormError message={change.error?.message} compact focus />
        <p role="status" aria-live="polite" className="min-h-5 text-sm text-teal-300">
          {change.data}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-end">
          <ProfileButton type="submit" variant="solid" disabled={change.isPending} centered={false}>
            {change.isPending ? 'Changing…' : 'Change password'}
          </ProfileButton>
        </div>
      </form>
    </ProfileCard>
  )
}
