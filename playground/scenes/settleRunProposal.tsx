import { runProposalAskView } from '../../src/headless/utils/toolAskCard'
import ToolAskCard from '../../src/web/compound/chat/ToolAskCard'
import type { Scene } from '../showcase/types'
import {
  SETTLE_RUN_PROPOSAL_ARGS,
  settleRunProposalView,
  type SettleRunProposalStateId,
} from './settleRunProposalFixtures'

const noop = () => {}

function Card({ id }: { id: SettleRunProposalStateId }) {
  return (
    <div className="max-w-2xl">
      <ToolAskCard
        view={runProposalAskView(settleRunProposalView(id), SETTLE_RUN_PROPOSAL_ARGS)}
        busy={false}
        onApprove={noop}
        onDeny={noop}
        onLater={noop}
      />
    </div>
  )
}

export const SETTLE_RUN_PROPOSAL_SCENES: Scene[] = [
  {
    id: 'settle-run-proposal',
    title: 'Finish a run with nothing to merge',
    component: 'ToolAskCard (settleRunAlreadyLanded)',
    group: 'Chat',
    description:
      'A chat (or its manager) proposes finishing a run whose work needs no merge; the person approves on this card. Work its base already holds names the commit that holds it. A work branch that committed nothing reads as done with nothing changed in the repo, naming no commit. Native: ?view=settle-run-proposal&state=already-merged|committed-nothing.',
    states: [
      {
        id: 'already-merged',
        title: 'Already on its base',
        description:
          'Names the commit on the base that holds the work, and the features made done.',
        render: () => <Card id="already-merged" />,
      },
      {
        id: 'committed-nothing',
        title: 'Committed nothing',
        description:
          'Done — nothing changed in the repo: no commit named, no merge words, the features made done.',
        render: () => <Card id="committed-nothing" />,
      },
    ],
  },
]
