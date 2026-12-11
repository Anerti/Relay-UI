import { Avatar } from '../../components/DashShell'
import { formatDate } from './dates'
import type { ProfileUser } from './types'

const statusLabel = (status: ProfileUser['userStatus']) => status.charAt(0).toUpperCase() + status.slice(1)
const fullName = (user: ProfileUser) => `${user.firstName} ${user.lastName}`

const STATUS = {
  active: { badge: 'border-teal-500/40 bg-teal-500/10 text-teal-300', mark: 'bg-teal-400', ring: 'ring-teal-500/50' },
  inactive: { badge: 'border-stone-700 bg-stone-950/70 text-stone-400', mark: 'bg-stone-500', ring: 'ring-stone-700' },
  locked: { badge: 'border-red-400/40 bg-red-400/10 text-red-300', mark: 'bg-red-400', ring: 'ring-red-400/50' },
} satisfies Record<ProfileUser['userStatus'], { badge: string; mark: string; ring: string }>

function StatusSeal({ status }: { status: ProfileUser['userStatus'] }) {
  const tone = STATUS[status]

  return (
    <span
      aria-label={`Account status: ${status}`}
      className={`inline-flex min-h-8 items-center gap-2 border px-3 py-1 text-[0.65rem] tracking-[0.2em] uppercase ${tone.badge}`}
    >
      <span aria-hidden className={`size-1.5 rotate-45 ${tone.mark}`} />
      {statusLabel(status)}
    </span>
  )
}

export default function IdentityHeader({ user }: { user: ProfileUser }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-y border-stone-800 bg-stone-950/70 px-5 py-4">
      <div className="flex min-w-0 items-center gap-4">
        <span
          aria-hidden
          className={`grid shrink-0 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-stone-950 ${STATUS[user.userStatus].ring}`}
        >
          <Avatar name={fullName(user)} size="lg" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-title text-lg tracking-[0.18em] uppercase sm:text-xl">{fullName(user)}</p>
          <p className="mt-1 truncate text-sm text-stone-400">
            @{user.username} · Member since {formatDate(user.createdAt)}
          </p>
        </div>
      </div>
      <StatusSeal status={user.userStatus} />
    </header>
  )
}
