import { LAUNCH_PLANNING_COPY } from './launchPlanningConstants'
import type { LaunchPlanningMetadata } from './launchPlanningTypes'

const planningOf = (preview: unknown): unknown =>
  typeof preview === 'object' && preview !== null
    ? (preview as { planning?: unknown }).planning
    : undefined

/** Whether a launch preview says whether its story plans first, so the card offers the toggle. Pure. */
export function launchPlanningOffered(preview: unknown): boolean {
  return typeof planningOf(preview) === 'boolean'
}

/**
 * Where the toggle starts: on for a story that is not ready, off for a ready
 * one, as the preview says; nothing when it says neither. Pure.
 */
export function launchPlanningDefault(preview: unknown): boolean | undefined {
  const planning = planningOf(preview)
  return typeof planning === 'boolean' ? planning : undefined
}

/** What the agent's launch ask said of planning — off or on, as a boolean or its string; else nothing. Pure. */
export function launchPlanningAsked(args: unknown): boolean | undefined {
  if (typeof args !== 'object' || args === null) return undefined
  const asked = (args as { planning?: unknown }).planning
  if (asked === false || asked === 'false') return false
  if (asked === true || asked === 'true') return true
  return undefined
}

/**
 * The toggle as the card shows it: the person's pick, else the agent's ask,
 * else where the story's readiness starts it; nothing while the launch offers none. Pure.
 */
export function launchPlanningChoice(
  offered: boolean,
  picked: boolean | undefined,
  asked?: boolean,
  defaultOn = true,
): boolean | undefined {
  return offered ? (picked ?? asked ?? defaultOn) : undefined
}

/**
 * What a launch carries of the toggle: `planning: false` when it is off;
 * `planning: true` when it is on over an ask — or a ready story — that had it
 * off; else nothing, since the launch then plans by the story's readiness. Pure.
 */
export function launchPlanningMetadata(
  choice: boolean | undefined,
  asked?: boolean,
  defaultOn = true,
): LaunchPlanningMetadata {
  if (choice === false) return { planning: false }
  return choice === true && (asked ?? defaultOn) === false ? { planning: true } : {}
}

/** The one line under the toggle: what the run does, and why a ready story starts at its features. Pure. */
export function launchPlanningLine(on: boolean, defaultOn = true): string {
  if (on) return LAUNCH_PLANNING_COPY.on
  return defaultOn ? LAUNCH_PLANNING_COPY.off : LAUNCH_PLANNING_COPY.ready
}
