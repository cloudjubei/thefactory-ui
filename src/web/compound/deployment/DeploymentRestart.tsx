import type { ReactNode } from 'react'
import type { DeploymentRestartView, LaunchModelChipSlot } from '../../../headless'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'

export type DeploymentRestartProps = {
  restart: DeploymentRestartView
  modelChip: LaunchModelChipSlot
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  onToggleSkip: (stepId: string) => void
  onStart: () => void
}

/**
 * Start again of a stopped or failed run, in its place: its optional steps
 * as that run had them, to turn on or off, the agent, and Start again.
 */
export default function DeploymentRestart({
  restart,
  modelChip,
  renderModelChip,
  onToggleSkip,
  onStart,
}: DeploymentRestartProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border-subtle) pt-2.5">
      <div className="flex flex-wrap gap-4">
        {restart.optionalSteps.map((step) => (
          <Switch
            key={step.id}
            checked={step.state !== 'skipped'}
            onCheckedChange={() => onToggleSkip(step.id)}
            label={step.title}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {renderModelChip ? renderModelChip(modelChip) : null}
        <Button variant="run" size="sm" disabled={!restart.canStart} onClick={onStart}>
          {restart.label}
        </Button>
      </div>
    </div>
  )
}
