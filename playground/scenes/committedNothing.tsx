import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { processGroupLegRows } from 'thefactory-ui/headless'
import AlreadyMergedOffer from '../../src/web/compound/process/AlreadyMergedOffer'
import {
  ProcessGroupLegCard,
  ProcessGroupRunHeader,
} from '../../src/web/compound/process/ProcessGroupPipeline'
import ProcessGroupRunChip from '../../src/web/compound/process/ProcessGroupRunChip'
import type { Scene, SceneState } from '../showcase/types'
import { OnFixtures } from './onFixtures'
import {
  ALREADY_MERGED_OFFER_PROJECT,
  ALREADY_MERGED_OFFER_STATES,
  COMMITTED_NOTHING_GROUP_NOW,
  COMMITTED_NOTHING_GROUP_STATES,
  COMMITTED_NOTHING_LEG_STATES,
  type AlreadyMergedOfferStateId,
  type CommittedNothingGroupStateId,
  type CommittedNothingLegStateId,
} from './committedNothingFixtures'

const noop = () => undefined

function Legs({ id, width = 720 }: { id: CommittedNothingLegStateId; width?: number }) {
  return (
    <div className="grid gap-2 p-4 sm:grid-cols-2" style={{ maxWidth: width }}>
      {COMMITTED_NOTHING_LEG_STATES[id].map((row) => (
        <ProcessGroupLegCard
          key={row.leg.id}
          row={row}
          delivery={undefined}
          now={0}
          onOpen={noop}
          onMarkLanded={noop}
        />
      ))}
    </div>
  )
}

/** A group run's header, its chat card and its legs in one state: the count, the headline and the wait line. */
function GroupTotals({ id }: { id: CommittedNothingGroupStateId }) {
  const { group } = COMMITTED_NOTHING_GROUP_STATES[id]
  return (
    <OnFixtures routes={{ '/api/v1/process-group-runs/{groupRunId}': () => group }}>
      <div className="flex max-w-[720px] flex-col gap-3 p-4">
        <div className="overflow-hidden rounded-lg border border-(--border-subtle)">
          <ProcessGroupRunHeader group={group} now={COMMITTED_NOTHING_GROUP_NOW} menu={[]} />
        </div>
        <div className="max-w-sm">
          <ProcessGroupRunChip groupRunId={group.id} onOpen={noop} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {processGroupLegRows(group)
            .flat()
            .map((row) => (
              <ProcessGroupLegCard
                key={row.leg.id}
                row={row}
                delivery={undefined}
                now={COMMITTED_NOTHING_GROUP_NOW}
                onOpen={noop}
                onMarkLanded={noop}
              />
            ))}
        </div>
      </div>
    </OnFixtures>
  )
}

const groupStates: SceneState[] = (
  Object.keys(COMMITTED_NOTHING_GROUP_STATES) as CommittedNothingGroupStateId[]
).map((id) => ({
  id,
  title: COMMITTED_NOTHING_GROUP_STATES[id].title,
  description: COMMITTED_NOTHING_GROUP_STATES[id].description,
  render: () => <GroupTotals id={id} />,
}))

/** The offer in one state; pressing it shows it going at once. */
function Offer({ id }: { id: AlreadyMergedOfferStateId }) {
  const [busy, setBusy] = useState(false)
  return (
    <OnFixtures>
      <MemoryRouter>
        <div className="max-w-2xl p-4">
          <AlreadyMergedOffer
            projectId={ALREADY_MERGED_OFFER_PROJECT}
            offer={ALREADY_MERGED_OFFER_STATES[id]}
            busy={busy}
            error={null}
            onSettle={() => setBusy(true)}
          />
        </div>
      </MemoryRouter>
    </OnFixtures>
  )
}

export const COMMITTED_NOTHING_SCENES: Scene[] = [
  {
    id: 'group-leg-committed-nothing',
    title: 'Group leg that committed nothing',
    component: 'ProcessGroupLegCard · ProcessGroupRunHeader · ProcessGroupRunChip',
    group: 'Process',
    description:
      'A group leg whose run committed nothing reads as done with nothing changed in the repo once approved — while it settles and after — never Merging or Merged; a leg that merged work beside it for contrast. Its group counts it as done: "N of M done" while legs go, then "merged", "done · nothing changed" or both, with the headline to match; a leg needing it goes after it is done. A group with a rejected, skipped or left-out leg ends failed: "Partly done" once some project is done, its count naming the rejected ones and its end summary naming each leg; with every leg skipped or left out it reads "nothing to bring in". A left-out leg reads "Left out", never merged. Native: ?view=group-leg-committed-nothing&state=settling|settled|group-going|group-all-merged|group-all-nothing-changed|group-mixed|group-waits-on-nothing-changed|group-rejected|group-left-out|group-all-skipped.',
    states: [
      {
        id: 'settling',
        title: 'Settling',
        description:
          'Approved and settling: already done with nothing changed, the other leg Merging.',
        render: () => <Legs id="settling" />,
      },
      {
        id: 'settled',
        title: 'Settled',
        description: 'Done with nothing changed, the other leg Merged.',
        render: () => <Legs id="settled" />,
      },
      {
        id: 'settled-phone',
        title: 'Settled, on a phone',
        description: 'The small-screen width: the mobile app’s native page follows this.',
        render: () => <Legs id="settled" width={390} />,
      },
      ...groupStates,
    ],
  },
  {
    id: 'already-merged-offer',
    title: 'Finish a run with nothing to merge, on its page',
    component: 'AlreadyMergedOffer',
    group: 'Process',
    description:
      'An approved run whose work needs no merge offers finishing it on its page. Work its base already holds names the commit that holds it; a work branch that committed nothing reads as done with nothing changed in the repo, names no commit and finishes as done. Native: ?view=already-merged-offer&state=already-merged|committed-nothing.',
    states: [
      {
        id: 'already-merged',
        title: 'Already on its base',
        description:
          'Names the commit on the base that holds the work, and the features made done.',
        render: () => <Offer id="already-merged" />,
      },
      {
        id: 'committed-nothing',
        title: 'Committed nothing',
        description:
          'Done — nothing changed in the repo: no commit named, Finish as done, the features made done.',
        render: () => <Offer id="committed-nothing" />,
      },
    ],
  },
]
