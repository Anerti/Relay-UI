import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { deleteAccount } from '../../api/users'
import { token } from '../../api/client'
import Field from '../../components/Field'
import FormError from '../../components/FormError'
import ProfileButton from './ProfileButton'
import ProfileCard from './ProfileCard'

export default function DeleteCard({ user }: { user: { id: string; username: string } }) {
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [phrase, setPhrase] = useState('')
  const confirmed = phrase.trim() === user.username
  const remove = useMutation({
    mutationFn: () => deleteAccount(user.id),
    onSuccess: () => {
      token.clear()
      navigate('/', { replace: true })
    },
  })

  return (
    <ProfileCard danger title="Danger zone" section="delete">
      <div className="max-w-2xl">
        <p className="leading-relaxed text-stone-400">
          This permanently deletes your account as soon as you confirm, and it cannot be undone. We’ll send a notification
          to your account email. Your hosts and activity logs are retained, detached from your account.
        </p>
        {confirming ? (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              if (confirmed) remove.mutate()
            }}
            className="mt-5 border border-red-400/30 p-5"
          >
            <p className="text-stone-300">
              Type <span className="font-mono text-red-300">{user.username}</span> to confirm.
            </p>
            <div className="mt-3">
              <Field
                name="confirm-delete"
                label="Confirmation"
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="none"
                placeholder={user.username}
                value={phrase}
                maxLength={50}
                disabled={remove.isPending}
                serifLabel
                compact
                onChange={(e) => {
                  setPhrase(e.target.value)
                  remove.reset()
                }}
              />
            </div>
            <FormError message={remove.error?.message} compact focus />
            <div className="mt-4 flex flex-wrap items-center justify-start gap-3">
              <ProfileButton type="submit" variant="danger" disabled={!confirmed || remove.isPending} centered={false}>
                {remove.isPending ? 'Deleting…' : 'Delete my account'}
              </ProfileButton>
              <ProfileButton
                variant="secondary"
                centered={false}
                disabled={remove.isPending}
                onClick={() => {
                  setConfirming(false)
                  setPhrase('')
                  remove.reset()
                }}
              >
                Cancel
              </ProfileButton>
            </div>
          </form>
        ) : (
          <ProfileButton variant="danger" centered={false} className="mt-5" onClick={() => setConfirming(true)}>
            Delete my account
          </ProfileButton>
        )}
      </div>
    </ProfileCard>
  )
}
