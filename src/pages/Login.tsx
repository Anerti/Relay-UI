import { useMutation } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import ApiStatus from '../components/ApiStatus'
import Laurel from '../components/Laurel'
import Meander from '../components/Meander'
import oliveUrl from '../assets/athena-olive.webp'
import owlUrl from '../assets/athena-owl.webp'
import StatueField from '../components/StatueField'
import { Field, Sent } from './Register'

const POSES = [owlUrl, oliveUrl]

export default function Login() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const statueSlot = useRef<HTMLDivElement>(null)
  const [joining, setJoining] = useState(false)

  const id = identifier.trim()
  const isEmail = id.includes('@')
  const errors = {
    identifier: id ? undefined : 'Username or email is required.',
    password: password ? undefined : 'Password is required.',
  }

  const login = useMutation({
    mutationFn: async () => {
      const { error, response } = await api
        .POST('/auth/login', { body: isEmail ? { email: id.toLowerCase(), password } : { username: id, password } })
        .catch(() => {
          throw new Error('Cannot reach the server. Try again.')
        })
      if (response.status === 401) throw new Error('Wrong username, email or password.')
      if (error) throw new Error(error.message || 'Sign-in failed. Try again.')
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    const first = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k])
    if (first) return document.getElementById(first)?.focus()
    login.mutate()
  }

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-stone-950 font-serif text-stone-100">
      <StatueField slot={statueSlot} poses={POSES} pose={joining ? 1 : 0} />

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
            <span className="text-xs tracking-[0.2em] text-stone-500 uppercase">New here?</span>
            <Link
              to="/register"
              onPointerEnter={() => setJoining(true)}
              onPointerLeave={() => setJoining(false)}
              onFocus={() => setJoining(true)}
              onBlur={() => setJoining(false)}
              className="text-lg font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500"
            >
              Create account
            </Link>
          </p>
        </div>

        <div data-no-motes>
          <h1 className="text-4xl leading-[1.05] sm:text-5xl">
            <span className="font-title">Return to the </span>
            <span className="font-bold italic">assembly.</span>
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-stone-400">
            Sign in with your username or email. We confirm every sign-in with a link sent to your inbox.
          </p>

          {login.isSuccess ? (
            <div className="mt-8">
              <Sent email={isEmail ? id.toLowerCase() : 'the email address on your account'} purpose="sign in" />
            </div>
          ) : (
            <form noValidate onSubmit={submit} className="mt-8 grid gap-y-3">
              <Field
                name="identifier"
                label="Username or email"
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                value={identifier}
                error={tried ? errors.identifier : undefined}
                onChange={(e) => setIdentifier(e.target.value)}
              />
              <Field
                name="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                value={password}
                error={tried ? errors.password : undefined}
                onChange={(e) => setPassword(e.target.value)}
              />

              <p role="alert" className="min-h-6 text-center text-red-300">
                {login.error?.message}
              </p>

              <button
                type="submit"
                disabled={login.isPending}
                className="inline-flex cursor-pointer items-center gap-3 justify-self-center py-2 text-xl font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500 disabled:cursor-wait disabled:opacity-60"
              >
                <Laurel />
                {login.isPending ? 'Signing in…' : 'Sign in'}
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
