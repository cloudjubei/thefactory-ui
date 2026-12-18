import type { ProcessPlanStep, ProcessRun } from 'thefactory-tools/types'
import { isWalkthroughProof, processStepStates } from 'thefactory-tools/utils'

import { SIGNOFF_VERDICT_TONES, SIGNOFF_VERDICT_WORDS } from './checkMethodConstants'
import type { SignoffVerdict } from './checkMethodTypes'
import { processLaunchShortRef } from './processLaunchForm'
import { patchToolsChipOf } from './toolsFileChip'
import {
  PROCESS_VARIANT_BADGE,
  PROCESS_VARIANT_COPY,
  PROCESS_VARIANT_POST_PATTERN,
} from './processVariantViewConstants'
import type {
  ProcessRunEvidenceGroupView,
  ProcessVariantFact,
  ProcessVariantFindings,
  ProcessVariantLane,
  ProcessVariantLaneStatus,
  ProcessVariantLanesView,
  ProcessVariantRecording,
  ProcessVariantReportView,
  ProcessVariantRunView,
  ProcessVariantSection,
} from './processVariantViewTypes'
import {
  formatProcessDuration,
  processRunSpend,
  processRunWorkMs,
  processStepCostLabel,
  processStepWorkMs,
} from './processView'
import { reportAuthor } from './reviewEvidenceView'
import type { EvidenceTile } from './reviewEvidenceViewTypes'
import { runOpenDecision } from './runNeedsYouView'
import { reportBodyView } from './signoffReport'
import { REPORT_PROOF_MARK, REPORT_TILE_LABELS } from './signoffReportConstants'
import type { ReportProofRow, ReportTile } from './signoffReportTypes'
import { plainMarkdownLine } from './textLine'
import { tryItView } from './tryItView'

type VariantStep = ProcessPlanStep & { fanOut: string }

/** The steps of a run that fan out over variants, in plan order. Pure. */
export function processVariantSteps(run: Pick<ProcessRun, 'plan'>): VariantStep[] {
  return run.plan.steps.filter(
    (step): step is VariantStep => step.fanOut !== undefined && step.subject?.kind === 'variant',
  )
}

/** Whether a run works variants side by side. Pure. */
export function isProcessVariantRun(run: Pick<ProcessRun, 'plan'>): boolean {
  return processVariantSteps(run).length > 0
}

/** Whether a step is one of the steps a run's lanes show in its place. Pure. */
export function isProcessVariantStep(step: Pick<ProcessPlanStep, 'fanOut'>): boolean {
  return step.fanOut !== undefined
}

/** What a variants heading is called: the input they came from. Pure. */
export function processVariantHeading(run: Pick<ProcessRun, 'plan'>): string {
  const subject = processVariantSteps(run)[0]?.subject
  const input =
    subject?.kind === 'variant'
      ? run.plan.inputs?.find((item) => item.name === subject.input)
      : undefined
  return input?.label ?? PROCESS_VARIANT_COPY.heading
}

const byFiling = (a: EvidenceTile, b: EvidenceTile) => a.ref.createdAt - b.ref.createdAt

function recordingsOf(group: ProcessRunEvidenceGroupView | undefined): EvidenceTile[] {
  return (group?.tiles ?? []).filter((tile) => tile.ref.kind === 'recording').sort(byFiling)
}

function reviewsOf(group: ProcessRunEvidenceGroupView | undefined): EvidenceTile[] {
  return (group?.tiles ?? [])
    .filter((tile) => tile.ref.kind === 'report' && reportAuthor(tile.ref) !== 'code-review')
    .sort(byFiling)
}

function laneStatus(
  group: ProcessRunEvidenceGroupView | undefined,
  entered: boolean,
): ProcessVariantLaneStatus {
  switch (group?.status) {
    case 'running':
      return 'running'
    case 'pending':
      return entered ? 'running' : 'queued'
    case 'parked':
      return 'parked'
    case 'succeeded':
      return 'done'
    case 'failed':
    case 'cancelled':
      return 'stopped'
    default:
      return entered ? 'running' : 'queued'
  }
}

function factsOf(values: Readonly<Record<string, unknown>> | undefined): ProcessVariantFact[] {
  return Object.values(values ?? {}).flatMap((value) => {
    if (!Array.isArray(value)) return []
    return value.flatMap(
      (
        entry: {
          ref?: unknown
          patch?: unknown
          role?: unknown
          patchTools?: unknown
          patchFrom?: unknown
        },
        at,
      ): ProcessVariantFact[] => {
        if (typeof entry?.ref !== 'string') return []
        const key = `${String(entry.role ?? '')}:${at}`
        const file = patchToolsChipOf(entry)
        const patch: ProcessVariantFact[] = file
          ? [{ key: `patch:${key}`, kind: 'tools', file }]
          : typeof entry.patch === 'string' && entry.patch
            ? [{ key: `patch:${key}`, kind: 'patch', text: PROCESS_VARIANT_COPY.patchChip }]
            : []
        return [
          { key: `ref:${key}`, kind: 'ref', text: processLaunchShortRef(entry.ref) },
          ...patch,
        ]
      },
    )
  })
}

function firstLine(text: string | undefined): string | undefined {
  const line = text
    ?.split('\n')
    .map((one) => one.trim())
    .find((one) => one !== '' && !one.startsWith('#'))
  return line ? plainMarkdownLine(line) : undefined
}

function filedOf(group: ProcessRunEvidenceGroupView | undefined): EvidenceTile[] {
  return [...recordingsOf(group), ...reviewsOf(group)].sort(byFiling)
}

function laneLine(
  status: ProcessVariantLaneStatus,
  filed: readonly EvidenceTile[],
  reviews: readonly EvidenceTile[],
  summary: string | undefined,
  parkMessage: string | undefined,
): string {
  if (status === 'queued') return PROCESS_VARIANT_COPY.queued
  if (status === 'parked') return parkMessage ?? PROCESS_VARIANT_COPY.needsYou
  if (status === 'stopped') return summary ?? PROCESS_VARIANT_COPY.stopped
  if (status === 'done') {
    return summary ?? firstLine(reviews.at(-1)?.text) ?? PROCESS_VARIANT_COPY.finished
  }
  const last = filed.at(-1)
  return last?.ref.label?.trim() || last?.caption || PROCESS_VARIANT_COPY.starting
}

function walkthroughChip(
  proof: { count: number; total: number },
  status: ProcessVariantLaneStatus,
): ProcessVariantLane['chip'] {
  const whole = proof.total > 0 && proof.count === proof.total
  return {
    label: `${PROCESS_VARIANT_COPY.walkthrough} · ${PROCESS_VARIANT_COPY.ofTotal(proof.count, proof.total)}`,
    state: whole ? 'passed' : status === 'parked' ? 'flagged' : 'unchecked',
  }
}

function liveGroupFor(
  groups: readonly ProcessRunEvidenceGroupView[],
  stepId: string,
): ProcessRunEvidenceGroupView | undefined {
  const own = groups.filter((group) => group.stepId === stepId)
  return own.find((group) => !group.replaced) ?? own.at(-1)
}

/**
 * A lane per variant of a run: the run fanned out for it, how it stands, what
 * it cost and what it filed last, read from what it filed. A run nested under
 * a variant files under that variant's run. Pure.
 */
export function processVariantLanes(
  run: ProcessRun,
  groups: readonly ProcessRunEvidenceGroupView[],
  now: number,
): ProcessVariantLanesView {
  const states = processStepStates(run)
  const steps = processVariantSteps(run)
  const lanes = steps.map((step): ProcessVariantLane => {
    const state = states.find((one) => one.step.id === step.id)
    const group = liveGroupFor(groups, step.id)
    const recordings = recordingsOf(group)
    const status = laneStatus(group, (state?.entries.length ?? 0) > 0)
    const workMs = state ? processStepWorkMs(run, state, now) : undefined
    const subject = step.subject?.kind === 'variant' ? step.subject : undefined
    const parkMessage = group && run.park?.childRunId === group.runId ? run.park.message : undefined
    const proof = {
      count: recordings.filter((tile) => isWalkthroughProof(tile.ref)).length,
      total: recordings.length,
    }
    return {
      id: subject?.id ?? step.id,
      label: subject?.title ?? step.name,
      stepId: step.id,
      runId: group?.runId ?? state?.latest?.childRunId,
      status,
      badge: PROCESS_VARIANT_BADGE[status],
      line: laneLine(
        status,
        filedOf(group),
        reviewsOf(group),
        state?.latest?.summary?.trim() || undefined,
        parkMessage,
      ),
      time: workMs !== undefined && workMs > 0 ? formatProcessDuration(workMs) : undefined,
      cost: processStepCostLabel(run, step.id),
      facts: factsOf(subject?.values),
      proof,
      chip: walkthroughChip(proof, status),
    }
  })
  return {
    heading: processVariantHeading(run),
    sub: PROCESS_VARIANT_COPY.atOnce(lanes.length),
    lanes,
    ended: lanes.filter((lane) => lane.status === 'done' || lane.status === 'stopped').length,
  }
}

function recordingView(tile: EvidenceTile): ProcessVariantRecording {
  const proof = isWalkthroughProof(tile.ref)
  return {
    tile,
    proof,
    label: proof ? PROCESS_VARIANT_COPY.proof : PROCESS_VARIANT_COPY.notProof,
    title: proof ? PROCESS_VARIANT_COPY.proofTitle : (tile.ref.unvouchedReason ?? ''),
  }
}

function findingsOf(reviews: readonly EvidenceTile[]): ProcessVariantFindings[] {
  return reviews.map((tile) => ({
    key: tile.ref.id,
    title: tile.ref.label?.trim() || PROCESS_VARIANT_COPY.review,
    text: tile.text,
  }))
}

function findingsNote(
  lane: ProcessVariantLane,
  reviews: readonly EvidenceTile[],
): string | undefined {
  if (reviews.length > 0) return undefined
  if (lane.status === 'stopped' || lane.status === 'done') return undefined
  return PROCESS_VARIANT_COPY.reviewLater
}

function sectionOf(
  lane: ProcessVariantLane,
  group: ProcessRunEvidenceGroupView | undefined,
): ProcessVariantSection {
  const reviews = reviewsOf(group)
  return {
    lane,
    recordings: recordingsOf(group).map(recordingView),
    tryIt: tryItView(group?.tiles ?? []),
    findings: findingsOf(reviews),
    findingsNote: findingsNote(lane, reviews),
    tiles: group?.tiles ?? [],
  }
}

function isPost(tile: EvidenceTile): boolean {
  return PROCESS_VARIANT_POST_PATTERN.test(tile.ref.label ?? '')
}

function proofRow(lane: ProcessVariantLane): ReportProofRow {
  const { count, total } = lane.proof
  const status = total > 0 && count === total ? 'proven' : 'unproven'
  return {
    key: lane.id,
    text: PROCESS_VARIANT_COPY.provenLine(lane.label, count, total),
    status,
    mark: REPORT_PROOF_MARK[status],
    tone: status === 'proven' ? 'done' : 'review',
    tab: undefined,
    tabLabel: undefined,
  }
}

function tilesOf(
  run: ProcessRun,
  lanes: ProcessVariantLanesView,
  proof: { count: number; total: number },
  allEnded: boolean,
  now: number,
): ReportTile[] {
  const whole = proof.total > 0 && proof.count === proof.total
  const workMs = processRunWorkMs(run, now)
  return [
    {
      key: 'asked',
      label: REPORT_TILE_LABELS.asked,
      value: PROCESS_VARIANT_COPY.asked(lanes.lanes.length),
      sub: undefined,
      tone: 'neutral',
    },
    {
      key: 'delivered',
      label: REPORT_TILE_LABELS.proven,
      value: PROCESS_VARIANT_COPY.provenTile(proof.count, proof.total),
      sub: !allEnded
        ? PROCESS_VARIANT_COPY.provenSoFar
        : whole
          ? PROCESS_VARIANT_COPY.provenWhole
          : PROCESS_VARIANT_COPY.provenShort(proof.total - proof.count),
      tone: whole ? 'done' : 'working',
    },
    {
      key: 'time',
      label: REPORT_TILE_LABELS.time,
      value: workMs !== undefined ? formatProcessDuration(workMs) : '—',
      sub: undefined,
      tone: 'neutral',
    },
    {
      key: 'cost',
      label: REPORT_TILE_LABELS.cost,
      value: processRunSpend(run)?.label ?? '—',
      sub: undefined,
      tone: 'neutral',
    },
  ]
}

function verdictOf(proof: { count: number; total: number }): SignoffVerdict {
  const key = proof.total === 0 ? 'not-run' : proof.count === proof.total ? 'proven' : 'partly'
  const title = PROCESS_VARIANT_COPY.provenSummary(proof.count, proof.total)
  return {
    key,
    tone: SIGNOFF_VERDICT_TONES[key],
    word: SIGNOFF_VERDICT_WORDS[key],
    hollow: proof.total === 0,
    title,
    detail: title,
  }
}

/**
 * A run's report from what its tree filed, with no story: the final report and
 * the post beside it, a section per variant, and every other recording the run
 * filed, whatever step filed it. Only a recording the backend still vouches for
 * counts as proof. Pure.
 */
export function processVariantReport(
  run: ProcessRun,
  groups: readonly ProcessRunEvidenceGroupView[],
  now: number,
): ProcessVariantReportView {
  const lanes = processVariantLanes(run, groups, now)
  const root = groups.find((group) => group.runId === run.id)
  const inLanes = new Set(lanes.lanes.flatMap((lane) => lane.runId ?? []))
  const rest = groups.filter((group) => !group.replaced && !inLanes.has(group.runId))
  const sections = lanes.lanes.map((lane) => sectionOf(lane, liveGroupFor(groups, lane.stepId)))
  const recordings = rest.flatMap((group) => recordingsOf(group).map(recordingView))
  const tryIt = tryItView(rest.flatMap((group) => group.tiles))
  const filed = reviewsOf(root)
  const post = filed.filter(isPost).at(-1)
  const reportTile = filed.filter((tile) => !isPost(tile)).at(-1)
  const proofRows = lanes.lanes.filter((lane) => lane.proof.total > 0).map(proofRow)
  const proof = [...sections.flatMap((s) => s.recordings), ...recordings].reduce(
    (sum, one) => ({ count: sum.count + (one.proof ? 1 : 0), total: sum.total + 1 }),
    { count: 0, total: 0 },
  )
  const openDecision = runOpenDecision(run)
  const body = reportTile
    ? reportBodyView(reportTile, [], proofRows, openDecision ? { openDecision } : undefined)
    : undefined
  const left = lanes.lanes.length - lanes.ended
  const tiles = tilesOf(run, lanes, proof, left === 0, now)
  const summary = PROCESS_VARIANT_COPY.provenSummary(proof.count, proof.total)
  return {
    report: body
      ? {
          ...body,
          tiles,
          ...(body.howProven ? { howProven: { ...body.howProven, summary } } : {}),
        }
      : undefined,
    reportTile,
    post,
    waiting: reportTile
      ? undefined
      : left > 0
        ? {
            sub: PROCESS_VARIANT_COPY.finalWaiting(left, lanes.lanes.length),
            line: `${PROCESS_VARIANT_COPY.finalComes} ${PROCESS_VARIANT_COPY.finalSoFar}`,
          }
        : { sub: '', line: PROCESS_VARIANT_COPY.noFinalReport },
    tiles,
    proofRows,
    proof,
    sections,
    recordings,
    tryIt,
    headline: body?.outcome?.body.headline ?? run.title,
    verdict: verdictOf(proof),
    tally: proof.total > 0 ? { label: `${proof.count}/${proof.total}`, title: summary } : undefined,
  }
}

/** Which view a run of variants opens on: the lanes while it works, the report once it is decided on. Pure. */
export function processVariantRunView(
  run: Pick<ProcessRun, 'status'>,
  atSignOff: boolean,
  picked: ProcessVariantRunView | undefined,
): ProcessVariantRunView {
  if (picked) return picked
  return atSignOff || run.status === 'succeeded' ? 'report' : 'lanes'
}

/** Whether a run ended with its report accepted and nothing merged. Pure. */
export function isProcessReportAccepted(
  run: Pick<ProcessRun, 'status' | 'integration' | 'plan'>,
): boolean {
  if (run.status !== 'succeeded' || !isProcessVariantRun(run)) return false
  return run.integration === undefined || run.integration.status === 'already-landed'
}

/** What the step after a run's variants says while it waits for them. Pure. */
export function processVariantJoinLine(lanes: ProcessVariantLanesView): string {
  return lanes.ended === 0
    ? PROCESS_VARIANT_COPY.joinsAll(lanes.lanes.length)
    : PROCESS_VARIANT_COPY.joinsRest
}
