import { useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { Link } from 'react-router'
import ApiStatus from '../components/ApiStatus'
import Laurel from '../components/Laurel'
import Meander from '../components/Meander'
import oliveUrl from '../assets/athena-olive.webp'
import owlUrl from '../assets/athena-owl.webp'
import StatueField from '../components/StatueField'
import { PASSWORD_RULES, validate, type RegisterForm } from './registerRules'

const POSES = [oliveUrl, owlUrl]

const EMPTY: RegisterForm = { firstName: '', lastName: '', username: '', email: '', password: '', confirmPassword: '' }

type FieldProps = { name: string; label: string; error?: string; hinted?: boolean } & InputHTMLAttributes<HTMLInputElement>

export function Field({ name, label, error, hinted, ...input }: FieldProps) {
  const described = [error && `${name}-error`, hinted && `${name}-hint`].filter(Boolean).join(' ')
  return (
    <div className="group">
      <label
        htmlFor={name}
        className="font-title text-sm tracking-[0.15em] text-stone-400 transition-colors group-focus-within:text-gold"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={described || undefined}
        className="mt-1 w-full border-b border-stone-700 bg-transparent py-2 text-lg caret-gold outline-none transition-colors hover:border-stone-500 focus:border-gold aria-invalid:border-red-400/70"
        {...input}
      />
      <p id={`${name}-error`} className="mt-1.5 min-h-5 text-sm text-red-300">
        {error}
      </p>
    </div>
  )
}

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

const focusOnMount = (el: HTMLElement | null) => el?.focus()

export function Sent({ email, purpose }: { email: string; purpose: string }) {
  return (
    <section className="border-y border-gold/30 py-10">
      <h2 ref={focusOnMount} tabIndex={-1} className="text-3xl font-bold italic outline-none">
        Check your inbox.
      </h2>
      <p className="mt-4 text-lg leading-relaxed text-stone-400">
        We sent a confirmation link to <span className="text-stone-100">{email}</span>. Open it within 15 minutes and
        confirm to {purpose}.
      </p>
      <p className="mt-6 text-sm text-stone-500">Nothing yet? Check your spam folder.</p>
    </section>
  )
}

export default function Register() {
  const [form, setForm] = useState(EMPTY)
  const [touched, setTouched] = useState<Partial<Record<keyof RegisterForm, boolean>>>({})
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const statueSlot = useRef<HTMLDivElement>(null)
  const [signingIn, setSigningIn] = useState(false)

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
    },
    onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    const first = Object.keys(errors)[0]
    if (first) return document.getElementById(first)?.focus()
    setSent(true)
  }

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-stone-950 font-serif text-stone-100">
      <StatueField slot={statueSlot} poses={POSES} pose={signingIn ? 1 : 0} />

      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-16">
        <Link to="/" className="font-title text-2xl tracking-[0.2em] transition-colors hover:text-gold">
          RELAY
        </Link>
        <ApiStatus />
      </header>

      <main className="relative mx-auto grid max-w-7xl gap-8 px-6 pb-24 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1fr_minmax(0,34rem)] lg:items-center lg:gap-12 lg:px-16 lg:pb-0">
        <div className="flex flex-col gap-3 [--statue-h:30svh] sm:[--statue-h:52svh] lg:self-start lg:pt-1 lg:[--statue-h:min(84svh,calc(100svh-10.5rem))]">
          <div aria-hidden ref={statueSlot} className="h-(--statue-h)" />
          <p data-no-motes className="flex -translate-x-[calc(var(--statue-h)*0.062)] items-baseline justify-center gap-3">
            <span className="text-xs tracking-[0.2em] text-stone-500 uppercase">Already a member?</span>
            <Link
              to="/login"
              onPointerEnter={() => setSigningIn(true)}
              onPointerLeave={() => setSigningIn(false)}
              onFocus={() => setSigningIn(true)}
              onBlur={() => setSigningIn(false)}
              className="text-lg font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500"
            >
              Sign in
            </Link>
          </p>
        </div>

        <div data-no-motes>
          <h1 className="text-4xl leading-[1.05] sm:text-5xl">
            <span className="font-title">Join the </span>
            <span className="font-bold italic">assembly.</span>
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-stone-400">
            One account for your direct messages and AI conversations. We confirm it by email before your first sign-in.
          </p>

          {sent ? (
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

              <button
                type="submit"
                className="mt-2 inline-flex cursor-pointer items-center gap-3 justify-self-center py-2 text-xl font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500 sm:col-span-2"
              >
                <Laurel />
                Create account
                <Laurel className="-scale-x-100" />
              </button>
            </form>
          )}
        </div>
      </main>

      <Meander />
    </div>
  )
}
