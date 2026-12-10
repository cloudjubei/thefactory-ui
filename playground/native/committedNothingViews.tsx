import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { processGroupLegRows } from 'thefactory-ui/headless'
import AlreadyMergedOffer from '../../src/native/compound/process/AlreadyMergedOffer'
import {
  ProcessGroupLegCard,
  ProcessGroupRunHeader,
} from '../../src/native/compound/process/ProcessGroupPipeline'
import ProcessGroupRunChip from '../../src/native/compound/process/ProcessGroupRunChip'
import {
  ALREADY_MERGED_OFFER_PROJECT,
  ALREADY_MERGED_OFFER_STATES,
  COMMITTED_NOTHING_GROUP_NOW,
  COMMITTED_NOTHING_GROUP_STATES,
  COMMITTED_NOTHING_LEG_STATES,
  type AlreadyMergedOfferStateId,
  type CommittedNothingGroupStateId,
  type CommittedNothingLegStateId,
} from '../scenes/committedNothingFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => undefined

function Legs({ id }: { id: CommittedNothingLegStateId }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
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
      </View>
    </ScrollView>
  )
}

function GroupTotals({ id }: { id: CommittedNothingGroupStateId }) {
  const { group } = COMMITTED_NOTHING_GROUP_STATES[id]
  return (
    <OnFixtures routes={{ '/api/v1/process-group-runs/{groupRunId}': () => group }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ width: 390, maxWidth: '100%', gap: 12 }}>
          <ProcessGroupRunHeader group={group} now={COMMITTED_NOTHING_GROUP_NOW} />
          <View style={{ paddingHorizontal: 12, gap: 12 }}>
            <ProcessGroupRunChip groupRunId={group.id} onOpen={noop} />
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
          </View>
        </View>
      </ScrollView>
    </OnFixtures>
  )
}

function Offer({ id }: { id: AlreadyMergedOfferStateId }) {
  const [busy, setBusy] = useState(false)
  return (
    <OnFixtures>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
          <AlreadyMergedOffer
            projectId={ALREADY_MERGED_OFFER_PROJECT}
            offer={ALREADY_MERGED_OFFER_STATES[id]}
            busy={busy}
            error={null}
            onSettle={() => setBusy(true)}
          />
        </View>
      </ScrollView>
    </OnFixtures>
  )
}

/**
 * A group leg that committed nothing at `?view=group-leg-committed-nothing&state=settling|settled`,
 * its group's count, headline and wait line at `&state=group-going|group-all-merged|group-all-nothing-changed|group-mixed|group-waits-on-nothing-changed|group-rejected|group-left-out|group-all-skipped`,
 * and the run page's offer to finish a run with nothing to merge at
 * `?view=already-merged-offer&state=already-merged|committed-nothing`, on a phone.
 */
export const COMMITTED_NOTHING_VIEWS: NativeView[] = [
  {
    id: 'group-leg-committed-nothing',
    title:
      'Group leg that committed nothing (?state=settling|settled|group-going|group-all-merged|group-all-nothing-changed|group-mixed|group-waits-on-nothing-changed|group-rejected|group-left-out|group-all-skipped)',
    render: (address) => {
      const asked = address.get('state') ?? 'settled'
      if (asked in COMMITTED_NOTHING_GROUP_STATES) {
        const id = asked as CommittedNothingGroupStateId
        return <GroupTotals key={id} id={id} />
      }
      const id = (
        asked in COMMITTED_NOTHING_LEG_STATES ? asked : 'settled'
      ) as CommittedNothingLegStateId
      return <Legs key={id} id={id} />
    },
  },
  {
    id: 'already-merged-offer',
    title:
      'Finish a run with nothing to merge, on its page (?state=already-merged|committed-nothing)',
    render: (address) => {
      const asked = address.get('state') ?? 'committed-nothing'
      const id = (
        asked in ALREADY_MERGED_OFFER_STATES ? asked : 'committed-nothing'
      ) as AlreadyMergedOfferStateId
      return <Offer key={id} id={id} />
    },
  },
]
