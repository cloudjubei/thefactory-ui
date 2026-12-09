import { ScrollView, View } from 'react-native'
import { runProposalAskView } from '../../src/headless/utils/toolAskCard'
import ToolAskCard from '../../src/native/compound/chat/ToolAskCard'
import {
  SETTLE_RUN_PROPOSAL_ARGS,
  SETTLE_RUN_PROPOSAL_STATES,
  settleRunProposalView,
  type SettleRunProposalStateId,
} from '../scenes/settleRunProposalFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Card({ id }: { id: SettleRunProposalStateId }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        <ToolAskCard
          view={runProposalAskView(settleRunProposalView(id), SETTLE_RUN_PROPOSAL_ARGS)}
          busy={false}
          onApprove={noop}
          onDeny={noop}
          onLater={noop}
        />
      </View>
    </ScrollView>
  )
}

/** Finishing a run with nothing to merge on a phone, at `?view=settle-run-proposal&state=already-merged|committed-nothing`. */
export const SETTLE_RUN_PROPOSAL_VIEWS: NativeView[] = [
  {
    id: 'settle-run-proposal',
    title: 'Finish a run with nothing to merge (?state=already-merged|committed-nothing)',
    render: (address) => {
      const asked = address.get('state') ?? 'already-merged'
      const id = (
        asked in SETTLE_RUN_PROPOSAL_STATES ? asked : 'already-merged'
      ) as SettleRunProposalStateId
      return <Card key={id} id={id} />
    },
  },
]
