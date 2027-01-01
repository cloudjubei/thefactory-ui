import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { groupSignOffScreen, type GroupSignOffDecision } from 'thefactory-ui/headless'
import { GroupSignOff } from 'thefactory-ui/web'
import {
  DEPLOY_OUTPUT_ACTIONS,
  DEPLOY_RECIPE_LABELS,
  DEPLOY_RECIPES,
  afterApproval,
  beforeApproval,
  deployBoardState,
  deployNameOf,
  type DeployProgress,
  type DeployRecipes,
} from './groupSignOffDeployFixtures'
import type { Scene } from '../showcase/types'

const noop = () => {}
const refused = async () => false

function Board({
  recipes,
  approved,
  progress,
}: {
  recipes: DeployRecipes
  approved?: Pick<GroupSignOffDecision, 'deployLegIds'>
  progress?: DeployProgress
}) {
  const [decided, setDecided] = useState(approved)
  const view = decided ? afterApproval(recipes, decided, progress) : beforeApproval(recipes)
  return (
    <MemoryRouter>
      <div className="w-[1020px] max-w-full p-4">
        <GroupSignOff
          screen={groupSignOffScreen(view, deployBoardState(), deployNameOf)}
          outputs={[]}
          outputActions={DEPLOY_OUTPUT_ACTIONS}
          onDecide={async (decision) => {
            if (decision.choice !== 'approve') return false
            setDecided({
              ...(decision.deployLegIds ? { deployLegIds: decision.deployLegIds } : {}),
            })
            return true
          }}
          onRetry={refused}
          onOpenRun={noop}
          onOpenDeployments={noop}
          renderEvidence={() => null}
        />
      </div>
    </MemoryRouter>
  )
}

const BOTH = { deployLegIds: ['acme-be', 'acme-ios'] }

export const GROUP_SIGN_OFF_DEPLOY_SCENES: Scene[] = [
  {
    id: 'group-sign-off-deploy',
    title: 'Deploy the latest build from the sign-off',
    component: 'GroupSignOff',
    group: 'Process',
    wide: true,
    description:
      'A tick by Approve on the group sign-off deploys the latest build of each repo with a saved deployment once its work merged, naming the repos and their branch. It is not shown when no repo has a recipe. Ticked, Approve says it then deploys; after approval the started deployment shows under the pull requests, with Open Deployments. Press Approve to see what follows.',
    states: [
      {
        id: 'before',
        title: 'Before approval',
        description:
          'The tick is off. Tick it: the repos and their branch show, and Approve says it then deploys.',
        render: () => <Board recipes="two" />,
      },
      {
        id: 'after',
        title: 'After approval, deploying',
        description:
          'Approved with the tick on: under the pull requests, each repo says Deploying, with Open Deployments.',
        render: () => <Board recipes="two" approved={BOTH} />,
      },
      {
        id: 'after-waiting',
        title: 'After approval, waiting for the merge',
        description: 'Approved, the work not merged yet: each repo says Once merged.',
        render: () => <Board recipes="two" approved={BOTH} progress="waiting" />,
      },
      {
        id: 'after-deployed',
        title: 'After approval, deployed',
        description: 'Both deploys ended well: each repo says Deployed.',
        render: () => <Board recipes="two" approved={BOTH} progress="deployed" />,
      },
      {
        id: 'after-failed',
        title: 'After approval, failed',
        description: 'Both deploys failed: each repo says Failed, with the reason under it.',
        render: () => <Board recipes="two" approved={BOTH} progress="failed" />,
      },
      {
        id: 'after-mixed',
        title: 'After approval, one deployed and one failed',
        description:
          'Each repo stands on its own: Backend says Deployed, iOS says Failed with its reason. The section follows each deploy as it goes, read again when Deployments says it changed.',
        render: () => <Board recipes="two" approved={BOTH} progress="mixed" />,
      },
      {
        id: 'after-unticked',
        title: 'After approval, no deploy asked',
        description: 'Approved with the tick off: the pull requests alone.',
        render: () => <Board recipes="two" approved={{}} />,
      },
      {
        id: 'no-recipe',
        title: 'No repo has a recipe',
        description: 'No tick is shown, and Approve says what it always does.',
        render: () => <Board recipes="none" />,
      },
    ],
    controls: [
      {
        id: 'recipes',
        label: 'Recipes',
        kind: 'choice',
        options: DEPLOY_RECIPES.map((id) => ({ id, label: DEPLOY_RECIPE_LABELS[id] })),
        default: 'two',
      },
    ],
    play: (values) => {
      const recipes = (values.recipes ?? 'two') as DeployRecipes
      return <Board key={recipes} recipes={recipes} />
    },
  },
]
