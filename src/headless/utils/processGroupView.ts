import {
  PROCESS_GROUP_LANDING_SOURCE_WORDS,
  PROCESS_GROUP_LEG_BASE_FELL_BACK,
  PROCESS_GROUP_REOPEN_CANCELLED,
  PROCESS_GROUP_REOPEN_LIVE,
  PROCESS_GROUP_REOPEN_NOTHING,
  PROCESS_GROUP_SHORT_SHA_LENGTH,
  PROCESS_RUN_TERMINAL_STATUSES,
} from 'thefactory-tools/constants'
import { processGroupLegWaitLine } from './processRunWait'
import { stripRunSlotWaitParenthetical } from './runSlots'
import type {
  ProcessGroupLeg,
  ProcessGroupLegCounts,
  ProcessGroupLegLandingCheck,
  ProcessGroupPark,
  ProcessGroupRebuildPlan,
  ProcessGroupResumeChoice,
  ProcessGroupRun,
  ProcessIntegrationMode,
} from 'thefactory-tools/types'
import {
  isProcessGroupOnBranch,
  processGroupCountLine,
  processGroupDoneHeadline,
  processGroupLegCounts,
  processGroupLegIntegrationModes,
  processGroupLegLandingRefusal,
  processGroupLegMergeGate,
  processGroupLegPublishHold,
  processGroupLegWaves,
  processGroupParkChoices,
  processGroupRunStopHolder,
  processGroupRebuildSummary,
  processGroupReopenPlan,
  processGroupReopenRefusal,
  processGroupReviveRefusal,
  processGroupStartWords,
} from 'thefactory-tools/utils'
import { GROUP_SIGN_OFF_TEXT } from './groupSignOffConstants'
import { isGroupPublishPark } from './processDelivery'
import { processGroupLegSettable } from './processGroupLegSettings'
import { processGroupPackagePublishView } from './processGroupPackagePublish'
import {
  PROCESS_GROUP_CARD_CTA,
  PROCESS_GROUP_COMMITTED_NOTHING_LEG_VIEW,
  PROCESS_GROUP_HELD_STATUS,
  PROCESS_GROUP_LANDED_RESUME_NEXT,
  PROCESS_GROUP_LANDING_FEATURES_DONE,
  PROCESS_GROUP_LEFT_OUT_LEG_VIEW,
  PROCESS_GROUP_LEG_FOLLOWS_OPEN_RUN,
  PROCESS_GROUP_LEG_OPEN_LABEL,
  PROCESS_GROUP_LEG_PUBLISHES_NOW,
  PROCESS_GROUP_LEG_OPEN_LABELS,
  PROCESS_GROUP_LEG_STATUS_VIEW,
  PROCESS_GROUP_MOVING_LEG_STATUSES,
  PROCESS_GROUP_PARTLY_DONE_BADGE,
  PROCESS_GROUP_RESUME_AGENT,
  PROCESS_GROUP_TOTALS_LINE,
} from './processGroupViewConstants'
import type {
  ProcessGroupBadgeInput,
  ProcessGroupCardView,
  ProcessGroupLandingCheckView,
  ProcessGroupLegRow,
  ProcessGroupLiveState,
  ProcessGroupParkView,
  ProcessGroupResumeView,
  ProcessGroupStopAnswerInput,
} from './processGroupViewTypes'
import { PROCESS_LIVE_TONE, PROCESS_RUN_STATUS_VIEW, type ProcessStatusTone } from './processView'
import { PROCESS_RUN_WORDS } from './processViewConstants'

const legTitle = (group: ProcessGroupRun, id: string): string =>
  group.legs.find((l) => l.id === id)?.projectId ?? id

const andList = (names: readonly string[]): string =>
  names.length <= 1
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

/** Whether a group run's stop is its one sign-off, which the sign-off itself answers. Pure. */
export function isGroupSignOffPark(
  park: Pick<NonNullable<ProcessGroupRun['park']>, 'reason'>,
): boolean {
  return park.reason === 'sign-off' || park.reason === 'sign-off-failed'
}

/**
 * Whether a group run's page offers writing and posting its ticket update
 * now: while it still goes and is not at its sign-off, whose card offers it
 * there. Pure.
 */
export function processGroupDraftsTicketUpdate(
  group: Pick<ProcessGroupRun, 'status' | 'park'>,
): boolean {
  if (group.status !== 'running' && group.status !== 'parked') return false
  return !group.park || (group.park.reason !== 'awaiting-review' && !isGroupSignOffPark(group.park))
}

/** Whether a group run waits on the person at its one sign-off, or to try its decision again. Pure. */
export function isGroupRunAtSignOff(run: Pick<ProcessGroupRun, 'status' | 'park'>): boolean {
  return run.status === 'parked' && run.park !== undefined && isGroupSignOffPark(run.park)
}

/**
 * The group runs waiting at their one sign-off, by group: one each, however many
 * legs it has. A leg held for it counts nowhere (`isHeldForGroupSignOff`), so this
 * is the only count of that decision. A group with none is absent. Pure.
 */
export function groupSignOffCounts(
  runs: ReadonlyArray<Pick<ProcessGroupRun, 'groupId' | 'status' | 'park'>>,
): ReadonlyMap<string, number> {
  const out = new Map<string, number>()
  for (const run of runs) {
    if (isGroupRunAtSignOff(run)) out.set(run.groupId, (out.get(run.groupId) ?? 0) + 1)
  }
  return out
}

/**
 * Where a live group run stands, by its legs: a project ready for its own
 * sign-off, the group's own stop or a project's ask, every project still
 * moving waiting on work elsewhere, or working — as is the group's own stop
 * while its manager holds it on its cause (`processGroupRunStopHolder`), the
 * way a run's stop the manager has reads. `undefined` once it ended.
 */
export function processGroupLiveState(
  group: ProcessGroupBadgeInput,
): ProcessGroupLiveState | undefined {
  if (group.status === 'parked') {
    if (group.park?.reason === 'sign-off') return 'sign-off'
    return processGroupRunStopHolder(group) === 'manager' ? 'running' : 'needs-you'
  }
  if (group.status !== 'running' && group.status !== 'pending') return undefined
  const ownSignOffs = !isProcessGroupOnBranch(group)
  if (ownSignOffs && group.legs.some((l) => l.status === 'at-sign-off')) return 'sign-off'
  if (group.legs.some((l) => l.status === 'needs-you')) return 'needs-you'
  if (group.legs.some((l) => l.packagePublish?.state === 'confirming')) return 'needs-you'
  if (
    group.legs.some((l) => l.status === 'waiting') &&
    !group.legs.some((l) => PROCESS_GROUP_MOVING_LEG_STATUSES.includes(l.status))
  ) {
    return 'waiting'
  }
  return 'running'
}

/**
 * How a group run reads in one word: a project ready for its own sign-off is
 * "Sign off", the group's own stop or a project's ask "Needs you" — "Manager
 * on it" while its manager holds the group's own stop — projects that only
 * wait on other work "Waiting", and one that ended with some projects done
 * — merged or with nothing changed, never left out — "Partly done".
 */
export function processGroupBadge(group: ProcessGroupBadgeInput): {
  label: string
  tone: ProcessStatusTone
} {
  if (group.park?.reason !== 'sign-off' && processGroupRunStopHolder(group) === 'manager') {
    return { label: PROCESS_RUN_WORDS.managerOnIt, tone: PROCESS_LIVE_TONE }
  }
  const live = processGroupLiveState(group)
  if (live === 'sign-off') return { label: PROCESS_RUN_WORDS.signOff, tone: 'review' }
  if (live === 'needs-you') return { label: PROCESS_RUN_WORDS.needsYou, tone: 'on_hold' }
  if (live === 'waiting') return { label: PROCESS_RUN_WORDS.waiting, tone: 'queued' }
  if (group.status === 'failed' && processGroupLegCounts(group).done > 0) {
    return PROCESS_GROUP_PARTLY_DONE_BADGE
  }
  return PROCESS_RUN_STATUS_VIEW[group.status]
}

/**
 * A group run's projects and how many are done ({@link processGroupCountLine}):
 * "N of M done" while some still go, then what they did. Skipped, left-out and
 * rejected legs are left out; the count alone when none is left. Pure.
 */
export function processGroupTotalsLine(group: Pick<ProcessGroupRun, 'legs'>): string {
  const counts = processGroupLegCounts(group)
  return PROCESS_GROUP_TOTALS_LINE(counts.total, processGroupCountLine(counts))
}

/**
 * The legs by dependency level — the order the pipeline draws them in — each as
 * a row: where it stands, what it waits for (a leg at its sign-off, what its
 * merge waits for), what opening its own run is for, whether its work can be
 * marked as landed outside its run, and how it landed once marked. Pure.
 */
export function processGroupLegRows(group: ProcessGroupRun): ProcessGroupLegRow[][] {
  const byId = new Map(group.legs.map((l) => [l.id, l]))
  const groupPublishes = isGroupPublishPark(group)
  return processGroupLegWaves(group.legs).map((wave) =>
    wave.flatMap((id) => {
      const leg = byId.get(id)
      if (!leg) return []
      const held = leg.status === 'at-sign-off' && isProcessGroupOnBranch(group)
      const view = held
        ? { label: GROUP_SIGN_OFF_TEXT.finished, tone: 'review' as const }
        : processGroupLegStatusView(leg)
      const totals = group.totals?.legs[leg.id]
      const waitsFor = held ? GROUP_SIGN_OFF_TEXT.heldLine : legWaitsFor(group, leg)
      const packagePublish = processGroupPackagePublishView(group, leg)
      return [
        {
          leg,
          label: view.label,
          tone: view.tone,
          openLabel:
            (held ? undefined : PROCESS_GROUP_LEG_OPEN_LABELS[leg.status]) ??
            PROCESS_GROUP_LEG_OPEN_LABEL,
          readyForSignOff: leg.status === 'at-sign-off' && !held,
          ...(waitsFor ? { waitsFor } : {}),
          ...(totals ? { totals } : {}),
          ...(leg.rebuildError ? { error: leg.rebuildError } : {}),
          canMarkLanded: !processGroupLegLandingRefusal(group, leg.id),
          ...(leg.landedBy ? { landed: landedText(leg.landedBy) } : {}),
          ...(leg.followsOpenRun ? { follows: PROCESS_GROUP_LEG_FOLLOWS_OPEN_RUN } : {}),
          ...(leg.status === 'at-publish' && !groupPublishes ? { publishes: true as const } : {}),
          ...(publishesNow(group, leg) ? { publishesNow: true as const } : {}),
          ...(processGroupLegSettable(group, leg) ? { settable: true as const } : {}),
          ...(packagePublish ? { packagePublish } : {}),
          ...(leg.baseFellBack
            ? {
                fellBack: PROCESS_GROUP_LEG_BASE_FELL_BACK(
                  leg.baseFellBack.from,
                  leg.baseFellBack.to,
                ),
              }
            : {}),
        },
      ]
    }),
  )
}

/**
 * How a leg's status reads: left out for a leg the group's sign-off left out,
 * done with nothing changed for a leg whose run committed nothing, never
 * merging or merged.
 */
export function processGroupLegStatusView(
  leg: Pick<ProcessGroupLeg, 'status' | 'committedNothing' | 'leftOut'>,
): {
  label: string
  tone: ProcessStatusTone
} {
  if (leg.leftOut) return PROCESS_GROUP_LEFT_OUT_LEG_VIEW
  const unchanged = leg.committedNothing
    ? PROCESS_GROUP_COMMITTED_NOTHING_LEG_VIEW[leg.status]
    : undefined
  return unchanged ?? PROCESS_GROUP_LEG_STATUS_VIEW[leg.status]
}

function publishesNow(group: ProcessGroupRun, leg: ProcessGroupLeg): boolean {
  return (
    isProcessGroupOnBranch(group) &&
    !!leg.runId &&
    PROCESS_GROUP_LEG_PUBLISHES_NOW.includes(leg.status)
  )
}

function legWaitsFor(group: ProcessGroupRun, leg: ProcessGroupLeg): string | undefined {
  if (leg.status === 'at-sign-off') {
    const gate = processGroupLegMergeGate(group, leg.id)
    return gate.canMerge ? undefined : gate.reason
  }
  if (leg.status === 'waiting') return processGroupLegWaitLine(leg)
  if (leg.status !== 'blocked') return undefined
  const hold = processGroupLegPublishHold(group, leg)
  if (hold) return hold.reason
  const met = isProcessGroupOnBranch(group) ? ['integrated', 'at-sign-off'] : ['integrated']
  const waiting = leg.dependsOn.filter(
    (d) => !met.includes(group.legs.find((l) => l.id === d)?.status ?? ''),
  )
  return waiting.length > 0
    ? `Waits for ${waiting.map((d) => legTitle(group, d)).join(' and ')}`
    : undefined
}

/** The card a group run leaves in the chat. Its one action opens the group run. */
export function processGroupCardView(group: ProcessGroupRun): ProcessGroupCardView {
  const badge = processGroupBadge(group)
  return {
    title: group.title,
    badge,
    sub: processGroupTotalsLine(group),
    ...cardBody(group, badge.tone, processGroupLegCounts(group)),
    cta: PROCESS_GROUP_CARD_CTA,
  }
}

function cardBody(
  group: ProcessGroupRun,
  tone: ProcessStatusTone,
  counts: ProcessGroupLegCounts,
): { body?: { text: string; tone: ProcessStatusTone } } {
  if (group.park) return { body: { text: group.park.message, tone } }
  if (group.status === 'succeeded') {
    return {
      body: { text: processGroupDoneHeadline(counts) ?? PROCESS_RUN_WORDS.done, tone: 'done' },
    }
  }
  if (group.status === 'failed' && group.error) {
    return { body: { text: group.error, tone: 'stuck' } }
  }
  const ready = group.legs.filter((l) => l.status === 'at-sign-off').map((l) => l.projectId)
  if (ready.length > 0 && !isProcessGroupOnBranch(group)) {
    return {
      body: {
        text: `${andList(ready)} ${ready.length === 1 ? 'is' : 'are'} ready for sign-off`,
        tone: 'review',
      },
    }
  }
  return {}
}

/**
 * What the group run waits on the person for, and how they may answer: the
 * choices its park offers, and — to try a failed merge again — the leg, on the
 * mode it was merged with (merge when none) and the modes it may take.
 */
export function processGroupParkView(group: ProcessGroupRun): ProcessGroupParkView | undefined {
  const park = group.park
  if (group.status !== 'parked' || !park) return undefined
  const hold = processGroupRunStopHolder(group) === 'manager' ? park.hold : undefined
  const leg = park.legId ? group.legs.find((l) => l.id === park.legId) : undefined
  const retriesMerge = leg !== undefined && park.reason === 'integration-failed'
  return {
    message: stripRunSlotWaitParenthetical(park.message),
    ...(leg ? { leg } : {}),
    choices: processGroupParkChoices(park),
    toMerge: retriesMerge ? [{ leg, mode: leg.integrationMode ?? 'merge' }] : [],
    modes: retriesMerge ? processGroupLegIntegrationModes(group, leg.id) : [],
    ...(leg && processGroupLegSettable(group, leg) ? { settingsLeg: leg } : {}),
    ...(hold ? { heldBy: { status: PROCESS_GROUP_HELD_STATUS(hold.label), why: hold.why } } : {}),
  }
}

/**
 * The answer to send for a park choice: the stop it is for, the mode picked for
 * a retried merge, and, for a provider refresh, the exact one the park shows. Pure.
 */
export function processGroupResumeInput(
  choice: ProcessGroupResumeChoice,
  park: Pick<ProcessGroupPark, 'parkedAt' | 'contract'>,
  opts: { modes?: Record<string, ProcessIntegrationMode>; note?: string } = {},
): ProcessGroupStopAnswerInput {
  const note = opts.note?.trim()
  const refresh = choice === 'refresh-contract' ? park.contract?.refresh?.key : undefined
  return {
    choice,
    parkedAt: park.parkedAt,
    ...(refresh ? { contractRefreshKey: refresh } : {}),
    ...(note ? { note } : {}),
    ...(choice === 'retry-integration' && opts.modes && Object.keys(opts.modes).length > 0
      ? { integration: opts.modes }
      : {}),
  }
}

/** How long a group run (or one of its legs) has worked at `now`, live while a step runs. */
export function processGroupWorkMs(
  totals: { workMs: number; ticking: boolean; at: number } | undefined,
  now: number,
): number | undefined {
  if (!totals) return undefined
  return totals.workMs + (totals.ticking ? Math.max(0, now - totals.at) : 0)
}

const shortSha = (sha: string) => sha.slice(0, PROCESS_GROUP_SHORT_SHA_LENGTH)

function landedText(landing: NonNullable<ProcessGroupLeg['landedBy']>): string {
  return `On ${landing.baseRef} as ${shortSha(landing.commit)} — ${
    PROCESS_GROUP_LANDING_SOURCE_WORDS[landing.source]
  }`
}

/**
 * Whether an ended group run can be resumed, and what resuming starts — once
 * each merged prerequisite is rebuilt as its plan says (`rebuilds`, by leg id;
 * one not read yet is rebuilt only if needed), with why; or why it cannot yet
 * — a leg it would start still needs one not merged. Nothing for a group run
 * still going, cancelled, or with no leg left waiting. Pure.
 */
export function processGroupResumeView(
  group: ProcessGroupRun,
  rebuilds: Readonly<Record<string, ProcessGroupRebuildPlan>> = {},
): ProcessGroupResumeView | undefined {
  const refusal = processGroupReopenRefusal(group)
  if (
    refusal === PROCESS_GROUP_REOPEN_LIVE ||
    refusal === PROCESS_GROUP_REOPEN_CANCELLED ||
    refusal === PROCESS_GROUP_REOPEN_NOTHING
  ) {
    return undefined
  }
  if (refusal) return { canResume: false, reason: refusal }
  const plan = processGroupReopenPlan(group)
  const summary = processGroupRebuildSummary(plan.rebuilt.map((l) => plannedOf(l, rebuilds)))
  return {
    canResume: true,
    effect: processGroupStartWords(
      andList(plan.legs.map((l) => l.projectId)),
      plan.legs.length,
      summary,
      PROCESS_GROUP_RESUME_AGENT,
    ),
  }
}

/** Whether a stopped group run offers Revive: cancelled, and not one another run's step started. Pure. */
export function processGroupCanRevive(
  group: Pick<ProcessGroupRun, 'status' | 'parentRunId'>,
): boolean {
  return processGroupReviveRefusal(group) === undefined
}

/** A group run as it shows the moment Revive is pressed: going again, before the answer comes. Pure. */
export function processGroupRevivedShown(group: ProcessGroupRun): ProcessGroupRun {
  return { ...group, status: 'running' }
}

/** The merged prerequisites resuming an ended group run rebuilds first — whose plans its Resume states. Pure. */
export function processGroupResumeRebuildLegIds(group: ProcessGroupRun | undefined): string[] {
  if (!group || processGroupReopenRefusal(group)) return []
  return processGroupReopenPlan(group).rebuilt.map((l) => l.id)
}

/** The leg whose rebuild plan marking it as landed states: a group run still going that has legs needing it. Pure. */
export function processGroupLandingPlanLegIds(
  group: ProcessGroupRun | undefined,
  legId: string,
): string[] {
  if (!group || PROCESS_RUN_TERMINAL_STATUSES.includes(group.status)) return []
  return group.legs.some((l) => l.dependsOn.includes(legId)) ? [legId] : []
}

/**
 * What marking a leg as landed leads to for the legs that need it: in a group
 * run still going, they start once it is rebuilt as `plan` says (only if
 * needed, while it is not read), with why; an ended one is resumed to start
 * them. Nothing when no leg needs it. Pure.
 */
export function processGroupLandedNextView(
  group: ProcessGroupRun,
  legId: string,
  plan?: ProcessGroupRebuildPlan,
): string | undefined {
  const dependents = group.legs.filter((l) => l.dependsOn.includes(legId))
  if (dependents.length === 0) return undefined
  const names = andList(dependents.map((l) => l.projectId))
  if (PROCESS_RUN_TERMINAL_STATUSES.includes(group.status))
    return PROCESS_GROUP_LANDED_RESUME_NEXT(names)
  const leg = group.legs.find((l) => l.id === legId)
  const summary = processGroupRebuildSummary([
    plannedOf(leg ?? { id: legId, projectId: legId }, plan ? { [legId]: plan } : {}),
  ])
  return processGroupStartWords(names, dependents.length, summary)
}

const plannedOf = (
  leg: Pick<ProcessGroupLeg, 'id' | 'projectId'>,
  rebuilds: Readonly<Record<string, ProcessGroupRebuildPlan>>,
): { projectId: string; plan?: ProcessGroupRebuildPlan } => {
  const plan = rebuilds[leg.id]
  return { projectId: leg.projectId, ...(plan ? { plan } : {}) }
}

/** A leg's landing check as a person reads it: the commit, where it is and how it was found — or every problem. Pure. */
export function processGroupLandingCheckView(
  check: ProcessGroupLegLandingCheck,
): ProcessGroupLandingCheckView {
  const landing = check.landing
  if (!landing) return { landed: false, lines: check.problems }
  return {
    landed: true,
    lines: [
      `Commit ${shortSha(landing.commit)}${landing.subject ? ` — “${landing.subject}”` : ''}`,
      `On ${landing.baseRef} — ${PROCESS_GROUP_LANDING_SOURCE_WORDS[landing.source]}`,
      PROCESS_GROUP_LANDING_FEATURES_DONE,
    ],
  }
}
