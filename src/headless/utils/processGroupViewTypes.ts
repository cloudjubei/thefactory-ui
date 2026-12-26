import type {
  ProcessGroupLeg,
  ProcessGroupParkChoice,
  ProcessGroupRun,
  ProcessIntegrationMode,
  ProcessRunTotals,
} from 'thefactory-tools/types'
import type { ResumeProcessGroupRunData } from '../api/generated'
import type { ProcessStatusTone } from './processView'

/** An answer to a group run's own stop, as its route takes it: `parkedAt` names the stop. */
export type ProcessGroupStopAnswerInput = ResumeProcessGroupRunData['body']

/** What a group run's one-word state is read from: its status and where each leg stands. */
export interface ProcessGroupBadgeInput {
  status: ProcessGroupRun['status']
  legs: readonly Pick<
    ProcessGroupLeg,
    'status' | 'leftOut' | 'committedNothing' | 'landedBy' | 'packagePublish'
  >[]
  /** Built on branches, its legs have no sign-off of their own: `park` says when its one is due. */
  buildMode?: ProcessGroupRun['buildMode']
  park?: Pick<NonNullable<ProcessGroupRun['park']>, 'reason' | 'hold'>
}

/** Where a live group run stands: what a group story's row is filtered by. */
export type ProcessGroupLiveState = 'sign-off' | 'needs-you' | 'waiting' | 'running'

/** One leg as the group pipeline draws it. */
export interface ProcessGroupLegRow {
  leg: ProcessGroupLeg
  label: string
  tone: ProcessStatusTone
  /** What it waits for, while it waits — a leg at its sign-off, what its merge waits for. */
  waitsFor?: string
  /** What opening its own run is for: signing it off, answering it, or just looking. */
  openLabel: string
  /** It waits at its own sign-off — opening its run is where it is signed off. */
  readyForSignOff: boolean
  /** Its runs' totals, every retry counted. */
  totals?: ProcessRunTotals
  /** Why its prerequisite build failed, when it did. */
  error?: string
  /** Its work can be marked as landed on its base branch outside its run — it stopped, was skipped or did not merge. */
  canMarkLanded: boolean
  /** How its work landed outside its run, once a person marked it. */
  landed?: string
  /** Its run was started outside the group — from a feature request or by a person — and the leg follows it. */
  follows?: string
  /** It waits at its publish gate while the group does not: its pull request is opened from its card. */
  publishes?: true
  /** Its run stopped away from its publish gate: its work can be published as it stands. */
  publishesNow?: true
  /** No run of it is going: where it starts can be changed in its settings. */
  settable?: true
  /** Why it started from another branch than the one it named. */
  fellBack?: string
  /** The package it makes, published before the legs waiting on it start. */
  packagePublish?: ProcessGroupPackagePublishView
}

/** A merged leg's package publish, shown between it and the legs waiting on it. */
export interface ProcessGroupPackagePublishView {
  legId: string
  /** The project that makes the package, whose deployment publishes it. */
  projectId: string
  kind: string
  /** The package and the version it publishes. */
  title: string
  label: string
  tone: ProcessStatusTone
  /** The version it moves from and to. */
  bump?: string
  /** The legs waiting on it, by name. */
  waiting: string
  /** The deployment publishing it, while there is one. */
  deploymentRunId?: string
  /** It waits for the person's confirm in its deployment. */
  confirming: boolean
  /** Why it stopped short. */
  problem?: string
  /** What it published, or that it was carried on without. */
  done?: string
}

/** Resuming an ended group run: what it starts, or why it cannot yet. */
export type ProcessGroupResumeView =
  | { canResume: true; effect: string }
  | { canResume: false; reason: string }

/** A leg's landing check as a person reads it: what proves it, or every reason it does not. */
export interface ProcessGroupLandingCheckView {
  landed: boolean
  lines: string[]
}

/** The chat card of a group run — reports, never decides. */
export interface ProcessGroupCardView {
  title: string
  badge: { label: string; tone: ProcessStatusTone }
  sub: string
  body?: { text: string; tone: ProcessStatusTone }
  cta: string
}

/** What the group run is waiting on the person for, and how they may answer. */
export interface ProcessGroupParkView {
  message: string
  /** The leg the park is about, when it is about one. */
  leg?: ProcessGroupLeg
  choices: ProcessGroupParkChoice[]
  /** The leg a retried merge brings in, with the mode it starts on. */
  toMerge: Array<{ leg: ProcessGroupLeg; mode: ProcessIntegrationMode }>
  /** The merge modes that retry may choose between. */
  modes: readonly ProcessIntegrationMode[]
  /** The leg that could not start, whose base can be changed before it is run again. */
  settingsLeg?: ProcessGroupLeg
  /** While the manager holds the stop on its cause: what it waits on, and why. The choices stay for the person. */
  heldBy?: { status: string; why: string }
}
