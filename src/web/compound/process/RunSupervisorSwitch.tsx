import { runSupervisorView } from '../../../headless/utils/runSupervisor'

export type RunSupervisorSwitchProps = {
  on: boolean
  /** Switch it; absent where it only shows — a run that has ended. */
  onSwitch?: (enabled: boolean) => void
  disabled?: boolean
}

/**
 * A run's Supervisor switch, as a chip beside its manager and model chips — on
 * its launch card and in its page's head. Off, the scope's supervisor leaves
 * the run to the person.
 */
export function RunSupervisorSwitch({ on, onSwitch, disabled = false }: RunSupervisorSwitchProps) {
  const view = runSupervisorView(on)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={view.on}
      aria-label={view.label}
      title={view.hint}
      disabled={!onSwitch || disabled}
      onClick={() => onSwitch?.(!view.on)}
      data-testid="run-supervisor-switch"
      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-(--border-subtle) px-2 text-[11px] text-(--text-secondary) enabled:hover:bg-(--surface-hover)"
    >
      <span
        aria-hidden
        className="size-2 rounded-full"
        style={{ background: view.on ? 'var(--status-done-fg)' : 'var(--status-empty-fg)' }}
      />
      {view.label}
    </button>
  )
}
