import { Link } from 'react-router'
import ApiStatus from './ApiStatus'

export default function SiteHeader() {
  return (
    <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 pt-10 pb-6 lg:px-16">
      <Link to="/" className="font-title text-2xl tracking-[0.2em] transition-colors hover:text-gold">
        RELAY
      </Link>
      <ApiStatus />
    </header>
  )
}
