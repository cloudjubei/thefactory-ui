import { WORK_QUEUE_DEFAULT_RUN_CAP } from 'thefactory-tools/constants'
import type {
  WorkQueueCandidate,
  WorkQueueEntry,
  WorkQueueRead,
  WorkQueueState,
} from 'thefactory-tools/types'
import { nextQueuedStart, workQueueEntryKey, workQueueSkipReason } from 'thefactory-tools/utils'

import {
  WORK_QUEUE_COPY,
  WORK_QUEUE_STATE_LABELS,
  WORK_QUEUE_STATE_TONES,
} from './workQueueConstants'
import type {
  WorkQueueRowState,
  WorkQueueRowView,
  WorkQueueSlots,
  WorkQueueView,
} from './workQueueTypes'

function entryPlaceId(entry: WorkQueueEntry): string {
  return entry.kind === 'story' ? entry.projectId : entry.groupId
}

function entryId(entry: WorkQueueEntry): string {
  return entry.kind === 'story' ? entry.storyId : entry.groupStoryId
}

/**
 * The queue panel of a scope: each entry with where it stands — done, running,
 * waiting on blockers, not ready with planning off, next to start, or waiting
 * for a slot — from the states and titles the queue was read with, by the
 * same picker the supervisor starts work with, and the cap in use. Pure.
 */
export function workQueueView(
  queue: WorkQueueRead,
  { slots }: { slots?: WorkQueueSlots } = {},
): WorkQueueView {
  const { states, titles, wheres } = queue
  const cap = slots?.cap ?? WORK_QUEUE_DEFAULT_RUN_CAP
  const liveRuns = slots ? slots.working + slots.waiting.length : 0
  const pickerState: WorkQueueState = { liveRuns, entries: { ...states } }
  const starts = new Set(nextQueuedStart(queue, pickerState, cap).map(workQueueEntryKey))
  const last = queue.entries.length - 1
  const rows = queue.entries.map((entry, index): WorkQueueRowView => {
    const key = workQueueEntryKey(entry)
    const reason = workQueueSkipReason(entry, pickerState)
    const state: WorkQueueRowState =
      reason === undefined
        ? starts.has(key)
          ? 'next'
          : 'slot'
        : reason === 'unknown'
          ? 'queued'
          : reason
    const waitingOn = states[key]?.waitingOn ?? []
    const detail =
      state === 'blocked'
        ? WORK_QUEUE_COPY.waitingOn(waitingOn)
        : state === 'not-ready'
          ? WORK_QUEUE_COPY.notReady
          : undefined
    return {
      key,
      entry,
      title: titles[key] ?? entryId(entry),
      where: wheres[key] ?? entryPlaceId(entry),
      state,
      stateLabel: WORK_QUEUE_STATE_LABELS[state],
      tone: WORK_QUEUE_STATE_TONES[state],
      ...(detail ? { detail } : {}),
      skipsPlanning: entry.planning === false,
      index,
      canMoveUp: index > 0,
      canMoveDown: index < last,
    }
  })
  return {
    scope: queue.scope,
    rows,
    ...(slots
      ? {
          capLine: WORK_QUEUE_COPY.capLine(slots.working, slots.cap),
          slots: { working: slots.working, cap: slots.cap },
        }
      : {}),
    capReached: slots !== undefined && liveRuns >= cap,
    ...(slots && slots.waiting.length > 0
      ? { waitingLine: WORK_QUEUE_COPY.waitingLine(slots.waiting.length) }
      : {}),
  }
}

/**
 * Where moving `entry` one place up (`-1`) or down (`1`) puts it; `undefined`
 * past either end, or when its work is not queued. Pure.
 */
export function workQueueMoveIndex(
  entries: readonly WorkQueueEntry[],
  entry: WorkQueueEntry,
  by: 1 | -1,
): number | undefined {
  const key = workQueueEntryKey(entry)
  const from = entries.findIndex((queued) => workQueueEntryKey(queued) === key)
  if (from === -1) return undefined
  const to = from + by
  return to < 0 || to >= entries.length ? undefined : to
}

function unplanned(entry: WorkQueueEntry): WorkQueueEntry {
  return entry.kind === 'story'
    ? { kind: 'story', projectId: entry.projectId, storyId: entry.storyId }
    : { kind: 'groupStory', groupId: entry.groupId, groupStoryId: entry.groupStoryId }
}

/**
 * The read with its queue changed to `entries`, as the panel shows it before
 * the server answers: work added takes its title and place from the work it may add,
 * and unfinished work taken off may be added again. States are kept as read.
 * Pure.
 */
export function withWorkQueueEntries(
  read: WorkQueueRead,
  entries: readonly WorkQueueEntry[],
): WorkQueueRead {
  const keys = new Set(entries.map(workQueueEntryKey))
  const titles = { ...read.titles }
  const wheres = { ...read.wheres }
  for (const candidate of read.candidates) {
    const key = workQueueEntryKey(candidate.entry)
    if (!keys.has(key)) continue
    titles[key] ??= candidate.title
    if (candidate.where !== undefined) wheres[key] ??= candidate.where
  }
  const offered = new Set(read.candidates.map((c) => workQueueEntryKey(c.entry)))
  const takenOff = read.entries
    .filter((entry) => {
      const key = workQueueEntryKey(entry)
      return !keys.has(key) && !offered.has(key) && read.states[key]?.done !== true
    })
    .map((entry): WorkQueueCandidate => {
      const key = workQueueEntryKey(entry)
      const where = wheres[key]
      return {
        entry: unplanned(entry),
        title: titles[key] ?? entryId(entry),
        ...(where !== undefined ? { where } : {}),
      }
    })
  return {
    ...read,
    entries: [...entries],
    titles,
    wheres,
    candidates: [...read.candidates, ...takenOff],
  }
}

/** The work the person may add: what the read offers, less what is queued now. Pure. */
export function workQueueAddable(read: WorkQueueRead): WorkQueueCandidate[] {
  const queued = new Set(read.entries.map(workQueueEntryKey))
  return read.candidates.filter((c) => !queued.has(workQueueEntryKey(c.entry)))
}
