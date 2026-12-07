import type { ProcessGroupDemoLegView, ProcessGroupDemoView } from 'thefactory-tools/types'

import { GROUP_SIGN_OFF_DEMO_TEXT } from './groupSignOffDemoConstants'
import type {
  GroupSignOffDemoDraft,
  GroupSignOffDemoRepo,
  GroupSignOffDemoRow,
  GroupSignOffDemoScreen,
  GroupSignOffDemoState,
} from './groupSignOffDemoTypes'
import type { ProcessStatusTone } from './processView'

const TEXT = GROUP_SIGN_OFF_DEMO_TEXT

const TONE: Record<ProcessGroupDemoLegView['status'], ProcessStatusTone> = {
  waiting: 'queued',
  building: 'running',
  ready: 'done',
  stale: 'review',
  failed: 'stuck',
  stopped: 'on_hold',
}

const joinAnd = (words: readonly string[]): string =>
  words.length <= 1
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`

/** A fresh ask: no note, every repo ticked. */
export function groupSignOffDemoDraft(
  repos: readonly GroupSignOffDemoRepo[],
  demo?: ProcessGroupDemoView,
): GroupSignOffDemoDraft {
  return demo
    ? { note: demo.note, legIds: demo.legs.map((leg) => leg.legId) }
    : { note: '', legIds: repos.map((repo) => repo.legId) }
}

function row(
  demo: ProcessGroupDemoView,
  leg: ProcessGroupDemoLegView,
  names: { leg: (leg: ProcessGroupDemoLegView) => string; project: (id: string) => string },
): GroupSignOffDemoRow {
  const label =
    leg.status === 'waiting' && leg.waitsFor?.length
      ? TEXT.status.waitsFor(joinAnd(leg.waitsFor.map(names.project)))
      : TEXT.status[leg.status]
  const line = [demo.branch, leg.adds].filter(Boolean).join(' · ')
  return {
    legId: leg.legId,
    name: names.leg(leg),
    badge: { label, tone: TONE[leg.status] },
    line,
    ...(leg.error ? { error: leg.error } : {}),
  }
}

/**
 * The demo card as it shows now: the ask while there is no demo or it is
 * being changed, else building, ready, stale (out of date) or failed — a
 * stopped demo shows as failed, with Try again. Names come from the repos the
 * sign-off shows, by leg id, else by project id.
 */
export function groupSignOffDemoScreen(
  state: Pick<GroupSignOffDemoState, 'data' | 'editing' | 'draft'>,
  repos: readonly GroupSignOffDemoRepo[],
): GroupSignOffDemoScreen | undefined {
  const { data, editing, draft } = state
  if (!data || (!data.demo && !data.canBuild)) return undefined
  const demo = data.demo
  const byLeg = new Map(repos.map((repo) => [repo.legId, repo.name]))
  const legName = (leg: ProcessGroupDemoLegView) => byLeg.get(leg.legId) ?? leg.projectId
  const projectNames = new Map((demo?.legs ?? []).map((leg) => [leg.projectId, legName(leg)]))
  const names = { leg: legName, project: (id: string) => projectNames.get(id) ?? id }
  const ask = {
    repos: repos.map((repo) => ({ ...repo, ticked: draft.legIds.includes(repo.legId) })),
    note: draft.note,
    canSend: draft.note.trim().length > 0 && draft.legIds.length > 0,
  }
  if (!demo || editing) {
    return { phase: 'ask', ...ask, canCancel: !!demo, rows: [], howTo: [] }
  }
  const rows = demo.legs.map((leg) => row(demo, leg, names))
  const phase = demo.state === 'stopped' ? 'failed' : demo.state === 'stale' ? 'stale' : demo.state
  const checks = [...new Set(demo.legs.flatMap((leg) => leg.checks ?? []))]
  return {
    phase,
    ...ask,
    canCancel: false,
    rows,
    startedAt: demo.startedAt,
    ...(phase === 'ready' ? { checkout: `git checkout ${demo.branch}` } : {}),
    howTo: demo.legs.flatMap((leg) => (leg.howTo ? [`${legName(leg)}: ${leg.howTo}`] : [])),
    ...(phase === 'ready' && checks.length > 0
      ? { checksLine: TEXT.checksPass(joinAnd(checks), demo.legs.length) }
      : {}),
  }
}

/** The demo as it shows the moment Build is pressed: every chosen repo waiting. */
export function groupSignOffDemoAsked(
  draft: GroupSignOffDemoDraft,
  repos: readonly GroupSignOffDemoRepo[],
  groupRunId: string,
  now: number,
): ProcessGroupDemoView {
  return {
    groupRunId,
    branch: '',
    note: draft.note.trim(),
    by: 'person',
    startedAt: now,
    state: 'building',
    legs: repos
      .filter((repo) => draft.legIds.includes(repo.legId))
      .map((repo) => ({ legId: repo.legId, projectId: repo.legId, status: 'waiting' as const })),
  }
}

/** The demo as it shows the moment Rebuild is pressed: what is not ready waits again. */
export function groupSignOffDemoRebuilding(
  demo: ProcessGroupDemoView,
  now: number,
): ProcessGroupDemoView {
  return {
    ...demo,
    state: 'building',
    startedAt: now,
    legs: demo.legs.map((leg) =>
      leg.status === 'ready'
        ? leg
        : { legId: leg.legId, projectId: leg.projectId, status: 'waiting' },
    ),
  }
}

/** The demo as it shows the moment Stop is pressed: what was building or waiting is stopped. */
export function groupSignOffDemoStopped(demo: ProcessGroupDemoView): ProcessGroupDemoView {
  return {
    ...demo,
    state: 'stopped',
    legs: demo.legs.map((leg) =>
      leg.status === 'waiting' || leg.status === 'building' ? { ...leg, status: 'stopped' } : leg,
    ),
  }
}
