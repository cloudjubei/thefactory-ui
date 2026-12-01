import {
  DEPLOYMENT_KEEP_GOING,
  DEPLOYMENT_STOP,
  DEPLOYMENT_STOP_BODY,
  DEPLOYMENT_STOP_TITLE,
} from '../../../headless'
import { ConfirmDialog } from '../../primitives/Modal'

export type DeploymentStopDialogProps = {
  /** Whose deployment would stop, and the step it is at; nothing shown when absent. */
  asked: { title: string; step: string; runId: string } | undefined
  onKeepGoing: () => void
  onStop: (runId: string) => void
}

/** Stop always asks first: what stops where, and that what is done stays done. */
export default function DeploymentStopDialog({
  asked,
  onKeepGoing,
  onStop,
}: DeploymentStopDialogProps) {
  return (
    <ConfirmDialog
      isOpen={asked !== undefined}
      onClose={onKeepGoing}
      onConfirm={() => {
        if (asked) onStop(asked.runId)
      }}
      title={asked ? DEPLOYMENT_STOP_TITLE(asked.title) : undefined}
      description={asked ? DEPLOYMENT_STOP_BODY(asked.step) : undefined}
      confirmLabel={DEPLOYMENT_STOP}
      cancelLabel={DEPLOYMENT_KEEP_GOING}
      destructive
    />
  )
}
