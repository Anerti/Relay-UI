import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { signIn } from '../api/auth'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import FormError from '../components/FormError'
import Laurel from '../components/Laurel'
import ResendLink from '../components/ResendLink'
import Sent from '../components/Sent'
import UnlockAccount from '../components/UnlockAccount'
import oliveUrl from '../assets/athena-olive.webp'
import owlUrl from '../assets/athena-owl.webp'
import { clearOnEdit } from './clearOnEdit'
import { validateEmail } from './emailRule'

const POSES = [owlUrl, oliveUrl]

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)

  const address = email.trim().toLowerCase()
  const errors = {
    email: validateEmail(email),
    password: password ? undefined : 'Password is required.',
  }

  const login = useMutation({ mutationFn: () => signIn(email, password) })
  const edit = clearOnEdit(login)

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    const first = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k])
    if (first) return document.getElementById(first)?.focus()
    login.mutate()
  }

  return (
    <AuthLayout poses={POSES} prompt="New here?" to="/register" linkLabel="Create account">
      <h1 className="text-4xl leading-[1.05] sm:text-5xl">
        <span className="font-title">Return to the </span>
        <span className="font-bold italic">assembly.</span>
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-stone-400">
        Sign in with your email. We confirm every sign-in with a link sent to your inbox.
      </p>

      {login.isSuccess ? (
        <div className="mt-8">
          <Sent email={address} purpose="sign in">
            <ResendLink email={address} flow="login" />
          </Sent>
        </div>
      ) : (
        <>
          <form noValidate onSubmit={submit} className="mt-8 grid gap-y-3">
            <Field
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              value={email}
              error={tried ? errors.email : undefined}
              onChange={edit(setEmail)}
            />
            <Field
              name="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              error={tried ? errors.password : undefined}
              onChange={edit(setPassword)}
            />

            <FormError message={login.error?.message} />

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
          <UnlockAccount email={address} />
        </>
      )}
    </AuthLayout>
  )
}
