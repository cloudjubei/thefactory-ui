import { useProcessRun } from '../../../../headless'
import Alert from '../../../primitives/Alert'
import RunPendingChanges from '../RunPendingChanges'

export type GroupLegChangesProps = {
  runId: string
  /** The repo's name, above its changes. */
  name: string
}

/**
 * A leg's changes not started, read live from its run, with the same start
 * and withdraw its own run page offers — so the group sign-off can be cleared
 * where the person decides it.
 */
export default function GroupLegChanges({ runId, name }: GroupLegChangesProps) {
  const { run, startChanges, withdrawChange, actionError } = useProcessRun(runId)
  if (!run) return null
  return (
    <div className="flex flex-col">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {name}
      </span>
      <RunPendingChanges run={run} onStart={startChanges} onRemove={withdrawChange} />
      {actionError ? (
        <div className="mx-3">
          <Alert variant="error">{actionError}</Alert>
        </div>
      ) : null}
    </div>
  )
}
