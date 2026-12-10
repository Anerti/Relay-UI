import { Link } from 'react-router'
import LaurelAction from './LaurelAction'
import type { ErrorAction } from '../pages/errorCopy'

type Props = {
  onPose: (pose: number) => void
  action?: ErrorAction
  align?: 'start' | 'center'
}

const secondaryClass =
  'cursor-pointer py-2 text-sm tracking-[0.2em] text-stone-400 uppercase underline-offset-8 transition-colors hover:text-gold hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500'

export default function ErrorActions({ onPose, action = 'home', align = 'start' }: Props) {
  const hover = (pose: number) => ({
    onPointerEnter: () => onPose(pose),
    onPointerLeave: () => onPose(0),
    onFocus: () => onPose(pose),
    onBlur: () => onPose(0),
  })

  return (
    <div data-no-motes className={`flex flex-wrap items-center gap-x-8 gap-y-2 ${align === 'center' ? 'justify-center' : ''}`}>
      {action === 'retry' ? (
        <LaurelAction
          label="Try again"
          onClick={() => window.location.reload()}
          onActive={(on) => onPose(on ? 1 : 0)}
        />
      ) : action === 'sign-in' ? (
        <LaurelAction to="/login" label="Sign in" onActive={(on) => onPose(on ? 2 : 0)} />
      ) : (
        <LaurelAction to="/" label="Return home" onActive={(on) => onPose(on ? 1 : 0)} />
      )}
      {action !== 'home' && (
        <Link to="/" {...hover(action === 'sign-in' ? 1 : 2)} className={secondaryClass}>
          Return home
        </Link>
      )}
    </div>
  )
}
