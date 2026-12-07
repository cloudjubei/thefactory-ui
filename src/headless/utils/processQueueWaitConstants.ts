import { WORK_QUEUE_STATE_LABELS } from './workQueueConstants'

export const PROCESS_QUEUE_WAIT_SLOT = WORK_QUEUE_STATE_LABELS.slot

export const PROCESS_QUEUE_WAIT_NEXT = 'next in line'

export const PROCESS_QUEUE_WAIT_IN_LINE = (ordinal: string): string => `${ordinal} in line`

export const PROCESS_QUEUE_WAIT_SEPARATOR = ' · '

export const PROCESS_QUEUE_WAIT_ORDINAL_SUFFIXES: Readonly<Record<number, string>> = {
  1: 'st',
  2: 'nd',
  3: 'rd',
}

export const PROCESS_QUEUE_WAIT_ORDINAL_DEFAULT = 'th'
