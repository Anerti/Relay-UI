import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { register } from '../api/auth'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import Laurel from '../components/Laurel'
import Sent from '../components/Sent'
import oliveUrl from '../assets/athena-olive.webp'
import owlUrl from '../assets/athena-owl.webp'
import { PASSWORD_RULES, validate, type RegisterForm } from './registerRules'

const POSES = [oliveUrl, owlUrl]

const EMPTY: RegisterForm = { firstName: '', lastName: '', username: '', email: '', password: '', confirmPassword: '' }

function PasswordRules({ password }: { password: string }) {
  return (
    <ul id="password-hint" className="grid gap-x-6 gap-y-1 text-sm sm:col-span-2 sm:grid-cols-3">
      {PASSWORD_RULES.map(([label, ok]) => {
        const met = ok(password)
        return (
          <li key={label} className={`flex items-center gap-2 transition-colors ${met ? 'text-gold' : 'text-stone-500'}`}>
            <span aria-hidden className={`size-1.5 rotate-45 ${met ? 'bg-gold' : 'border border-stone-600'}`} />
            {label}
            <span className="sr-only">{met ? '(met)' : '(not met)'}</span>
          </li>
        )
      })}
    </ul>
  )
}

export default function Register() {
  const [form, setForm] = useState(EMPTY)
  const [touched, setTouched] = useState<Partial<Record<keyof RegisterForm, boolean>>>({})
  const [tried, setTried] = useState(false)
  const signUp = useMutation({ mutationFn: () => register(form) })

  const errors = validate(form)
  const shown = (k: keyof RegisterForm) => (tried || touched[k] ? errors[k] : undefined)
  const bind = (name: keyof RegisterForm) => ({
    name,
    value: form[name],
    error: shown(name),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      setForm((f) => ({ ...f, [name]: value }))
      setTouched((t) => ({ ...t, [name]: true }))
      if (signUp.isError) signUp.reset()
    },
    onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    const first = Object.keys(errors)[0]
    if (first) return document.getElementById(first)?.focus()
    signUp.mutate()
  }

  return (
    <AuthLayout poses={POSES} prompt="Already a member?" to="/login" linkLabel="Sign in">
      <h1 className="text-4xl leading-[1.05] sm:text-5xl">
        <span className="font-title">Join the </span>
        <span className="font-bold italic">assembly.</span>
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-stone-400">
        One account for your direct messages and AI conversations. We confirm it by email before your first sign-in.
      </p>

      {signUp.isSuccess ? (
        <div className="mt-8">
          <Sent email={form.email.trim().toLowerCase()} purpose="activate your account" />
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="mt-8 grid gap-x-5 gap-y-3 sm:grid-cols-2">
          <Field label="First name" autoComplete="given-name" {...bind('firstName')} />
          <Field label="Last name" autoComplete="family-name" {...bind('lastName')} />
          <Field label="Username" autoComplete="username" spellCheck={false} autoCapitalize="none" {...bind('username')} />
          <Field label="Email" type="email" autoComplete="email" spellCheck={false} {...bind('email')} />
          <Field label="Password" type="password" autoComplete="new-password" hinted {...bind('password')} />
          <Field label="Confirm password" type="password" autoComplete="new-password" {...bind('confirmPassword')} />
          <PasswordRules password={form.password} />

          <div role="alert" className="min-h-6 sm:col-span-2">
            {signUp.error && (
              <p className="mt-1 mb-2 border-y border-red-400/35 bg-linear-to-b from-red-400/5 to-transparent to-70% py-5 text-center text-xl font-bold italic text-red-300 motion-safe:animate-enter">
                {signUp.error.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={signUp.isPending}
            className="inline-flex cursor-pointer items-center gap-3 justify-self-center py-2 text-xl font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500 disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
          >
            <Laurel />
            {signUp.isPending ? 'Creating account…' : 'Create account'}
            <Laurel className="-scale-x-100" />
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
