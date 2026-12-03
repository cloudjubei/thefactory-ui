import type { ProcessStatusTone } from './processView'
import type { TicketFeedbackSource } from './ticketFeedbackTypes'

/** The feedback card's words. */
export const TICKET_FEEDBACK_COPY = {
  title: 'Feedback',
  empty: 'No feedback yet',
  open: 'Open',
  openPost: 'Open the update',
  showMore: 'Show more',
  showLess: 'Show less',
  ask: 'Ask for changes',
  sent: 'Sent back',
  confirmTitle: 'Ask for changes?',
  confirmBodyTo: (repo: string) =>
    `${repo} goes back with this feedback quoted, and your note first.`,
  confirmBodyPick: 'Pick the repo that goes back. This feedback goes with it, after your note.',
  pickLabel: 'Which repo',
  noteLabel: 'Note',
  notePlaceholder: 'Optional: what to change',
  confirm: 'Send back',
  cancel: 'Not yet',
  justNow: 'just now',
  minutesAgo: (n: number) => `${n}m ago`,
  hoursAgo: (n: number) => `${n}h ago`,
  daysAgo: (n: number) => `${n}d ago`,
  failed: 'The changes could not be asked for.',
  readFailed: 'The feedback could not be read.',
} as const

export const TICKET_FEEDBACK_SOURCE: Record<
  TicketFeedbackSource,
  { label: string; tone: ProcessStatusTone }
> = {
  slack: { label: 'Slack', tone: 'review' },
  github: { label: 'GitHub', tone: 'queued' },
}

/** Past this many characters, or lines, an item shows clamped. */
export const TICKET_FEEDBACK_CLAMP_CHARS = 280
export const TICKET_FEEDBACK_CLAMP_LINES = 4

/** Short month names for an item older than a week. */
export const TICKET_FEEDBACK_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const
