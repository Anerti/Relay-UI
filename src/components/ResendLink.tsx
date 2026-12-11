import { useMutation } from '@tanstack/react-query'
import { resendLink } from '../api/auth'
import { actionButton } from './actionButton'
import FormError from './FormError'

type Props = { email: string; flow?: 'register' | 'login' | 'change-email'; centered?: boolean; compact?: boolean }

export default function ResendLink({ email, flow = 'register', centered = false, compact = false }: Props) {
  const resend = useMutation({
    mutationFn: () => resendLink(email, flow === 'register' ? undefined : flow),
  })

  return (
    <div className="mt-6 flex flex-col gap-3">
      <button type="button" onClick={() => resend.mutate()} disabled={resend.isPending} className={`${actionButton} ${centered ? 'mx-auto' : ''}`}>
        {resend.isPending ? 'Resending…' : 'Resend link'}
      </button>
      <p role="status" className="min-h-5 text-sm text-teal-400">
        {resend.isSuccess ? resend.data : ''}
      </p>
      {resend.error && <FormError message={resend.error.message} compact={compact} />}
    </div>
  )
}
