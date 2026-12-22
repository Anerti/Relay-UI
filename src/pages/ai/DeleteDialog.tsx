import { useEffect, useId, useRef } from 'react'
import FormError from '../../components/FormError'
import { focusRing } from '../../components/DashShell'

type Props = {
  open: boolean
  title: string
  pending: boolean
  error?: string
  onCancel: () => void
  onDelete: () => void
}

export default function DeleteDialog({ open, title, pending, error, onCancel, onDelete }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  const copyId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.querySelector<HTMLButtonElement>('[data-cancel]')?.focus()
    }
    if (!open && dialog.open) dialog.close()
    return () => {
      if (dialog.open) dialog.close()
      if (previous?.isConnected) previous.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={headingId}
      aria-describedby={copyId}
      aria-busy={pending}
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onCancel()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md border border-stone-700 bg-stone-950 p-0 font-serif text-stone-100 shadow-2xl backdrop:bg-stone-950/80"
    >
      <div className="p-6">
        <h2 id={headingId} className="text-xl font-bold italic text-balance">
          Delete this conversation?
        </h2>
        <p id={copyId} className="mt-2 text-sm leading-relaxed text-pretty text-stone-400">
          “{title}” and all its messages will be permanently deleted.
        </p>
        <FormError message={error} compact focus />
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            data-cancel
            disabled={pending}
            onClick={onCancel}
            className={`min-h-11 cursor-pointer border border-stone-700 px-4 py-2 text-stone-300 transition-colors hover:border-stone-500 disabled:cursor-wait disabled:opacity-50 ${focusRing}`}
          >
            Keep conversation
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onDelete}
            className={`min-h-11 cursor-pointer border border-red-400/50 px-4 py-2 text-red-300 transition-colors hover:border-red-300 hover:bg-red-400/10 disabled:cursor-wait disabled:opacity-50 ${focusRing}`}
          >
            {pending ? 'Deleting…' : 'Delete conversation'}
          </button>
        </div>
      </div>
    </dialog>
  )
}
