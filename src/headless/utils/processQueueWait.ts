import type { ProcessQueueWait, ProjectCheckTurnHolder } from 'thefactory-tools/types'

import {
  PROCESS_QUEUE_WAIT_HELD_BY,
  PROCESS_QUEUE_WAIT_HOLDER_KINDS,
  PROCESS_QUEUE_WAIT_HOLDER_WAITS,
  PROCESS_QUEUE_WAIT_IN_LINE,
  PROCESS_QUEUE_WAIT_NEXT,
  PROCESS_QUEUE_WAIT_ORDINAL_DEFAULT,
  PROCESS_QUEUE_WAIT_ORDINAL_SUFFIXES,
  PROCESS_QUEUE_WAIT_SEPARATOR,
  PROCESS_QUEUE_WAIT_SLOT,
} from './processQueueWaitConstants'
import type { ProcessQueueWaitView } from './processQueueWaitTypes'
import { formatProcessDuration } from './processView'
import { clipLine } from './textLine'

function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13
  const suffix = teen
    ? PROCESS_QUEUE_WAIT_ORDINAL_DEFAULT
    : (PROCESS_QUEUE_WAIT_ORDINAL_SUFFIXES[n % 10] ?? PROCESS_QUEUE_WAIT_ORDINAL_DEFAULT)
  return `${n}${suffix}`
}

function waitsForSlot(queued: Pick<ProcessQueueWait, 'scope' | 'position'>): boolean {
  if (queued.scope === 'host' || queued.scope === 'launch') return true
  return queued.scope === undefined && queued.position !== undefined
}

function headlineOf(queued: ProcessQueueWait): string {
  return waitsForSlot(queued) ? PROCESS_QUEUE_WAIT_SLOT : queued.reason
}

/** A wait's place in its line — "next in line", "2nd in line" — or `undefined` when none was told. Pure. */
export function processQueueWaitPlace(position: number | undefined): string | undefined {
  if (position === undefined || !Number.isInteger(position) || position < 1) return undefined
  return position === 1 ? PROCESS_QUEUE_WAIT_NEXT : PROCESS_QUEUE_WAIT_IN_LINE(ordinal(position))
}

/**
 * Who holds the project's turn a wait is behind — the run and its step, else
 * the kind of work — how long it has held it on `now`'s clock, and whether it
 * still waits for a slot itself; `undefined` when no holder was told. Pure.
 */
export function processQueueWaitHolder(
  holder: ProjectCheckTurnHolder | undefined,
  now: number,
): string | undefined {
  if (!holder) return undefined
  const who = holder.owner
    ? `${holder.owner.title}${PROCESS_QUEUE_WAIT_SEPARATOR}${holder.owner.reason}`
    : PROCESS_QUEUE_WAIT_HOLDER_KINDS[holder.kind]
  return [
    PROCESS_QUEUE_WAIT_HELD_BY(who),
    formatProcessDuration(now - holder.since),
    ...(holder.waitingForMachine ? [PROCESS_QUEUE_WAIT_HOLDER_WAITS] : []),
  ].join(PROCESS_QUEUE_WAIT_SEPARATOR)
}

/**
 * A step waiting its turn, read on `now`'s clock: a wait for the machine's
 * heavy work or a held container as "Waiting for a slot" with the host's reason
 * beneath it; a wait behind the project's own check run, or any wait not
 * placed in a line, by its reason. Either with its place when one was told, and
 * who holds the project's turn when the wait is behind one. Pure.
 */
export function processQueueWaitView(queued: ProcessQueueWait, now: number): ProcessQueueWaitView {
  const headline = headlineOf(queued)
  const reason = queued.reason.trim()
  return {
    headline,
    place: processQueueWaitPlace(queued.position),
    detail: reason && reason !== headline ? reason : undefined,
    holder: processQueueWaitHolder(queued.holder, now),
    waited: formatProcessDuration(now - queued.since),
  }
}

/**
 * A wait in one line of at most `max` characters: its headline, its place,
 * and how long on `now`'s clock — the headline cut short first, so the place
 * and time always show. Without a clock, no time. Pure.
 */
export function processQueueWaitLine(
  queued: ProcessQueueWait,
  now: number | undefined,
  max: number,
): string {
  const tail = [
    processQueueWaitPlace(queued.position),
    now === undefined ? undefined : formatProcessDuration(now - queued.since),
  ]
    .filter((part): part is string => part !== undefined)
    .map((part) => `${PROCESS_QUEUE_WAIT_SEPARATOR}${part}`)
    .join('')
  return `${clipLine(headlineOf(queued), max - tail.length)}${tail}`
}
