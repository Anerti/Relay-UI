import Directory from './users/Directory'
import UserDetail from './users/UserDetail'

export default function Users({ userId, selected }: { userId: string | null; selected?: string }) {
  if (!userId) return <p className="pt-4 text-stone-400">Sign in again to view citizens.</p>
  if (selected) return <UserDetail key={selected} id={selected} me={userId} />
  return <Directory userId={userId} />
}
