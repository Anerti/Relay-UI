import type { InputHTMLAttributes, ReactNode } from 'react'

export type FieldProps = {
  name: string
  label: string
  error?: string
  hinted?: boolean
  compact?: boolean
  action?: ReactNode
  serifLabel?: boolean
} & InputHTMLAttributes<HTMLInputElement>

export default function Field({
  name,
  label,
  error,
  hinted,
  compact,
  action,
  serifLabel = false,
  ...input
}: FieldProps) {
  const described = [error && `${name}-error`, hinted && `${name}-hint`].filter(Boolean).join(' ')
  return (
    <div className="group">
      <label
        htmlFor={name}
        className={`${
          serifLabel
            ? 'font-serif text-xs tracking-[0.16em] uppercase'
            : 'font-title text-sm tracking-[0.15em]'
        } text-stone-400 transition-colors group-focus-within:text-gold`}
      >
        {label}
      </label>
      <div className={action ? 'relative' : undefined}>
        <input
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={described || undefined}
          className={`mt-1 w-full border-b border-stone-700 bg-transparent py-2 text-lg caret-gold outline-none transition-colors hover:border-stone-500 focus:border-gold aria-invalid:border-red-400/70 ${action ? 'pr-14' : ''}`}
          {...input}
        />
        {action && <span className="absolute inset-y-0 right-0 flex items-center">{action}</span>}
      </div>
      <p id={`${name}-error`} className={`mt-1.5 text-sm text-red-300 ${compact ? '' : 'min-h-5'}`}>
        {error}
      </p>
    </div>
  )
}
