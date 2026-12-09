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
