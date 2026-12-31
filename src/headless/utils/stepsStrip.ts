import { PROCESS_RUN_WAIT_TONE } from './processRunWaitConstants'
import type { Feature, ProcessRun, ProcessRunStopHolder } from 'thefactory-tools/types'
import { processStepStates } from 'thefactory-tools/utils'

import { processStepAcceptedUnchecked } from './processAcceptedUnchecked'
import { processAgentPauseOf } from './processAgentPause'
import { GOAL_LOOP_COPY, GOAL_ROUND_RESULTS } from './goalLoopViewConstants'
import { AGENT_PAUSE_COPY } from './processAgentPauseConstants'
import type { ProcessRunWithPause } from './processAgentPauseTypes'
import { processVariantHeading, processVariantSteps } from './processVariantView'
import { PROCESS_VARIANT_COPY } from './processVariantViewConstants'
import { processNodeBadge, processNodeState, processNodeTone } from './processView'
import type { ProcessStatusTone } from './processView'
import { acceptanceCriteriaLines } from './signoffPage'
import { statusKey, type StatusSemanticKey, type StoryStatus } from './status'
import {
  RUN_STEPS_CARD_COPY,
  STEPS_STRIP_FULL_MAX,
  STEPS_STRIP_WHOLE_LABEL_MAX,
} from './stepsStripConstants'
import type {
  StepsStripEntry,
  StepsStripFitInput,
  StepsStripItem,
  StepsStripOptions,
  StepsStripPhase,
  StepsStripView,
} from './stepsStripTypes'

const STATUS_TONE: Record<StatusSemanticKey, ProcessStatusTone> = {
  queued: 'queued',
  working: 'working',
  done: 'done',
  stuck: 'stuck',
  onhold: 'on_hold',
  review: 'review',
  accent: 'empty',
}

/**
 * How readily a step on a strip too narrow for it gives up room, as a flex
 * shrink factor: a short step never does, emphasised or not, and a long plain
 * one goes first. A long emphasised step keeps its name until the strip has
 * folded — before that the strip folds instead — and only then gives way. Pure.
 */
export function stepsStripShrink(
  entry: StepsStripEntry,
  emphasis: boolean,
  folded: boolean,
): 0 | 1 | 2 {
  if (entry.label.length <= STEPS_STRIP_WHOLE_LABEL_MAX) return 0
  if (emphasis) return folded ? 1 : 0
  return 2
}

/**
 * Whether a steps strip folds: always when narrow, else once its steps in full
 * were measured wider than the room it has — a phone never cuts a step. Pure.
 */
export function stepsStripFolds(input: StepsStripFitInput): boolean {
  if (input.narrow) return true
  if (input.fullWidth === undefined || input.room === undefined) return false
  return input.fullWidth > input.room + 1
}

/** What a strip's measured width belongs to: a change to any step's text measures it again. Pure. */
export function stepsStripMeasureKey(entries: readonly StepsStripEntry[]): string {
  return entries
    .map((e) => [e.key, e.label, e.phase, e.attempt ?? ''].join('\u0001'))
    .join('\u0002')
}

/** The tone a story or feature status is drawn in. Pure. */
export function storyStatusTone(status: StoryStatus): ProcessStatusTone {
  return STATUS_TONE[statusKey(status)]
}

function workPhase(status: StoryStatus): StepsStripPhase {
  if (status === 'done' || status === 'reviewable' || status === 'moved') return 'done'
  return status === 'in_progress' ? 'current' : 'upcoming'
}

function anchorIndex(entries: readonly StepsStripEntry[]): number {
  const current = entries.findIndex((e) => e.phase === 'current')
  if (current >= 0) return current
  const next = entries.findIndex((e) => e.phase !== 'done')
  return next >= 0 ? next : entries.length - 1
}

function stepItem(entry: StepsStripEntry): StepsStripItem {
  return { kind: 'step', key: entry.key, entry, emphasis: entry.phase === 'current' }
}

/**
 * What a steps strip shows, left to right. A short list shows every step. A
 * long one — or any list on a narrow strip — folds: the finished steps before
 * the one the work is on become one `✓ N done` chip, that step stays in full
 * with its attempt pill, the next one follows on a wide strip, and the rest
 * become `+N more`. Without a current step the first unfinished one anchors
 * the fold, and a finished list anchors on its last step. The `✓ N done` chip
 * counts the steps in it that were accepted unchecked. Pure.
 */
export function stepsStripView(
  entries: readonly StepsStripEntry[],
  options: StepsStripOptions = {},
): StepsStripView {
  const narrow = options.narrow === true
  if (entries.length === 0) return { items: [], folded: false }
  if (!narrow && entries.length <= STEPS_STRIP_FULL_MAX) {
    return { items: entries.map(stepItem), folded: false }
  }
  const anchor = anchorIndex(entries)
  const folded = entries.slice(0, anchor).filter((e) => e.phase === 'done')
  const doneCount = folded.length
  const after = entries.length - anchor - 1
  const showNext = !narrow && after > 0
  const rest = after - (showNext ? 1 : 0)
  const items: StepsStripItem[] = []
  if (doneCount > 0) {
    items.push({
      kind: 'done',
      key: 'done',
      label: narrow ? `✓ ${doneCount}/${entries.length}` : `✓ ${doneCount} done`,
      count: doneCount,
      acceptedUnchecked: folded.filter((e) => e.acceptedUnchecked !== undefined).length,
    })
  }
  items.push({ kind: 'step', key: entries[anchor].key, entry: entries[anchor], emphasis: true })
  if (showNext) items.push(stepItem(entries[anchor + 1]))
  if (rest > 0) {
    items.push({
      kind: 'more',
      key: 'more',
      label: narrow ? `+${rest}` : `+${rest} more`,
      count: rest,
    })
  }
  return { items, folded: true }
}

/**
 * A process run's steps as strip entries: the step it sits on — running or
 * parked — is current, steps it finished are done, and steps it has not reached
 * or will run again are upcoming. A retried step carries its attempt pill. The
 * step a run is stopped at reads as work going on while `stopHolder` says its
 * agent manager has the stop. A step carried on past although it was never
 * proven is done in the gold of "Accepted unchecked", saying who accepted it.
 * The step whose agent paused is current, marked paused, in "Needs you"; so is,
 * without asking for anyone, the last step of a goal loop's round that stands
 * still (`isRoundPaused`), whose run is recorded as over meanwhile. A
 * run's wait for other work is in the waiting tone only while the run waits
 * there for that work. Pure.
 */
export function processRunStripEntries(
  run: ProcessRun | ProcessRunWithPause,
  stopHolder?: ProcessRunStopHolder,
  isRoundPaused = false,
): StepsStripEntry[] {
  const parkStepId = run.park?.stepId
  const roundStepId = isRoundPaused ? run.ledger.at(-1)?.stepId : undefined
  const pausedStepId = processAgentPauseOf(run)?.stepId
  const entries = processStepStates(run).map((state) => {
    const stopped = processNodeState(state, parkStepId)
    const nodeState = stopped === 'parked' && stopHolder === 'manager' ? 'working' : stopped
    const phase: StepsStripPhase =
      state.current || nodeState === 'parked' || nodeState === 'working'
        ? 'current'
        : nodeState === 'queued' || nodeState === 'requeued' || nodeState === 'rechecked'
          ? 'upcoming'
          : 'done'
    const attempt = processNodeBadge(state, run)
    const accepted = nodeState === 'accepted' ? processStepAcceptedUnchecked(state) : undefined
    if (state.step.id === roundStepId) {
      return {
        key: state.step.id,
        label: `${state.step.name} · ${GOAL_LOOP_COPY.round.paused}`,
        phase: 'current' as const,
        tone: GOAL_ROUND_RESULTS.paused.tone,
        ...(attempt ? { attempt } : {}),
      }
    }
    if (state.step.id === pausedStepId) {
      return {
        key: state.step.id,
        label: `${state.step.name} · ${AGENT_PAUSE_COPY.stripMark}`,
        phase: 'current' as const,
        tone: 'on_hold' as const,
        ...(attempt ? { attempt } : {}),
      }
    }
    return {
      key: state.step.id,
      label: state.step.name,
      phase,
      tone:
        nodeState === 'parked' && state.step.waitsForWork && run.park?.reason === 'waiting-on-work'
          ? PROCESS_RUN_WAIT_TONE
          : processNodeTone(nodeState, state.step.kind === 'gate'),
      ...(attempt ? { attempt } : {}),
      ...(accepted ? { acceptedUnchecked: accepted.line } : {}),
    }
  })
  return withVariantsFolded(run, entries)
}

const STRIP_PHASE_ORDER: readonly StepsStripPhase[] = ['current', 'upcoming', 'done']

/** A run's variants as one entry: they run at once, so they are one step of the run. */
function withVariantsFolded(run: ProcessRun, entries: StepsStripEntry[]): StepsStripEntry[] {
  const members = new Set(processVariantSteps(run).map((step) => step.id))
  if (members.size === 0) return entries
  const folded = entries.filter((entry) => members.has(entry.key))
  const first = folded[0]
  if (!first) return entries
  const lead =
    STRIP_PHASE_ORDER.flatMap((phase) => folded.filter((entry) => entry.phase === phase))[0] ??
    first
  const entry: StepsStripEntry = {
    key: first.key,
    label: PROCESS_VARIANT_COPY.stripLabel(processVariantHeading(run), folded.length),
    phase: lead.phase,
    tone: lead.tone,
  }
  return entries.flatMap((one) => (one === first ? [entry] : members.has(one.key) ? [] : [one]))
}

/** The Steps card's line: how many of a run's steps are done — "10 of 11 done". Pure. */
export function runStepsLine(entries: readonly Pick<StepsStripEntry, 'phase'>[]): string {
  return RUN_STEPS_CARD_COPY.line(entries.filter((e) => e.phase === 'done').length, entries.length)
}

/**
 * A story's features as strip entries, named by their reference and title —
 * `#4.2 Approval preview`. A feature being built is current; a done or verified
 * one is done. Pure.
 */
export function storyStripEntries(
  story: { features: readonly Pick<Feature, 'id' | 'title' | 'status'>[] },
  featureRef: (featureId: string) => string,
): StepsStripEntry[] {
  return story.features.map((f) => ({
    key: f.id,
    label: `${featureRef(f.id)} ${f.title}`,
    phase: workPhase(f.status),
    tone: storyStatusTone(f.status),
  }))
}

/**
 * A feature's done-when criteria as strip entries — met once the feature is
 * done or verified, still to meet otherwise. Empty when it states none. Pure.
 */
export function featureStripEntries(
  feature: Pick<Feature, 'status' | 'acceptance'>,
): StepsStripEntry[] {
  const met = feature.status === 'done' || feature.status === 'reviewable'
  const tone: ProcessStatusTone = !met ? 'queued' : feature.status === 'done' ? 'done' : 'review'
  return acceptanceCriteriaLines(feature.acceptance).map((label, i) => ({
    key: `criterion-${i}`,
    label,
    phase: met ? 'done' : 'upcoming',
    tone,
  }))
}
