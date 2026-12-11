import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { confirm, isFlow, type Flow } from '../api/auth'
import AuthLayout from '../components/AuthLayout'
import Laurel from '../components/Laurel'
import oliveUrl from '../assets/athena-olive.webp'
import owlUrl from '../assets/athena-owl.webp'

const POSES = [oliveUrl, owlUrl]

const COPY: Record<Flow, { lead: string; word: string; text: string; done?: string }> = {
  register: { lead: 'Join the ', word: 'assembly.', text: 'Confirm your email address to activate your account.' },
  login: { lead: 'Return to the ', word: 'assembly.', text: 'Confirm this sign-in to open your account.' },
  'unlock-account': {
    lead: 'Reopen the ',
    word: 'gates.',
    text: 'Confirm to unlock your account.',
    done: 'Your account is unlocked. Sign in to continue.',
  },
  'change-email': {
    lead: 'A new ',
    word: 'address.',
    text: "Confirm to make this your account's email address.",
    done: 'Your email address is changed. Use it the next time you sign in.',
  },
}

export default function Verify() {
  const { flow, token: code } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const verify = useMutation({
    mutationFn: () => confirm(flow as Flow, code!),
    onSuccess: (signedIn) => {
      if (signedIn) navigate('/dashboard', { replace: true })
      else if (flow === 'change-email') void queryClient.invalidateQueries({ queryKey: ['user'] })
    },
  })

  if (!isFlow(flow) || !code) return <Navigate to="/" replace />
  const copy = COPY[flow]

  return (
    <AuthLayout poses={POSES} prompt="Already a member?" to="/login" linkLabel="Sign in">
      <h1 className="text-4xl leading-[1.05] sm:text-5xl">
        <span className="font-title">{copy.lead}</span>
        <span className="font-bold italic">{copy.word}</span>
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-stone-400">{copy.text}</p>

      <section className="mt-8 grid justify-items-center gap-4 border-y border-gold/30 py-10 text-center">
        {verify.isSuccess && copy.done ? (
          <>
            <p className="text-lg text-stone-100">{copy.done}</p>
            <Link
              to="/login"
              className="text-xl font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            <p role="alert" className="min-h-6 text-red-300">
              {verify.error?.message}
            </p>
            <button
              type="button"
              onClick={() => verify.mutate()}
              disabled={verify.isPending || verify.isSuccess}
              className="inline-flex cursor-pointer items-center gap-3 py-2 text-xl font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500 disabled:cursor-wait disabled:opacity-60"
            >
              <Laurel />
              {verify.isPending ? 'Confirming…' : 'Confirm'}
              <Laurel className="-scale-x-100" />
            </button>
            <p className="text-sm text-stone-500">This link works once and expires 15 minutes after it was sent.</p>
          </>
        )}
      </section>
    </AuthLayout>
  )
}
