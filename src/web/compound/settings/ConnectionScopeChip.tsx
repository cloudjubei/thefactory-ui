import { CONNECTION_SCOPE_COPY } from '../../../headless'

export type ConnectionScopeChipProps = {
  /** Who uses the connection, as a short line. */
  label: string
  /** Opens the Used by editor; without it the chip only says who uses the connection. */
  onPress?: () => void
}

/** A connection's Used by on its row: a pill that opens the editor where it can be changed. */
export default function ConnectionScopeChip({ label, onPress }: ConnectionScopeChipProps) {
  const className =
    'inline-flex max-w-full items-center gap-1 rounded-full border border-(--border-subtle) px-2 py-0.5 text-[11px] text-(--text-secondary)'
  const content = (
    <>
      <span className="shrink-0 text-(--text-muted)">{CONNECTION_SCOPE_COPY.usedBy}</span>
      <span className="truncate text-(--text-primary)">{label}</span>
    </>
  )
  if (!onPress) return <span className={className}>{content}</span>
  return (
    <button
      type="button"
      onClick={onPress}
      title={`${CONNECTION_SCOPE_COPY.usedBy}: ${label}`}
      className={`${className} hover:border-(--border-default) hover:text-(--text-primary)`}
    >
      {content}
    </button>
  )
}
