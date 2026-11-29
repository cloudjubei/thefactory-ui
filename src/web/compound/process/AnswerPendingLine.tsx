import Spinner from '../../primitives/Spinner'

/**
 * A review's answer on its way, in place of its answers until the host
 * replies: what the answer is doing now, with a spinner. Read out as it
 * appears.
 */
export default function AnswerPendingLine({ line }: { line: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-muted) px-3 py-2.5 text-[13px] font-medium text-(--text-primary)"
    >
      <Spinner size={14} />
      <span>{line}</span>
    </div>
  )
}
