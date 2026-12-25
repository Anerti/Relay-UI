import { Link } from 'react-router'
import type { S } from '../../api/types'
import { focusRing } from '../../components/DashShell'
import { fullName } from '../format'

export const BASE = '/dashboard/users'
export const overline = 'font-title text-xs tracking-[0.22em] text-gold uppercase'

const STATUS = { active: 'border-online/40 text-online', locked: 'border-red-400/50 text-red-300', inactive: 'border-stone-700 text-stone-400' }

export const StatusBadge = ({ status, className = '' }: { status: S['UserStatus']; className?: string }) => (
  <span className={`inline-flex shrink-0 items-center gap-1.5 border px-2 py-0.5 text-xs capitalize whitespace-nowrap ${STATUS[status]} ${className}`}>
    <span aria-hidden className={`size-1 bg-current ${status === 'locked' ? 'rotate-45' : 'rounded-full'}`} />
    {status}
  </span>
)

export const RoleMark = ({ role }: { role: S['UserRole'] }) =>
  role === 'superuser' ? (
    <span className="shrink-0 border border-gold/45 px-1.5 font-title text-[0.58rem] tracking-[0.15em] text-gold uppercase">Superuser</span>
  ) : null

export function MessageAction({ user, hero = false }: { user: S['UserListItem']; hero?: boolean }) {
  return (
    <Link
      to={`/dashboard?dm=${user.id}`}
      aria-label={`Message ${fullName(user)}`}
      className={`relative z-10 shrink-0 border text-gold transition-colors hover:border-gold hover:bg-gold/10 ${focusRing} ${
        hero ? 'border-gold/40 px-4 py-2 text-sm' : 'border-gold/40 bg-stone-950/80 px-2.5 py-0.5 text-xs'
      }`}
    >
      Message
    </Link>
  )
}
