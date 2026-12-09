import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'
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

/** A group run in each state its count and headline read: still going, every leg done each way, and a leg waiting on one that changed nothing. */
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
} satisfies Record<string, { title: string; description: string; group: ProcessGroupRun }>

export type CommittedNothingGroupStateId = keyof typeof COMMITTED_NOTHING_GROUP_STATES

/** The clock the group states read their time against. */
export const COMMITTED_NOTHING_GROUP_NOW = Date.parse('2026-11-19T09:30:00.000Z')

const SHA = '3e4fcebd2a91c0ffee000000000000000000beef'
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
