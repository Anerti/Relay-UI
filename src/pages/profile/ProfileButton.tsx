import type { ButtonHTMLAttributes } from 'react'
import { focusRing } from '../../components/DashShell'

const BUTTON = {
  primary:
    'border border-gold/40 px-4 font-bold italic text-gold hover:border-gold hover:bg-gold/10 disabled:cursor-default disabled:border-stone-700 disabled:text-stone-600',
  solid:
    'border border-gold bg-gold px-5 font-bold italic text-stone-950 hover:border-gold hover:bg-gold/90 disabled:cursor-default disabled:border-stone-700 disabled:bg-stone-800 disabled:text-stone-600',
  secondary:
    'border border-stone-700 px-4 text-stone-300 hover:border-stone-500 hover:text-stone-100 disabled:cursor-default disabled:border-stone-800 disabled:text-stone-600',
  danger:
    'border border-red-400/50 px-4 font-bold italic text-red-300 enabled:hover:border-red-400 enabled:hover:bg-red-400/10 disabled:cursor-default disabled:border-stone-700 disabled:text-stone-600',
  ghost: 'px-2 text-stone-400 hover:text-stone-100 disabled:cursor-default disabled:text-stone-600',
} as const

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  centered?: boolean
  variant?: keyof typeof BUTTON
}

export default function ProfileButton({ centered = true, variant = 'primary', children, className = '', type = 'button', ...button }: Props) {
  return (
    <button
      {...button}
      type={type}
      className={`${centered ? 'mx-auto' : ''} inline-flex min-h-11 cursor-pointer items-center justify-center text-sm transition-colors ${focusRing} ${BUTTON[variant]} ${className}`}
    >
      {children}
    </button>
  )
}
