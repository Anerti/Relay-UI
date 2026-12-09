export default function FormError({ message, className }: { message?: string; className?: string }) {
  return (
    <div role="alert" className={`min-h-6 ${className ?? ''}`}>
      {message && <p className="mt-1 mb-2 border-y border-red-400/35 bg-linear-to-b from-red-400/5 to-transparent to-70% py-5 text-center text-xl font-bold italic text-red-300 motion-safe:animate-enter">{message}</p>}
    </div>
  )
}
