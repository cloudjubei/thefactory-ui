import { PROCESS_PLAN_GATE_STEP_ID } from 'thefactory-tools/constants'
import type { ProcessDecisionClient } from 'thefactory-tools/types'

import {
  GROUP_PLAN_ACTION_LABELS,
  GROUP_PLAN_CONFIRM_COPY,
  GROUP_PLAN_KEPT_OUT_LINES,
  GROUP_PLAN_REMOVED_LINES,
} from './groupPlanGateConstants'
import type {
  GroupPlanActing,
  GroupPlanAction,
  GroupPlanActionView,
  GroupPlanConfirmView,
  GroupPlanKeptOutLegView,
  GroupPlanKeptOutRow,
  GroupPlanLegsKnown,
  GroupPlanLegStanding,
  GroupPlanLegView,
  GroupPlanPhase,
  GroupPlanRemovedLegView,
  GroupPlanRemovedRow,
  GroupPlanView,
} from './groupPlanGateTypes'

/** Whether a story of the group's plan waits at its plan gate. Pure. */
export function groupPlanLegAtGate(leg: Pick<GroupPlanLegView, 'park'>): boolean {
  return leg.park?.stepId === PROCESS_PLAN_GATE_STEP_ID
}

/** Whether any story of the group's plan waits at its plan gate. Pure. */
export function groupPlanAnyAtGate(view: GroupPlanView): boolean {
  return view.legs.some(groupPlanLegAtGate)
}

function titleOf(view: GroupPlanView, legId: string): string {
  return (
    view.legs.find((l) => l.legId === legId)?.title ??
    view.keptOutLegs?.find((l) => l.legId === legId)?.title ??
    view.removedLegs?.find((l) => l.legId === legId)?.title ??
    legId
  )
}

function actionView(
  action: GroupPlanAction,
  acting: GroupPlanActing | undefined,
  legId: string | undefined,
  confirm?: GroupPlanConfirmView,
): GroupPlanActionView {
  return {
    action,
    label: GROUP_PLAN_ACTION_LABELS[action],
    pending: acting?.action === action && acting.legId === legId,
    disabled: acting !== undefined,
    ...(confirm ? { confirm } : {}),
  }
}

/** A story of the group and where it stands: one the group does not plan counts as approved, as its host counts it. */
type Member = {
  legId: string
  title: string
  standing: GroupPlanLegStanding
  removesWith?: GroupPlanLegView['removesWith']
  holdsGroup?: true
}

function membersOf(view: Pick<GroupPlanView, 'legs' | 'keptOutLegs'>): Member[] {
  return [
    ...view.legs,
    ...(view.keptOutLegs ?? []).map((k) => ({ ...k, standing: 'approved' as const })),
  ]
}

/** With these stories left the host ends the group: every one is rejected, and none of them holds it. */
function endsGroup(left: readonly Pick<Member, 'standing' | 'holdsGroup'>[]): boolean {
  return left.every((m) => m.standing === 'rejected' && !m.holdsGroup)
}

/** The group's plan is still decided: its stories can be acted on. */
function deciding(view: GroupPlanView): boolean {
  return !view.ended && !view.approved
}

/**
 * Remove, asked first: what it does to that story, every story that leaves
 * with it, then what is left — the stories that start when every one left is
 * approved, the ones whose plans the group still waits on, or that the group
 * ends with none, or only rejected ones, left.
 */
function removeAction(
  view: GroupPlanView,
  leg: Pick<Member, 'legId' | 'title' | 'removesWith'>,
  as: keyof typeof GROUP_PLAN_CONFIRM_COPY.remove.question,
  acting: GroupPlanActing | undefined,
): GroupPlanActionView {
  const c = GROUP_PLAN_CONFIRM_COPY.remove
  const leaving = (leg.removesWith ?? []).map((d) => d.legId)
  const left = membersOf(view).filter((m) => m.legId !== leg.legId && !leaving.includes(m.legId))
  const undecided = left.filter((m) => m.standing !== 'approved')
  const ends = endsGroup(left)
  const list = (label: string, names: string[]) => (names.length > 0 ? [{ label, names }] : [])
  return actionView('remove', acting, leg.legId, {
    question: c.question[as](leg.title),
    lists: [
      ...list(
        c.leavesWith,
        leaving.map((id) => titleOf(view, id)),
      ),
      ...(ends
        ? []
        : list(
            undecided.length > 0 ? c.waitsOn : c.starts,
            (undecided.length > 0 ? undecided : left).map((m) => m.title),
          )),
    ],
    ...(ends ? { note: left.length === 0 ? c.ends : c.endsRejected } : {}),
    confirm: c.confirm,
    cancel: c.cancel,
  })
}

/**
 * What the person can do to one story the group plans, while the plan is still
 * decided: Remove, and with it Reject while the story waits at its gate, or
 * Replan once it is rejected and the group on hold. Reject and Remove are
 * asked first. Each held while any action goes. Pure.
 */
export function groupPlanLegActions(
  view: GroupPlanView,
  leg: GroupPlanLegView,
  phase: GroupPlanPhase,
  acting?: GroupPlanActing,
): GroupPlanActionView[] {
  if (!deciding(view)) return []
  if (leg.standing === 'rejected' && phase !== 'held') return []
  const remove = removeAction(view, leg, leg.standing, acting)
  if (leg.standing === 'rejected') return [actionView('replan', acting, leg.legId), remove]
  if (!groupPlanLegAtGate(leg)) return [remove]
  const c = GROUP_PLAN_CONFIRM_COPY.reject
  const ends = endsGroup(membersOf(view).filter((m) => m.legId !== leg.legId))
  return [
    actionView('reject', acting, leg.legId, {
      question: ends ? c.questionEnds(leg.title) : c.question(leg.title),
      lists: [],
      ...(ends ? { note: c.ends } : {}),
      confirm: c.confirm,
      cancel: c.cancel,
    }),
    remove,
  ]
}

/**
 * The stories the group does not plan again, each with why and the run the
 * group follows: with Remove while the plan is decided — and Replan once that
 * run is over with its story not merged —, listed without buttons after. Pure.
 */
export function groupPlanKeptOutRows(
  view: GroupPlanView,
  projectNames: Readonly<Record<string, string>>,
  acting?: GroupPlanActing,
): GroupPlanKeptOutRow[] {
  return (view.keptOutLegs ?? []).map((k) => ({
    legId: k.legId,
    projectName: projectNames[k.projectId] ?? k.projectId,
    title: k.title,
    reason: k.reason,
    line: GROUP_PLAN_KEPT_OUT_LINES[k.replannable ? 'run-over' : k.reason],
    ...(k.openRunId ? { openRun: { runId: k.openRunId, projectId: k.projectId } } : {}),
    actions: deciding(view)
      ? [
          ...(k.replannable ? [actionView('replan', acting, k.legId)] : []),
          removeAction(view, k, k.replannable ? 'run-over' : k.reason, acting),
        ]
      : [],
  }))
}

/**
 * Run approved legs, while the group is on hold and some story would start:
 * asked first, naming the stories that start and those that leave the group.
 * Absent otherwise. Pure.
 */
export function groupPlanRunApproved(
  view: GroupPlanView,
  acting?: GroupPlanActing,
): GroupPlanActionView | undefined {
  const toRun = view.approvedToRun ?? []
  if (!view.held || view.ended || toRun.length === 0) return undefined
  const c = GROUP_PLAN_CONFIRM_COPY.runApproved
  const leaves = membersOf(view)
    .filter((m) => !toRun.includes(m.legId))
    .map((m) => m.title)
  return actionView('run-approved', acting, undefined, {
    question: c.question,
    lists: [
      { label: c.starts, names: toRun.map((id) => titleOf(view, id)) },
      ...(leaves.length > 0 ? [{ label: c.leaves, names: leaves }] : []),
    ],
    confirm: c.confirm,
    cancel: c.cancel,
  })
}

/**
 * Every story that left the group while its plan was on hold, oldest first,
 * with why: removed, not approved when the approved legs ran, or removed with
 * the story it needs — named. While the plan is decided, one the host can
 * bring back offers Bring back, which goes at once. Pure.
 */
export function groupPlanRemovedRows(
  view: GroupPlanView,
  projectNames: Readonly<Record<string, string>>,
  acting?: GroupPlanActing,
): GroupPlanRemovedRow[] {
  return (view.removedLegs ?? []).map((r) => ({
    legId: r.legId,
    projectName: projectNames[r.projectId] ?? r.projectId,
    title: r.title,
    reason: r.reason,
    line:
      r.reason === 'dependency-removed'
        ? r.because
          ? GROUP_PLAN_REMOVED_LINES['dependency-removed'](titleOf(view, r.because))
          : GROUP_PLAN_REMOVED_LINES.removed
        : GROUP_PLAN_REMOVED_LINES[r.reason],
    actions: r.restorable && deciding(view) ? [actionView('restore', acting, r.legId)] : [],
  }))
}

function withStanding(
  leg: GroupPlanLegView,
  status: string,
  standing: GroupPlanLegStanding,
): GroupPlanLegView {
  const { park: _park, plan: _plan, featureChanges: _changes, holdsGroup: _holds, ...rest } = leg
  return { ...rest, status, standing }
}

function approvedToRun(members: readonly Member[]): string[] {
  const takenOut = new Set(
    members
      .filter((m) => m.standing !== 'approved')
      .flatMap((m) => (m.removesWith ?? []).map((d) => d.legId)),
  )
  return members
    .filter((m) => m.standing === 'approved' && !takenOut.has(m.legId))
    .map((m) => m.legId)
}

function settled(view: GroupPlanView): GroupPlanView {
  const { held: _held, approvedToRun: _toRun, ...rest } = view
  const members = membersOf(view)
  if (endsGroup(members)) return { ...rest, ended: true }
  const held = members.some((m) => m.standing === 'rejected')
  return {
    ...rest,
    ...(held ? { held: true as const } : {}),
    approvedToRun: approvedToRun(members),
  }
}

function edited(
  view: GroupPlanView,
  legId: string,
  status: string,
  standing: GroupPlanLegStanding,
): GroupPlanView {
  if (!view.legs.some((l) => l.legId === legId)) return view
  return settled({
    ...view,
    legs: view.legs.map((l) => (l.legId === legId ? withStanding(l, status, standing) : l)),
  })
}

/** The group's plan with one story's plan rejected, at once: the group on hold, or ended with every plan rejected. Pure. */
export function withGroupPlanLegRejected(view: GroupPlanView, legId: string): GroupPlanView {
  return edited(view, legId, 'cancelled', 'rejected')
}

/**
 * The group's plan with a story planned again, at once: waiting on its new
 * plan — one the group did not plan joining the stories it does. Pure.
 */
export function withGroupPlanLegReplanned(view: GroupPlanView, legId: string): GroupPlanView {
  const keptOut = view.keptOutLegs?.find((k) => k.legId === legId)
  if (keptOut) {
    const { reason: _reason, openRunId, replannable: _again, ...story } = keptOut
    return settled({
      ...view,
      legs: [
        ...view.legs,
        { ...story, runId: openRunId ?? '', status: 'running', standing: 'waiting' },
      ],
      keptOutLegs: view.keptOutLegs?.filter((k) => k !== keptOut),
    })
  }
  return edited(view, legId, 'running', 'waiting')
}

type Leaving = {
  legId: string
  reason: GroupPlanRemovedLegView['reason']
  because?: string
}

function without(
  view: GroupPlanView,
  leaving: readonly Leaving[],
  at: number,
  decidedVia: ProcessDecisionClient,
): GroupPlanView {
  const gone = new Set(leaving.map((l) => l.legId))
  const kept = <T extends Pick<GroupPlanLegView, 'legId' | 'removesWith'>>(legs: readonly T[]) =>
    legs
      .filter((l) => !gone.has(l.legId))
      .map((l): T => {
        const { removesWith, ...rest } = l
        const still = (removesWith ?? []).filter((d) => !gone.has(d.legId))
        return (still.length > 0 ? { ...rest, removesWith: still } : rest) as T
      })
  const removedLegs = leaving.flatMap(({ legId, reason, because }): GroupPlanRemovedLegView[] => {
    const planned = view.legs.find((l) => l.legId === legId)
    const story = planned ?? view.keptOutLegs?.find((k) => k.legId === legId)
    if (!story) return []
    return [
      {
        legId,
        projectId: story.projectId,
        storyId: story.storyId,
        title: story.title,
        ...(planned ? { planningRunId: planned.runId } : {}),
        reason,
        ...(because ? { because } : {}),
        at,
        decidedBy: 'person',
        decidedVia,
      },
    ]
  })
  return {
    ...view,
    legs: kept(view.legs),
    ...(view.keptOutLegs ? { keptOutLegs: kept(view.keptOutLegs) } : {}),
    removedLegs: [...(view.removedLegs ?? []), ...removedLegs],
  }
}

/**
 * The group's plan with a story removed, at once, and every story that needs
 * it removed with it, naming it; the group stays on hold while a rejected
 * story is left, goes on once every one left is approved, and ends with none,
 * or only rejected ones, left. Pure.
 */
export function withGroupPlanLegRemoved(
  view: GroupPlanView,
  legId: string,
  at: number,
  decidedVia: ProcessDecisionClient,
): GroupPlanView {
  const leg = membersOf(view).find((m) => m.legId === legId)
  if (!leg) return view
  const dependents = (leg.removesWith ?? []).map((d) => ({
    legId: d.legId,
    reason: 'dependency-removed' as const,
    because: d.because,
  }))
  return settled(without(view, [{ legId, reason: 'removed' }, ...dependents], at, decidedVia))
}

/** Every story of the group as it stands now, to bring one back as it stood. Pure. */
export function groupPlanLegsKnown(
  view: GroupPlanView,
  before: GroupPlanLegsKnown = new Map(),
): GroupPlanLegsKnown {
  return new Map([
    ...before,
    ...view.legs.map((leg) => [leg.legId, { leg }] as const),
    ...(view.keptOutLegs ?? []).map((keptOut) => [keptOut.legId, { keptOut }] as const),
  ])
}

/**
 * The group's plan with a removed story brought back, at once, and every story
 * that comes back with it: as each was last `known` in the group — one whose
 * planning its removal stopped waiting on a new plan. A planned one not known
 * waits on its plan too; one the group did not plan and does not know stays
 * listed until the host places it. Pure.
 */
export function withGroupPlanLegRestored(
  view: GroupPlanView,
  legId: string,
  known: GroupPlanLegsKnown = new Map(),
): GroupPlanView {
  const removed = view.removedLegs?.find((r) => r.legId === legId)
  if (!removed) return view
  const legs: GroupPlanLegView[] = []
  const keptOut: GroupPlanKeptOutLegView[] = []
  for (const id of [legId, ...(removed.restoresWith ?? [])]) {
    const row = view.removedLegs?.find((r) => r.legId === id)
    const was = known.get(id)
    if (!row) continue
    if (was && 'keptOut' in was) keptOut.push(was.keptOut)
    else if (was) {
      legs.push(
        was.leg.standing === 'waiting' ? withStanding(was.leg, 'running', 'waiting') : was.leg,
      )
    } else if (row.planningRunId) {
      const { projectId, storyId, title, planningRunId } = row
      legs.push({
        legId: id,
        projectId,
        storyId,
        title,
        runId: planningRunId,
        status: 'running',
        standing: 'waiting',
      })
    }
  }
  const back = new Set([...legs, ...keptOut].map((l) => l.legId))
  return settled({
    ...view,
    legs: [...view.legs, ...legs],
    ...(view.keptOutLegs || keptOut.length > 0
      ? { keptOutLegs: [...(view.keptOutLegs ?? []), ...keptOut] }
      : {}),
    removedLegs: view.removedLegs?.filter((r) => !back.has(r.legId)),
  })
}

/**
 * The group's plan once its approved legs run, at once: every story not
 * approved leaves it, with every approved one that needs one of them, and the
 * hold is off. Pure.
 */
export function withGroupPlanApprovedRun(
  view: GroupPlanView,
  at: number,
  decidedVia: ProcessDecisionClient,
): GroupPlanView {
  const toRun = view.approvedToRun ?? []
  if (!view.held || toRun.length === 0) return view
  const members = membersOf(view)
  const notApproved = members.filter((m) => m.standing !== 'approved')
  const leaving = members
    .filter((m) => !toRun.includes(m.legId))
    .map(({ legId, standing }): Leaving => {
      if (standing !== 'approved') return { legId, reason: 'not-approved' }
      const because = notApproved
        .flatMap((m) => m.removesWith ?? [])
        .find((d) => d.legId === legId)?.because
      return { legId, reason: 'dependency-removed', ...(because ? { because } : {}) }
    })
  const { held: _held, approvedToRun: _toRun, ...released } = without(view, leaving, at, decidedVia)
  return released
}
