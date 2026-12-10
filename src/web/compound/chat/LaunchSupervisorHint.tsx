import { RUN_SUPERVISOR_COPY } from '../../../headless/utils/runSupervisorConstants'

export type LaunchSupervisorHintProps = { on: boolean }

/** Under a launch card's chips, while its Supervisor switch is off: what that means. */
export default function LaunchSupervisorHint({ on }: LaunchSupervisorHintProps) {
  if (on) return null
  return (
    <p className="text-[11.5px] text-(--text-secondary)" data-testid="launch-supervisor-hint">
      {RUN_SUPERVISOR_COPY.hintOff}
    </p>
  )
}
