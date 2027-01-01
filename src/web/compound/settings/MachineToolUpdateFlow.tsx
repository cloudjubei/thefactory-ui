import type { MachineToolFlowView } from '../../../headless'
import { Button } from '../../primitives/Button'
import ToneBadge from '../chips/ToneBadge'

export interface MachineToolUpdateFlowProps {
  view: MachineToolFlowView
  onPrimary: () => void
  onSecondary: () => void
}

/**
 * One tool update, step by step: confirm what happens, wait for the person
 * in the App Store (or show the install's progress), then the checks that ran
 * again. Shown in a dialog from the Tools tab. Native peer:
 * `native/compound/settings/MachineToolUpdateFlow`.
 */
export function MachineToolUpdateFlow({
  view,
  onPrimary,
  onSecondary,
}: MachineToolUpdateFlowProps) {
  return (
    <div className="flex flex-col gap-3" data-testid={`machine-tool-flow-${view.step}`}>
      {view.chip || view.status ? (
        <div className="flex flex-wrap items-center gap-2">
          {view.chip ? <ToneBadge tone={view.chip.tone}>{view.chip.label}</ToneBadge> : null}
          {view.status ? (
            <span className="text-sm text-(--text-primary)">{view.status}</span>
          ) : null}
        </div>
      ) : null}
      {view.command ? (
        <pre className="m-0 whitespace-pre-wrap rounded-md bg-(--surface-muted) p-3 font-mono text-xs text-(--text-primary)">
          {view.command}
        </pre>
      ) : null}
      {view.disk ? (
        <div className="text-sm text-(--text-secondary)" data-testid="machine-tool-flow-disk">
          {view.disk}
        </div>
      ) : null}
      {view.diskShort ? (
        <div className="text-sm text-(--status-stuck-soft-fg)" role="alert">
          {view.diskShort}
        </div>
      ) : null}
      {view.percent !== undefined ? (
        <div
          className="h-2 overflow-hidden rounded-full bg-(--surface-muted)"
          role="progressbar"
          aria-valuenow={view.percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-2 bg-(--accent-primary)" style={{ width: `${view.percent}%` }} />
        </div>
      ) : null}
      {view.lastLine ? (
        <div className="truncate font-mono text-xs text-(--text-secondary)">{view.lastLine}</div>
      ) : null}
      {view.lines.length > 0 ? (
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-(--text-primary)">
          {view.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      {view.checks.length > 0 ? (
        <ul className="m-0 flex flex-col gap-1 pl-5 text-sm" role="list">
          {view.checks.map((check) => (
            <li key={check.label} className="flex items-center gap-2" title={check.summary}>
              <ToneBadge tone={check.passed ? 'done' : 'stuck'}>
                {check.passed ? '✓' : '✗'}
              </ToneBadge>
              <span className="text-(--text-primary)">{check.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onSecondary}>
          {view.secondaryLabel}
        </Button>
        {view.primaryLabel ? (
          <Button onClick={onPrimary} disabled={!!view.primaryDisabled}>
            {view.primaryLabel}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
