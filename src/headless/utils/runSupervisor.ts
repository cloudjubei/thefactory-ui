import type { ProcessRun } from 'thefactory-tools/types'
import { RUN_SUPERVISOR_COPY } from './runSupervisorConstants'
import type { LaunchSupervisorMetadata, RunSupervisorView } from './runSupervisorTypes'

/** Whether the scope's supervisor handles a run: unless it was switched off. Pure. */
export function runSupervisorOn(run: Pick<ProcessRun, 'supervisorOff'> | undefined): boolean {
  return !run?.supervisorOff
}

/** The switch as it shows, on or off. Pure. */
export function runSupervisorView(on: boolean): RunSupervisorView {
  return on
    ? { on, label: RUN_SUPERVISOR_COPY.on, hint: RUN_SUPERVISOR_COPY.hintOn }
    : { on, label: RUN_SUPERVISOR_COPY.off, hint: RUN_SUPERVISOR_COPY.hintOff }
}

/** The run as it reads once switched, at `at` — shown at once, before the host answers. Pure. */
export function withRunSupervisor<T extends Pick<ProcessRun, 'supervisorOff'>>(
  run: T,
  enabled: boolean,
  at: number,
): T {
  if (enabled === runSupervisorOn(run)) return run
  if (!enabled) return { ...run, supervisorOff: { at } }
  const { supervisorOff: _off, ...rest } = run
  return rest as T
}

/** What an agent's launch ask said of the supervisor: off, as a flag or its word; else nothing. Pure. */
export function launchSupervisorAsked(args: unknown): false | undefined {
  if (typeof args !== 'object' || args === null) return undefined
  const asked = (args as { supervisor?: unknown }).supervisor
  return asked === false || asked === 'false' ? false : undefined
}

/** The switch as the launch card shows it: the person's pick, else the agent's ask, else on. Pure. */
export function launchSupervisorChoice(
  picked: boolean | undefined,
  asked: false | undefined,
): boolean {
  return picked ?? asked ?? true
}

/**
 * What a launch carries of the switch: `supervisor: false` when it is off;
 * `supervisor: true` when it is on over an agent's ask that had it off; else
 * nothing, since a launch is handled by the supervisor by default. Pure.
 */
export function launchSupervisorMetadata(on: boolean, asked?: false): LaunchSupervisorMetadata {
  if (!on) return { supervisor: false }
  return asked === false ? { supervisor: true } : {}
}
