import type { CliRunFailureKind } from 'thefactory-tools/types'

import type { AppRunStripPress } from './appRunStripTypes'
import type { ProcessAgentPause } from './processAgentPauseTypes'

/** Every word of the strip a project's app has above it while a one-shot run works. */
export const APP_RUN_STRIP_COPY = {
  label: 'Progress',
  needsYou: 'Needs you',
  stopped: 'Stopped working',
  stoppedByYou: 'Stopped',
  starting: 'Getting started',
  ready: (title: string) => `${title} is ready`,
  everythingDone: 'Everything is done.',
  workingOn: (step: string) => `Working on: ${step}`,
  kept: 'What was done so far is kept.',
  notDone: 'It ended before it was finished.',
  waitingElsewhere: 'Waiting for something else to finish first.',
  waitingFor: (what: string) => `Waiting for ${what}`,
  waitingTurn: 'Waiting for its turn.',
  waitingNetwork: 'Waiting for the internet to come back.',
  wentWrong: 'Something went wrong.',
  site: (host: string) => `It wants to open a page on a site it has not used before: ${host}`,
  install: (name: string) => `It wants to install something it needs: ${name}`,
  permission: 'It needs your permission before it goes on.',
  question: 'It has a question for you.',
  blocked: 'It is stuck and needs your help.',
  gate: 'There is something ready for you to check.',
  time: 'It has used the time it was given.',
  turns: 'This step is taking longer than planned.',
  spending: 'It has reached its spending limit.',
  other: 'It needs a decision from you.',
  of: (at: number, total: number) => `(${at} of ${total})`,
  allow: 'Allow',
  dontAllow: 'Don’t allow',
  approve: 'Looks good',
  carryOn: 'Carry on',
  sorted: 'I sorted it out',
  again: 'Try again',
  open: 'Open to answer',
  look: 'Look closer',
  replyLabel: 'Your answer',
  replyPlaceholder: 'Write your answer',
  send: 'Send',
  stop: 'Stop',
  dismiss: 'Dismiss',
  showAll: 'Show all',
  hide: 'Hide',
  details: 'Technical details',
  stepState: { done: 'done', now: 'now', next: 'to come' },
  nothingYet: 'Nothing to show yet.',
} as const

/** What the strip asks before it stops the work. */
export const APP_RUN_STRIP_STOP_COPY = {
  title: 'Stop this?',
  body: 'It stops now. What was done so far is kept, and Try again carries on from there.',
  confirm: 'Yes, stop',
  cancel: 'Keep going',
} as const

/** The note a refused permission goes with: the run asks for one with every refusal. */
export const APP_RUN_STRIP_DECLINE_NOTE = 'Not allowed. Carry on without it.'

/** What the strip says the moment something is pressed, before the answer is back. */
export const APP_RUN_STRIP_PRESSED: Record<AppRunStripPress['kind'], string> = {
  answer: 'Got it. Carrying on.',
  again: 'Picking up where it stopped.',
  stop: APP_RUN_STRIP_COPY.kept,
}

/** What it says when a press was refused. */
export const APP_RUN_STRIP_REFUSED: Record<AppRunStripPress['kind'], string> = {
  answer: 'Your answer did not go through. Please try again.',
  again: 'It could not start again. Please try once more.',
  stop: 'It could not be stopped. Please try again.',
}

/** Why the model could not go on, by the kind of its failure; any other kind has no plain words. */
export const APP_RUN_STRIP_FAILURES: Partial<Record<CliRunFailureKind, string>> = {
  'auth-expired': 'The model’s sign-in ran out.',
  'rate-limited': 'The model is too busy right now.',
  'quota-exceeded': 'The model’s usage limit is reached.',
  'account-disabled': 'The model’s account can’t be used.',
  'model-unavailable': 'The model isn’t available right now.',
  'provider-error': 'The model’s service had a problem.',
  'network-unreachable': 'The internet connection dropped.',
  'idle-timeout': 'The model stopped answering.',
}

export const APP_RUN_STRIP_PAUSES: Record<ProcessAgentPause['cause'], string> = {
  asleep: 'The computer went to sleep.',
  'cli-stopped': 'The model stopped.',
  'host-lost': 'The model stopped answering.',
}

/** The most lines the feed keeps. */
export const APP_RUN_STRIP_FEED_MAX = 40

/** The most ready answers shown as buttons; an ask with more opens the full run. */
export const APP_RUN_STRIP_OPTIONS_MAX = 4

/** The longest question asked on the strip; a longer one is read in the full run. */
export const APP_RUN_STRIP_ASK_MAX = 320

/** How far a run that only just started is drawn. */
export const APP_RUN_STRIP_PROGRESS_MIN = 0.04

/** The most attempts whose agents' own words the opened feed reads, newest first. */
export const APP_RUN_STRIP_ACTIVITY_MAX = 12
