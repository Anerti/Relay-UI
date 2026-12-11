import ProfileButton from './ProfileButton'

export default function LeaveDialog({ open, onStay, onLeave }: { open: boolean; onStay: () => void; onLeave: () => void }) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-stone-950/80 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onStay()
      }}
    >
      <div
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
          <ProfileButton variant="secondary" centered={false} onClick={onStay} autoFocus>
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
