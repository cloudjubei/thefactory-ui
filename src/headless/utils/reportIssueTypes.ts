import type { ChatRecordingRef, RecordingStreamName } from 'thefactory-tools/types'
import type { ChatContext } from '../api/generated'
import type { AppNote } from './appNotesTypes'
import type { RecorderResult } from './recorderTypes'

/**
 * Where report mode is: closed, the bar docked over Overseer (pointing), the clip running, the
 * review sheet open, or the Assistant chat being opened with everything in its composer.
 */
export type ReportIssuePhase = 'idle' | 'pointing' | 'recording' | 'review' | 'opening'

/** A moment marked while the clip ran: a video mark once the clip is kept in the chat. */
export type ReportIssueMark = {
  /** Milliseconds since the clip began. */
  atMs: number
  /** What the person wrote for the agent; empty for none. */
  note: string
}

/** Everything one report holds, from the shortcut to the Assistant chat. */
export type ReportIssueState = {
  phase: ReportIssuePhase
  /** The new Assistant chat the report's captures and recording are kept in; made when it opens. */
  context: ChatContext | null
  /** Picks, marks and captures made on Overseer itself. */
  notes: AppNote[]
  marks: ReportIssueMark[]
  /** The clip and its streams once stopped; null before, or when nothing was recorded. */
  recording: RecorderResult | null
  /** The clip stopped on its own at the longest a recording runs. */
  capped: boolean
  /** The streams ticked into the message: the video alone until the person ticks more. */
  ticked: RecordingStreamName[]
  /** The project the report is about, as picked in the review; empty for none (Overseer itself). */
  projectId: string
  /** The message the person wrote in the review. */
  text: string
  /** Why the last record or open failed, shown until the next try. */
  error: string | null
}

/** What happens to a report, one step at a time. */
export type ReportIssueEvent =
  | { type: 'open'; context: ChatContext; projectId: string }
  | { type: 'close' }
  | { type: 'notes'; notes: AppNote[] }
  | { type: 'recording' }
  | { type: 'recordFailed'; error: string }
  | { type: 'mark'; atMs: number }
  | { type: 'stopped'; recording: RecorderResult | null; capped: boolean }
  | { type: 'markNote'; index: number; note: string }
  | { type: 'markRemove'; index: number }
  | { type: 'tick'; stream: RecordingStreamName }
  | { type: 'project'; projectId: string }
  | { type: 'text'; text: string }
  | { type: 'openAssistant' }
  | { type: 'openFailed'; error: string }
  | { type: 'opened' }

/** One stream as the review's "In the message" lists it. */
export type ReportIssueStreamRow = {
  stream: RecordingStreamName
  /** `Console`, `Page changes`. */
  name: string
  /** `38 lines, 3 errors`, `0:45 · 2 marks`. */
  detail: string
  ticked: boolean
  /** Not changeable: the clip's video always goes in the message. */
  fixed: boolean
  /** `In the message`, or `Kept in the recording`. */
  state: string
}

/** A marked moment as its review row and its flag on the scrubber show it. */
export type ReportIssueMarkRow = {
  index: number
  /** `0:41`. */
  time: string
  note: string
  /** Where its flag sits on the scrubber, 0 to 1. */
  at: number
}

/** The recording pill's reading at one moment. */
export type RecordingPillView = {
  /** `0:45`. */
  elapsed: string
  /** `of 5:00`, or `0:20 left` near the longest clip. */
  cap: string
  /** Near the longest clip: the cap reads in amber. */
  warn: boolean
  /** How much of the longest clip has run, 0 to 1. */
  progress: number
}

/** A project the report can be about, as the review's Project picker lists it. */
export type ReportIssueProject = { id: string; title: string }

/** Where report mode was opened, as its bar names it. */
export type ReportIssueWhere = {
  /** The project shown, when the screen is a project's. */
  projectTitle?: string
  /** The screen, e.g. `Home`. */
  screen: string
}

/** What the desktop says of Overseer's leave to record the screen. */
export type ScreenAccessStatus = 'not-determined' | 'granted' | 'denied' | 'restricted' | 'unknown'

/** How a client tells whether it may record the screen, and opens the setting that allows it. */
export interface ScreenAccessHost {
  status(): Promise<ScreenAccessStatus>
  openSettings(): Promise<void>
}

/** What a report hands to the new Assistant chat's composer. */
export type ReportIssueSeedInput = {
  text: string
  notes: readonly AppNote[]
  /** The recording kept in the chat; null for a report of notes alone. */
  ref: ChatRecordingRef | null
  marks: readonly ReportIssueMark[]
  /** Empty for none (Overseer itself). */
  projectId: string
}

/**
 * The part of an element a selector is made from; a DOM `Element` fits it. Kept structural so the
 * selector is made and tested without a browser.
 */
export type SelectorElement = {
  localName: string
  previousElementSibling: SelectorElement | null
  parentElement: SelectorElement | null
}
