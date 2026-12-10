import { useMutation } from '@tanstack/react-query'
import { useId, useState, type FormEvent } from 'react'
import { unlockAccount } from '../api/auth'
import { validateEmail } from '../pages/emailRule'
import Field from './Field'
import FormError from './FormError'

type Props = { email?: string }

const action =
  'cursor-pointer self-start border border-gold/40 px-4 py-1.5 text-sm text-gold transition-colors hover:border-gold hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500 disabled:cursor-wait disabled:opacity-60'

export default function UnlockAccount({ email = '' }: Props) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(email)
  const [tried, setTried] = useState(false)
  const fieldId = useId()
  const panelId = useId()
  const unlock = useMutation({ mutationFn: () => unlockAccount(value) })
  const error = tried ? validateEmail(value) : undefined

  function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (validateEmail(value)) return document.getElementById(fieldId)?.focus()
    unlock.mutate()
  }

  return (
    <section className="mt-8 border border-stone-800">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm text-stone-400 transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500"
      >
        <span className="flex items-center gap-3">
          <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
          Locked out of your account?
        </span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={`size-3 shrink-0 motion-safe:transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M3 6l5 5 5-5" />
        </svg>
      </button>
      {open && (
        <form
          id={panelId}
          noValidate
          onSubmit={submit}
          className="flex flex-col gap-3 border-t border-stone-800 px-4 py-4"
        >
          <p className="text-sm text-stone-500">
            Enter the email address on the account. We will send a link that unlocks it.
          </p>
          <Field
            name={fieldId}
            label="Email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            autoFocus
            value={value}
            error={error}
            onChange={(e) => {
              setValue(e.target.value)
              if (unlock.isError) unlock.reset()
            }}
          />
          <FormError message={unlock.error?.message} />
          <button type="submit" disabled={unlock.isPending} className={action}>
            {unlock.isPending ? 'Sending…' : 'Send unlock link'}
          </button>
          <p role="status" className="min-h-5 text-sm text-teal-400">
            {unlock.isSuccess ? unlock.data : ''}
          </p>
        </form>
      )}
    </section>
  )
}
