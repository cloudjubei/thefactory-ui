import type {
  ProcessParkChoice,
  ProcessResumeChoice,
  ProcessWaitingItemChoice,
} from 'thefactory-tools/types'

import type { ChatMessageLike } from './chatTypes'
import type { ProcessRunWithPause } from './processAgentPauseTypes'

/**
 * Where a one-shot run stands, for the person using the app: working; waiting
 * on something that is not theirs; needing them; stopped with work kept; done.
 */
export type AppRunStripState = 'working' | 'waiting' | 'needs-you' | 'stopped' | 'finished'

/** What pressing one of the strip's buttons does. */
export type AppRunStripAction =
  /** Answers the stop, as the run page does. */
  | { kind: 'resume'; choice: ProcessResumeChoice; note?: string }
  /** Decides one of several requests, as the run page does. */
  | { kind: 'request'; actionId: string; choice: ProcessWaitingItemChoice }
  /** Runs the stopped step again, keeping what was done. */
  | { kind: 'retry'; offer: ProcessParkChoice }
  /** Takes a stopped run back up and runs its step again. */
  | { kind: 'revive' }
  /** Takes a paused agent back up. */
  | { kind: 'pause'; action: 'resume' | 'retry' }
  /** Opens the full run, for an ask that needs more than buttons. */
  | { kind: 'open' }

export interface AppRunStripAnswer {
  key: string
  label: string
  /** The one put forward, drawn as the main button. */
  primary?: true
  action: AppRunStripAction
}

export interface AppRunStripStep {
  id: string
  name: string
  state: 'done' | 'now' | 'next'
}

/** One thing that happened, in plain words. */
export interface AppRunStripLine {
  id: string
  at: number
  /** `14:09`. */
  time: string
  text: string
}

export interface AppRunStripView {
  runId: string
  state: AppRunStripState
  title: string
  /** What is happening right now, or what is asked. */
  line: string
  /** How far it is, 0 to 1. */
  progress: number
  steps: AppRunStripStep[]
  /** What happened, newest first. */
  feed: AppRunStripLine[]
  answers: AppRunStripAnswer[]
  /** The answer may be typed: the choice it is sent with. */
  reply?: { choice: ProcessResumeChoice }
  canStop: boolean
  canDismiss: boolean
  /** The stop this view answers; it changes once the run moved on. */
  stopKey: string
}

/** What an agent of one step said and did, as its chat messages. */
export interface AppRunStripActivity {
  entryId: string
  messages: readonly ChatMessageLike[]
}

export interface AppRunStripInput {
  run: ProcessRunWithPause
  /** The nested run whose stop the run mirrors, once read. */
  nested?: ProcessRunWithPause
  activity?: readonly AppRunStripActivity[]
}

/** A press on its way: what it is, and the stop it was made at. */
export interface AppRunStripPress {
  kind: 'answer' | 'again' | 'stop'
  stopKey: string
}
