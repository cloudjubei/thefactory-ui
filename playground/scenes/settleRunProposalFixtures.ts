import { runProposalView } from '../../src/headless/utils/runProposalView'
import type { RunProposalView } from '../../src/headless/utils/runProposalViewTypes'

/** What a chat names when it proposes finishing a run whose work needs no merge. */
export const SETTLE_RUN_PROPOSAL_ARGS = { runId: 'run-settle-1' }

const features = [
  { id: 'f1', title: 'Compare the three onboarding variants', status: 'reviewable', after: 'done' },
  { id: 'f2', title: 'Pick the variant to build', status: 'reviewable', after: 'done' },
]

/** The settle card's states: work its base already holds, and a branch that committed nothing. */
export const SETTLE_RUN_PROPOSAL_STATES = {
  'already-merged': {
    runTitle: 'Onboarding copy',
    baseRef: 'dev',
    landedBy: {
      commit: '3e4fcebd2a91c0ffee000000000000000000beef',
      subject: 'Onboarding copy, merged by hand',
    },
    features,
    effect:
      'Finish “Onboarding copy” as already merged: Nothing to merge — this work was already on dev (since 3e4fceb “Onboarding copy, merged by hand”). Compare the three onboarding variants, Pick the variant to build are marked done; the work branch factory/onboarding-copy is removed and the run moves to History.',
  },
  'committed-nothing': {
    runTitle: 'Compare onboarding variants',
    baseRef: 'dev',
    committedNothing: true,
    features,
    effect:
      'Finish “Compare onboarding variants”: Done — nothing changed in the repo. Nothing is merged; Compare the three onboarding variants, Pick the variant to build are marked done; the work branch factory/compare-onboarding is removed and the run moves to History.',
  },
} as const

export type SettleRunProposalStateId = keyof typeof SETTLE_RUN_PROPOSAL_STATES

/** The card's view for a state, as the chat's approval shows it. */
export function settleRunProposalView(id: SettleRunProposalStateId): RunProposalView {
  return runProposalView('settleRunAlreadyLanded', SETTLE_RUN_PROPOSAL_ARGS, undefined, {
    ...SETTLE_RUN_PROPOSAL_STATES[id],
  })!
}
