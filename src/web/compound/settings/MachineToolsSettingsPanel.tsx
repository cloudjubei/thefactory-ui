import { MACHINE_TOOLS_SETTINGS as TEXT, type MachineToolRowView } from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import ToneBadge from '../chips/ToneBadge'

export interface MachineToolsSettingsPanelProps {
  lead: string
  /** Undefined until they are read. */
  rows: MachineToolRowView[] | undefined
  loadError?: string
  actionError?: string
  onRetry: () => void
  onAction: (toolId: string) => void
}

/**
 * "Tools on this Mac": one row per tool the project's or group's checks and
 * deployments need — why, the version this Mac has against the one needed,
 * its state, and the button that opens its update. Native peer:
 * `native/compound/settings/MachineToolsSettingsPanel`.
 */
export function MachineToolsSettingsPanel({
  lead,
  rows,
  loadError,
  actionError,
  onRetry,
  onAction,
}: MachineToolsSettingsPanelProps) {
  return (
    <section className="flex max-w-3xl flex-col gap-3" data-testid="machine-tools-settings">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{TEXT.title}</h3>
        <p className="text-sm text-(--text-secondary)">{lead}</p>
      </div>
      {actionError ? <Alert>{actionError}</Alert> : null}
      {loadError && !rows ? (
        <div className="flex items-center gap-2">
          <Alert className="flex-1">{loadError}</Alert>
          <Button variant="secondary" onClick={onRetry}>
            {TEXT.retry}
          </Button>
        </div>
      ) : !rows ? (
        <p className="text-sm text-(--text-secondary)">{TEXT.loading}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-(--text-secondary)">{TEXT.empty}</p>
      ) : (
        <ul className="overflow-hidden rounded-lg border border-(--border-subtle)" role="list">
          {rows.map((row) => (
            <li
              key={row.toolId}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-(--border-subtle) px-3.5 py-2.5 last:border-b-0"
            >
              <div className="min-w-0 flex-1 basis-48">
                <div className="text-sm font-medium text-(--text-primary)">{row.name}</div>
                <div className="text-xs text-(--text-secondary)">{row.why}</div>
                {row.usedBy ? (
                  <div className="text-xs text-(--text-secondary)">{row.usedBy}</div>
                ) : null}
                {row.hint ? (
                  <div className="text-xs text-(--text-secondary)">{row.hint}</div>
                ) : null}
              </div>
              <span className="w-28 shrink-0 font-mono text-xs text-(--text-primary)">
                {row.version}
              </span>
              <ToneBadge tone={row.chip.tone}>{row.chip.label}</ToneBadge>
              {row.actionLabel ? (
                <Button size="sm" onClick={() => onAction(row.toolId)}>
                  {row.actionLabel}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
