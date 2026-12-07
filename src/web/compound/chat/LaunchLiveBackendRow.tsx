import { LIVE_BACKEND_COPY, type LaunchLiveBackendView } from '../../../headless'
import { Switch } from '../../primitives/Switch'

export type LaunchLiveBackendRowProps = {
  view: LaunchLiveBackendView
  /** The feature the box is for, named on the switch. */
  title: string
  onToggle: () => void
  busy?: boolean
}

/**
 * The launch card's "Live backend" box for one feature: the switch, the live
 * tests that reach the change (or the one focused test past the cap) and what
 * they cost. Offered only where the preview names live tests.
 * Native peer: `native/compound/chat/LaunchLiveBackendRow`.
 */
export default function LaunchLiveBackendRow({
  view,
  title,
  onToggle,
  busy = false,
}: LaunchLiveBackendRowProps) {
  return (
    <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 p-0 text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {LIVE_BACKEND_COPY.title}
      </legend>
      <Switch
        checked={view.on}
        onCheckedChange={onToggle}
        label={LIVE_BACKEND_COPY.toggle}
        ariaLabel={`${LIVE_BACKEND_COPY.toggle}: ${title}`}
        disabled={busy}
      />
      {view.line ? (
        <span className="text-[11.5px] text-(--text-secondary)">{view.line}</span>
      ) : null}
      {view.specs.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {view.specs.map((spec) => (
            <li
              key={spec}
              title={spec}
              className="min-w-0 font-mono text-[11px] text-(--text-secondary) [overflow-wrap:anywhere]"
            >
              {spec}
            </li>
          ))}
        </ul>
      ) : null}
      {view.cost ? (
        <span className="rounded bg-(--status-review-soft-bg) px-2 py-1 text-[11px] text-(--status-review-soft-fg)">
          {view.cost}
        </span>
      ) : null}
    </fieldset>
  )
}
