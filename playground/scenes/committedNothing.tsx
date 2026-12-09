import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import AlreadyMergedOffer from '../../src/web/compound/process/AlreadyMergedOffer'
import { ProcessGroupLegCard } from '../../src/web/compound/process/ProcessGroupPipeline'
import type { Scene } from '../showcase/types'
import { OnFixtures } from './onFixtures'
import {
  ALREADY_MERGED_OFFER_PROJECT,
  ALREADY_MERGED_OFFER_STATES,
  COMMITTED_NOTHING_LEG_STATES,
  type AlreadyMergedOfferStateId,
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
    component: 'ProcessGroupLegCard',
    group: 'Process',
    description:
      'A group leg whose run committed nothing reads as done with nothing changed in the repo once approved — while it settles and after — never Merging or Merged; a leg that merged work beside it for contrast. Native: ?view=group-leg-committed-nothing&state=settling|settled.',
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
