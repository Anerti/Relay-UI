export default function Laurel({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 40" className={`laurel h-9 w-5 shrink-0 text-gold ${className}`} fill="currentColor" aria-hidden>
      <path d="M18 38 C8 30 6 18 12 2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <ellipse cx="9" cy="30" rx="2" ry="4.5" transform="rotate(-50 9 30)" />
      <ellipse cx="7" cy="21" rx="2" ry="4.5" transform="rotate(-30 7 21)" />
      <ellipse cx="8" cy="12" rx="1.8" ry="4" transform="rotate(-15 8 12)" />
      <ellipse cx="16" cy="25" rx="1.8" ry="4" transform="rotate(35 16 25)" />
      <ellipse cx="15" cy="15" rx="1.6" ry="3.6" transform="rotate(25 15 15)" />
    </svg>
  )
}
