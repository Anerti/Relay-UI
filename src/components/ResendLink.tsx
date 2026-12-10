import { useMutation } from '@tanstack/react-query'
import { resendLink } from '../api/auth'
import FormError from './FormError'

type Props = { email: string; flow?: 'register' | 'login' }

const action =
  'cursor-pointer self-start border border-gold/40 px-4 py-1.5 text-sm text-gold transition-colors hover:border-gold hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500 disabled:cursor-wait disabled:opacity-60'

export default function ResendLink({ email, flow = 'register' }: Props) {
  const resend = useMutation({ mutationFn: () => resendLink(email, flow === 'login' ? 'login' : undefined) })

  return (
    <div className="mt-6 flex flex-col items-start gap-3">
      <button type="button" onClick={() => resend.mutate()} disabled={resend.isPending} className={action}>
        {resend.isPending ? 'Resending…' : 'Resend link'}
      </button>
      <p role="status" className="min-h-5 text-sm text-teal-400">
        {resend.isSuccess ? resend.data : ''}
      </p>
      {resend.error && <FormError message={resend.error.message} />}
    </div>
  )
}
