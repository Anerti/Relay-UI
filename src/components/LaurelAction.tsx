import { Link } from 'react-router'
import Laurel from './Laurel'

type Props = {
  label: string
  onActive: (on: boolean) => void
  to?: string
  onClick?: () => void
}

const className =
  'inline-flex items-center gap-3 py-2 text-xl font-bold italic transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500'

export default function LaurelAction({ label, onActive, to, onClick }: Props) {
  const handlers = {
    onPointerEnter: () => onActive(true),
    onPointerLeave: () => onActive(false),
    onFocus: () => onActive(true),
    onBlur: () => onActive(false),
  }
  const body = (
    <>
      <Laurel />
      {label}
      <Laurel className="-scale-x-100" />
    </>
  )

  return to ? (
    <Link to={to} {...handlers} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} {...handlers} className={`${className} cursor-pointer`}>
      {body}
    </button>
  )
}
