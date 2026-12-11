import { useEffect, useRef } from 'react'

type Props = {
  message?: string
  className?: string
  compact?: boolean
  focus?: boolean
}

export default function FormError({ message, className, compact = false, focus = false }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (message && focus) ref.current?.focus()
  }, [message, focus])

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={focus ? -1 : undefined}
      className={`${compact ? 'min-h-0' : 'min-h-6'} ${className ?? ''}`}
    >
      {message && (
        <p
          className={`motion-safe:animate-enter text-red-300 ${
            compact
              ? 'mt-2 border-l-2 border-red-400/50 bg-red-400/5 py-2 pr-2 pl-3 text-sm'
              : 'mt-1 mb-2 border-y border-red-400/35 bg-linear-to-b from-red-400/5 to-transparent to-70% py-5 text-center text-xl font-bold italic'
          }`}
        >
          {message}
        </p>
      )}
    </div>
  )
}
