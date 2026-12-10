import type { ProcessGroupLeg, ProcessGroupRun, ProcessRun } from 'thefactory-tools/types'
import { isProcessGroupLegCommittedNothing, nextProcessGroupStep } from 'thefactory-tools/utils'
import {
  processAlreadyLandedOffer,
  processGroupLegRows,
  type ProcessAlreadyLandedOffer,
  type ProcessGroupLegRow,
} from 'thefactory-ui/headless'

const leg = (over: Partial<ProcessGroupLeg> & Pick<ProcessGroupLeg, 'id'>): ProcessGroupLeg => ({
  projectId: over.id,
  storyId: `story-${over.id}`,
  title: 'ABC-321 Weekly review',
  dependsOn: [],
  status: 'running',
  runId: `run-${over.id}`,
  ...over,
})

const legsOf = (status: ProcessGroupLeg['status']): ProcessGroupLegRow[] =>
  processGroupLegRows({
    id: 'group-run-abc-321',
    groupId: 'shop',
    title: 'ABC-321 Weekly review',
    status: 'running',
    legs: [
      leg({
        id: 'shop-research',
        title: 'ABC-321 Compare review layouts',
        status,
        committedNothing: true,
      }),
      leg({ id: 'shop-api', title: 'ABC-321 Weekly review endpoint', status }),
    ],
    startedAt: Date.parse('2026-11-19T08:00:00.000Z'),
    updatedAt: Date.parse('2026-11-19T09:00:00.000Z'),
  } satisfies ProcessGroupRun).flat()

/** A group's legs once approved: one whose run committed nothing, beside one that merged work. */
export const COMMITTED_NOTHING_LEG_STATES = {
  settling: legsOf('integrating'),
  settled: legsOf('integrated'),
} satisfies Record<string, ProcessGroupLegRow[]>

export type CommittedNothingLegStateId = keyof typeof COMMITTED_NOTHING_LEG_STATES

const groupOf = (
  status: ProcessGroupRun['status'],
  legs: ProcessGroupLeg[],
  updatedAt = Date.parse('2026-11-19T09:00:00.000Z'),
): ProcessGroupRun => ({
  id: 'group-run-abc-321',
  groupId: 'shop',
  title: 'ABC-321 Weekly review',
  status,
  legs,
  startedAt: Date.parse('2026-11-19T08:00:00.000Z'),
  updatedAt,
  ...(status === 'succeeded' ? { endedAt: updatedAt } : {}),
})

const research = (status: ProcessGroupLeg['status']) =>
  leg({
    id: 'shop-research',
    title: 'ABC-321 Compare review layouts',
    status,
    committedNothing: true,
  })
const api = (status: ProcessGroupLeg['status']) =>
  leg({ id: 'shop-api', title: 'ABC-321 Weekly review endpoint', status })
const web = (status: ProcessGroupLeg['status'], dependsOn: string[]) =>
  leg({ id: 'shop-web', title: 'ABC-321 Weekly review page', status, dependsOn })

const SHA = '3e4fcebd2a91c0ffee000000000000000000beef'
const ENDED_AT = Date.parse('2026-11-19T09:00:00.000Z')
const LEFT_OUT = { reason: 'Not needed for this ticket', at: ENDED_AT }

const legRun = (legId: string, over: Partial<ProcessRun>): ProcessRun => ({
  id: `run-${legId}`,
  projectId: legId,
  scope: { kind: 'project', projectId: legId },
  title: 'ABC-321 Weekly review',
  input: { runner: 'cli' },
  status: 'succeeded',
  loopCounts: {},
  startedAt: Date.parse('2026-11-19T08:00:00.000Z'),
  updatedAt: ENDED_AT,
  plan: {
    definitionId: 'feature-default',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Feature',
    frozenAt: 0,
    steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }],
    loops: [],
  },
  ledger: [],
  ...over,
})

const rejectedAtSignOff: ProcessRun['ledger'][number] = {
  id: 'sign-off-1',
  stepId: 'sign-off',
  iteration: 1,
  status: 'done',
  outcome: 'failed',
  startedAt: ENDED_AT,
  endedAt: ENDED_AT,
  override: { choice: 'reject', at: ENDED_AT },
}

const MERGED_RUN: Partial<ProcessRun> = {
  integration: { status: 'integrated', sha: SHA, at: ENDED_AT },
}
const UNCHANGED_RUN: Partial<ProcessRun> = {
  integration: { status: 'integrated', committedNothing: true, at: ENDED_AT },
}

/** The group as the system ends it: its next step over its legs' runs, finished with the end summary as its error. */
function ended(group: ProcessGroupRun, runs: Record<string, ProcessRun>): ProcessGroupRun {
  const legRuns = new Map(group.legs.map((l) => [l.id, runs[l.id]]))
  const decision = nextProcessGroupStep(group, legRuns, ENDED_AT)
  const finish = decision.actions.find((a) => a.kind === 'finish')
  if (finish?.kind !== 'finish') throw new Error(`Group ${group.id} does not end on its legs' runs`)
  return {
    ...group,
    status: finish.status,
    legs: group.legs.map((l) => ({
      ...l,
      status: decision.legStatuses[l.id],
      ...(isProcessGroupLegCommittedNothing(l, legRuns.get(l.id))
        ? { committedNothing: true as const }
        : {}),
    })),
    ...(finish.summary ? { error: finish.summary } : {}),
    endedAt: ENDED_AT,
  }
}

/** A group run in each state its count and headline read: still going, every leg done each way, a leg waiting on one that changed nothing, and groups ended with rejected, left-out and skipped legs as the system ends them. */
export const COMMITTED_NOTHING_GROUP_STATES = {
  'group-going': {
    title: 'Group still going',
    description:
      'The count says how many projects are done; the one that changed nothing counts as done. No headline yet.',
    group: groupOf('running', [
      research('integrated'),
      api('running'),
      web('blocked', ['shop-api']),
    ]),
  },
  'group-all-merged': {
    title: 'Every project merged',
    description: 'Every project merged work: "2 merged", headed "Done · every project merged".',
    group: groupOf('succeeded', [api('integrated'), web('integrated', ['shop-api'])]),
  },
  'group-all-nothing-changed': {
    title: 'Nothing changed in any project',
    description:
      'No project committed anything: "2 done · nothing changed", headed "Done — nothing changed in any project". Never merged.',
    group: groupOf('succeeded', [
      research('integrated'),
      leg({
        id: 'shop-docs',
        title: 'ABC-321 Review copy check',
        status: 'integrated',
        committedNothing: true,
      }),
    ]),
  },
  'group-mixed': {
    title: 'Some merged, one changed nothing',
    description:
      'Two projects merged work and one changed nothing: "2 merged · 1 nothing changed", headed "Every project done".',
    group: groupOf('succeeded', [
      research('integrated'),
      api('integrated'),
      web('integrated', ['shop-api']),
    ]),
  },
  'group-waits-on-nothing-changed': {
    title: 'Waits on a project that changed nothing',
    description:
      'A project at its sign-off needs one that changed nothing: it goes after that one is done, not merged.',
    group: groupOf('running', [research('integrating'), web('at-sign-off', ['shop-research'])]),
  },
  'group-rejected': {
    title: 'Ended with a rejected project',
    description:
      'Two projects merged work, one changed nothing and one was rejected: the group ends failed, "Partly done", counting "3 projects · 2 merged · 1 nothing changed · 1 rejected" and saying which project was rejected; a part that is zero is left out.',
    group: ended(
      groupOf('running', [
        research('integrated'),
        { ...api('integrated'), rebuiltAt: ENDED_AT },
        web('integrated', ['shop-api']),
        leg({ id: 'shop-docs', title: 'ABC-321 Review copy check', status: 'rejected' }),
      ]),
      {
        'shop-research': legRun('shop-research', UNCHANGED_RUN),
        'shop-api': legRun('shop-api', MERGED_RUN),
        'shop-web': legRun('shop-web', MERGED_RUN),
        'shop-docs': legRun('shop-docs', { status: 'failed', ledger: [rejectedAtSignOff] }),
      },
    ),
  },
  'group-left-out': {
    title: 'A project left out',
    description:
      'The group’s sign-off left one project out: its row reads "Left out", and it is not counted as merged or as nothing changed. "1 project · 1 merged", headed "Done · every project merged".',
    group: ended(
      {
        ...groupOf('running', [
          api('integrated'),
          leg({ ...web('integrated', ['shop-api']), leftOut: LEFT_OUT }),
        ]),
        buildMode: 'on-branch',
      },
      { 'shop-api': legRun('shop-api', MERGED_RUN) },
    ),
  },
  'group-all-skipped': {
    title: 'Every project skipped or left out',
    description:
      'Every project was skipped or left out, none rejected: the group ends failed, counting "nothing to bring in" and naming each project. Never "0 merged".',
    group: ended(
      {
        ...groupOf('running', [
          api('skipped'),
          leg({ ...web('integrated', []), leftOut: LEFT_OUT }),
        ]),
        buildMode: 'on-branch',
      },
      {},
    ),
  },
} satisfies Record<string, { title: string; description: string; group: ProcessGroupRun }>

export type CommittedNothingGroupStateId = keyof typeof COMMITTED_NOTHING_GROUP_STATES

/** The clock the group states read their time against. */
export const COMMITTED_NOTHING_GROUP_NOW = Date.parse('2026-11-19T09:30:00.000Z')

const run = {
  storyId: 'c6df09da',
  scope: { kind: 'project' as const, projectId: 'shop-web' },
  workBranch: { name: 'factory/onboarding-copy', baseRef: 'dev', baseSha: SHA },
}
const check = {
  kind: 'already-landed' as const,
  baseRef: 'dev',
  tip: SHA,
  landedBy: { commit: SHA, subject: 'Onboarding copy, merged by hand' },
}
const features = [
  { id: 'f1', title: 'Compare the three onboarding variants', status: 'reviewable', after: 'done' },
  { id: 'f2', title: 'Pick the variant to build', status: 'reviewable', after: 'done' },
]

/** The run page's offer to finish an approved run whose work needs no merge. */
export const ALREADY_MERGED_OFFER_STATES = {
  'already-merged': processAlreadyLandedOffer(run, { check, offered: true, features })!,
  'committed-nothing': processAlreadyLandedOffer(run, {
    check: { ...check, committedNothing: true },
    offered: true,
    features,
  })!,
} satisfies Record<string, ProcessAlreadyLandedOffer>

export type AlreadyMergedOfferStateId = keyof typeof ALREADY_MERGED_OFFER_STATES

/** The project the offer's commit and features belong to. */
export const ALREADY_MERGED_OFFER_PROJECT = 'shop-web'
