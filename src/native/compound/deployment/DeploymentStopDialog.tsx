import {
  DEPLOYMENT_KEEP_GOING,
  DEPLOYMENT_STOP,
  DEPLOYMENT_STOP_BODY,
  DEPLOYMENT_STOP_TITLE,
} from '../../../headless'
import { ConfirmDialog } from '../../primitives/Modal'

export type DeploymentStopDialogProps = {
  asked: { title: string; step: string; runId: string } | undefined
  onKeepGoing: () => void
  onStop: (runId: string) => void
}

/** Native peer of web's `DeploymentStopDialog`: Stop always asks first. */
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
