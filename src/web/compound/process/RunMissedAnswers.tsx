import { causeMissedLine, SUPERVISOR_CAUSE_COPY, type CauseMissedRun } from '../../../headless'
import Alert from '../../primitives/Alert'

export type RunMissedAnswersProps = {
  missed: readonly CauseMissedRun[]
  onClose: (runId: string) => void
  /** Open the run that missed the answer; without it the line only says so. */
  onOpenRun?: (run: CauseMissedRun) => void
}

/**
 * On the page of a run answered for several at once: each run that did not
 * take the answer, by name, until its line is closed. One that had moved on
 * is told quietly; one the answer did not get through to as an error. Native
 * peer: `native/compound/process/RunMissedAnswers`.
 */
export default function RunMissedAnswers({ missed, onClose, onOpenRun }: RunMissedAnswersProps) {
  return missed.map((run) => (
    <Alert
      key={run.runId}
      variant={run.why === 'moved-on' ? 'info' : 'error'}
      onDismiss={() => onClose(run.runId)}
      className="mx-3 mt-3"
    >
      <span>{causeMissedLine(run)} </span>
      {onOpenRun ? (
        <button type="button" className="font-medium underline" onClick={() => onOpenRun(run)}>
          {SUPERVISOR_CAUSE_COPY.openRun}
        </button>
      ) : null}
    </Alert>
  ))
}
