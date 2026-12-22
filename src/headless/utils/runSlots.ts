import type { GetProcessRunSlotsResponse } from '../api/generated/types.gen'

import { processQueueWaitPlace } from './processQueueWait'
import { RUN_SLOTS_COPY } from './runSlotsConstants'
import type {
  RunSlotsChipText,
  RunSlotsChipView,
  RunSlotsPanelView,
  RunSlotsRowView,
} from './runSlotsTypes'

type RunSlotRow = GetProcessRunSlotsResponse['waiting'][number]

function byPosition(rows: readonly RunSlotRow[]): RunSlotRow[] {
  return [...rows].sort((a, b) => a.position - b.position)
}

function whereOf(row: RunSlotRow): string {
  if (row.scope.kind === 'group') return RUN_SLOTS_COPY.group(row.scope.groupId)
  return row.projectId ?? row.scope.projectId
}

function rowView(row: RunSlotRow, runId: string): RunSlotsRowView {
  return {
    runId: row.runId,
    place: processQueueWaitPlace(row.position) ?? String(row.position),
    title: row.title,
    where: whereOf(row),
    highlighted: row.runId === runId,
  }
}

function placePhrase(row: RunSlotRow | undefined, planning: boolean): string | undefined {
  if (!row) return undefined
  const ordinal = processQueueWaitPlace(row.position)
  if (!ordinal) return undefined
  return planning ? `${RUN_SLOTS_COPY.planning}, ${ordinal}` : ordinal
}

/**
 * The chip for one run: the payload's `working/cap`, never clamped and never
 * plus the waiting line, and this run's place only while its id is in
 * `waiting` or `planningWaiting`. A planning place says so. Pure.
 */
export function runSlotsChipView(
  slots: GetProcessRunSlotsResponse,
  runId: string,
): RunSlotsChipView {
  const waiting = slots.waiting.find((row) => row.runId === runId)
  const planningRow = slots.planningWaiting.find((row) => row.runId === runId)
  const planning = waiting === undefined && planningRow !== undefined
  const place = placePhrase(waiting ?? planningRow, planning)
  const count = RUN_SLOTS_COPY.count(slots.working, slots.cap)
  return {
    count,
    ...(place ? { place } : {}),
    planning: planning && place !== undefined,
    label: place ? `${count}${RUN_SLOTS_COPY.join}${place}` : count,
  }
}

/**
 * Visible chip text. With no snapshot yet there is no count — loading and a
 * failed first read must not invent `0/cap`. Pure.
 */
export function runSlotsChipText(
  chip: RunSlotsChipView | undefined,
  flags: { loading: boolean },
): RunSlotsChipText {
  if (!chip && flags.loading) return { text: RUN_SLOTS_COPY.chip, name: RUN_SLOTS_COPY.loadingName }
  if (!chip) return { text: RUN_SLOTS_COPY.chip, name: RUN_SLOTS_COPY.unavailableName }
  return { text: chip.label, name: `${RUN_SLOTS_COPY.chip}, ${chip.label}` }
}

/**
 * Waiting rows in position order, then planning waits in their own section,
 * the page's run highlighted. No snapshot counts as empty so the caller can
 * tell loading and error apart itself. Pure.
 */
export function runSlotsPanelView(
  slots: GetProcessRunSlotsResponse | undefined,
  runId: string,
): RunSlotsPanelView {
  if (!slots) return { waiting: [], planning: [], empty: true }
  const waiting = byPosition(slots.waiting).map((row) => rowView(row, runId))
  const planning = byPosition(slots.planningWaiting).map((row) => rowView(row, runId))
  return { waiting, planning, empty: waiting.length === 0 && planning.length === 0 }
}

/**
 * Drop only a slot-wait parenthetical from a park headline. The lead
 * (`a free run slot` / `a free planning slot`) and any other blocker stay.
 * A message without that parenthetical is returned unchanged. Pure.
 */
export function stripRunSlotWaitParenthetical(message: string): string {
  const runSlot = /\s*\(\d+ of \d+ runs working, number \d+ in line\)/g
  const planningSlot = /\s*\(\d+ of \d+ planners at work on this machine, number \d+ in line\)/g
  const stripped = message.replace(runSlot, '').replace(planningSlot, '')
  if (stripped === message) return message
  return stripped.replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/g, '')
}
