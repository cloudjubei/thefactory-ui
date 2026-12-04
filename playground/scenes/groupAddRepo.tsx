import { runProposalAskView } from '../../src/headless/utils/toolAskCard'
import ToolAskCard from '../../src/web/compound/chat/ToolAskCard'
import type { Scene } from '../showcase/types'
import {
  GROUP_ADD_REPO_ARGS,
  groupAddRepoView,
  type GroupAddRepoStateId,
} from './groupAddRepoFixtures'

const noop = () => {}

function Card({ id }: { id: GroupAddRepoStateId }) {
  return (
    <div className="max-w-2xl">
      <ToolAskCard
        view={runProposalAskView(groupAddRepoView(id), GROUP_ADD_REPO_ARGS)}
        busy={false}
        onApprove={noop}
        onDeny={noop}
        onLater={noop}
      />
    </div>
  )
}

export const GROUP_ADD_REPO_SCENES: Scene[] = [
  {
    id: 'group-add-repo',
    title: 'Group run — add a repo',
    component: 'ToolAskCard (addGroupRunLeg)',
    group: 'Chat',
    description:
      'A group run still going turns out to need a repo it has no leg for. The chat (or its manager) proposes adding it on the story written there; the person approves on this card. A repo outside the group joins the group only through this approval, and a run waiting at its sign-off waits for the new repo too. Native: ?view=group-add-repo&state=member|joining.',
    states: [
      {
        id: 'member',
        title: 'A repo of the group',
        description: 'Starts straight away; nothing else changes.',
        render: () => <Card id="member" />,
      },
      {
        id: 'joining',
        title: 'Joins the group, at sign-off',
        description:
          'The repo joins the group, its story becomes a part of the group story, it waits for the leg it needs, and the sign-off waits for it.',
        render: () => <Card id="joining" />,
      },
    ],
  },
]
