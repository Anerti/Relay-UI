import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react'
import ProfileButton from './ProfileButton'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function LeaveDialog({ open, onStay, onLeave }: { open: boolean; onStay: () => void; onLeave: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panel.current?.querySelector<HTMLElement>('button')?.focus()
    return () => {
      if (previous?.isConnected) previous.focus()
    }
  }, [open])

  if (!open) return null

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onStay()
      return
    }
    if (event.key !== 'Tab' || !panel.current) return
    const focusable = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const first = focusable[0]
    const last = focusable.at(-1)
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const backdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onStay()
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-stone-950/80 p-4"
      onClick={backdrop}
      onKeyDown={keyDown}
    >
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-title"
        aria-describedby="unsaved-copy"
        className="w-full max-w-sm border border-stone-700 bg-stone-950 p-6 shadow-2xl"
      >
        <h2 id="unsaved-title" className="text-xl font-bold italic">
          Discard unsaved changes?
        </h2>
        <p id="unsaved-copy" className="mt-2 text-sm leading-relaxed text-stone-400">
          Your profile edits haven’t been saved.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <ProfileButton variant="secondary" centered={false} onClick={onStay}>
            Stay
          </ProfileButton>
          <ProfileButton variant="danger" centered={false} onClick={onLeave}>
            Discard and leave
          </ProfileButton>
        </div>
      </div>
    </div>
  )
}
