import type { InputHTMLAttributes } from 'react'

type FieldProps = { name: string; label: string; error?: string; hinted?: boolean } & InputHTMLAttributes<HTMLInputElement>

export default function Field({ name, label, error, hinted, ...input }: FieldProps) {
  const described = [error && `${name}-error`, hinted && `${name}-hint`].filter(Boolean).join(' ')
  return (
    <div className="group">
      <label
        htmlFor={name}
        className="font-title text-sm tracking-[0.15em] text-stone-400 transition-colors group-focus-within:text-gold"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={described || undefined}
        className="mt-1 w-full border-b border-stone-700 bg-transparent py-2 text-lg caret-gold outline-none transition-colors hover:border-stone-500 focus:border-gold aria-invalid:border-red-400/70"
        {...input}
      />
      <p id={`${name}-error`} className="mt-1.5 min-h-5 text-sm text-red-300">
        {error}
      </p>
    </div>
  )
}
