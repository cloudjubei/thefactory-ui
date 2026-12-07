import type { UseSupervisor } from '../../../headless/hooks/useSupervisor'
import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import { supervisorButtonView } from '../../../headless/utils/supervisorDrawer'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { IconShieldCheck } from '../../icons'

export type SupervisorButtonProps = {
  supervisor: Pick<UseSupervisor, 'view'>
  /** The scope's queue hook, for the run slots it reads. */
  queue: Pick<UseWorkQueue, 'view'>
  /** Its drawer is open. */
  open: boolean
  onToggle: () => void
}

/**
 * The supervisor's pill for a page header: on or off, the slots in use, and
 * the asks waiting for the person; pressed while its drawer is open. Native
 * peer: `native/compound/supervisor/SupervisorButton`.
 */
export default function SupervisorButton({
  supervisor,
  queue,
  open,
  onToggle,
}: SupervisorButtonProps) {
  const view = supervisorButtonView(supervisor.view, queue.view)
  return (
    <button
      type="button"
      aria-label={view.label}
      aria-expanded={open}
      aria-pressed={open}
      onClick={onToggle}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border pr-3 pl-2.5 text-[13px] text-(--text-primary) ${
        open
          ? 'border-(--accent-primary) bg-(--accent-soft-bg)'
          : 'border-(--border-default) bg-(--surface-raised) hover:bg-(--surface-hover)'
      }`}
    >
      <IconShieldCheck className="size-4 text-(--color-teal-600)" />
      <span>{SUPERVISOR_DRAWER_COPY.title}</span>
      <span
        data-on={view.on}
        aria-hidden
        className="size-2 rounded-full"
        style={{ background: view.on ? 'var(--status-done-bg)' : 'var(--text-muted)' }}
      />
      {view.slots ? (
        <span className="text-[12px] text-(--text-muted) tabular-nums">{view.slots}</span>
      ) : null}
      {view.asks > 0 ? (
        <span
          aria-hidden
          className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
          style={{ background: 'var(--status-on_hold-bg)', color: 'var(--status-on_hold-fg)' }}
        >
          {view.asks}
        </span>
      ) : null}
    </button>
  )
}
