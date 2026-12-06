import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { ProcessNeedsYouResolution, ReachabilityQuestion } from 'thefactory-tools/types'
import { processNeedsYouItemId, reachabilityNeedsYouText } from 'thefactory-tools/utils'
import {
  NEEDS_YOU_OFFERS_COPY,
  runNeedsYouView,
  type RunNeedsYouActions,
  type RunNeedsYouItem,
} from 'thefactory-ui/headless'
// Not on the package's public surface: the showcase renders the library from source.
import NeedsYouCards from '../../src/web/compound/process/signoff/NeedsYouCards'
import type { SceneState } from '../showcase/types'
import { Click } from './clickOnce'
import { OnFixtures } from './onFixtures'

const RUN_ID = 'de8dcffe'
const noop = () => {}

const PLACEMENT: ReachabilityQuestion = {
  piece: {
    kind: 'route',
    name: 'getProcessRunPlan',
    path: 'src/routes/processes.ts',
    routePath: '/process-runs/:runId/plan',
  },
  question: 'Where should a person see a run’s plan?',
  offers: [
    {
      label: 'Run header',
      feature: {
        title: 'Plan chip in the run header',
        description: 'A “Plan” chip beside the run’s status opens its plan, step by step.',
        acceptance: 'Opening a run shows the Plan chip; clicking it lists the plan’s steps.',
      },
    },
    {
      label: 'Run details',
      feature: {
        title: 'Plan line in “More about this run”',
        description: 'A folded “Plan” line under “More about this run” shows the plan when opened.',
        acceptance: 'Opening the Plan line lists the plan’s steps.',
      },
    },
    {
      label: 'Run chat',
      feature: {
        title: 'Plan in the run chat’s context',
        description: 'The run chat offers the plan as context to attach.',
        acceptance: 'The run chat’s context menu lists the plan.',
      },
    },
  ],
}

const PLACEMENT_TEXT = reachabilityNeedsYouText(PLACEMENT)
const PLACEMENT_ID = processNeedsYouItemId(PLACEMENT_TEXT)
const OTHER_TEXT =
  'Constellation tests cover systemLevel null. A persisted L4 node is not in the suite.'
const NEEDS_YOU = [PLACEMENT_TEXT, OTHER_TEXT]

const ITEMS: RunNeedsYouItem[] = [
  { id: PLACEMENT_ID, text: PLACEMENT_TEXT, offers: PLACEMENT.offers },
  { id: processNeedsYouItemId(OTHER_TEXT), text: OTHER_TEXT },
]

const ROUTES = { '/api/v1/process-runs/{runId}/needs-you': () => ({ items: ITEMS }) }

const CHOSEN: Record<string, ProcessNeedsYouResolution> = {
  [PLACEMENT_ID]: {
    itemId: PLACEMENT_ID,
    text: PLACEMENT_TEXT,
    kind: 'changed',
    change: {
      kind: 'feature-added',
      featureId: 'f-plan-chip',
      title: 'Plan chip in the run header',
    },
    decidedBy: 'person',
    at: 1_765_000_000_000,
  },
}

const REFUSED = 'The run has ended, so nothing can be added to it.'

function Placements({
  onChoose,
  resolutions,
  click,
}: {
  onChoose: (itemId: string, offer: number) => Promise<string | undefined>
  resolutions?: Record<string, ProcessNeedsYouResolution>
  click?: string
}): ReactNode {
  const actions: RunNeedsYouActions = {
    resolutions,
    projectId: 'thefactory-ui',
    onDiscuss: noop,
    onResolve: noop,
    onTriage: noop,
    offers: { runId: RUN_ID, onChoose },
  }
  return (
    <OnFixtures routes={ROUTES}>
      <MemoryRouter>
        <div className="flex max-w-[860px] flex-col px-3 pt-3 pb-4">
          <Click label={click}>
            <NeedsYouCards
              view={runNeedsYouView(NEEDS_YOU, resolutions, actions.projectId)}
              actions={actions}
            />
          </Click>
        </div>
      </MemoryRouter>
    </OnFixtures>
  )
}

const neverAnswered = () => new Promise<string | undefined>(() => {})

/** The "Needs you" states of an item asking where a new piece goes. */
export const RUN_NEEDS_YOU_PLACEMENT_STATES: SceneState[] = [
  {
    id: 'placement-open',
    title: 'Where a new piece goes',
    description:
      'Nothing reaches the new route yet. Its card lays the placements out like the manager’s answers: the recommended one in front, with the feature choosing it adds, and the others one click away under “Or:”. Discuss and ✓ stay as they are; the other item has no placements and shows as before.',
    render: () => <Placements onChoose={neverAnswered} />,
  },
  {
    id: 'placement-choosing',
    title: 'Placement chosen, being added',
    description:
      '“Add it” clicked: the card settles at once, saying the feature is being added, while the host adds it.',
    render: () => <Placements onChoose={neverAnswered} click={NEEDS_YOU_OFFERS_COPY.choose} />,
  },
  {
    id: 'placement-chosen',
    title: 'Placement chosen',
    description:
      'The feature is on the story and waits on the run; the card says which, and sign-off waits for it.',
    render: () => <Placements onChoose={neverAnswered} resolutions={CHOSEN} />,
  },
  {
    id: 'placement-failed',
    title: 'Placement refused',
    description: 'The host refused the choice: the card is open again, with why.',
    render: () => (
      <Placements onChoose={async () => REFUSED} click={NEEDS_YOU_OFFERS_COPY.choose} />
    ),
  },
]
