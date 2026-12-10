import { ScrollView, View } from 'react-native'
import type { ProcessRun } from 'thefactory-tools/types'
import { processGroupLegRows } from 'thefactory-ui/headless'
import {
  LegWaitingOnYou,
  ProcessGroupLegCard,
} from '../../src/native/compound/process/ProcessGroupPipeline'
import {
  LEG_JUST_PARKED_RUNS,
  LEG_WAITING_GROUP,
  LEG_WAITING_NOW,
  LEG_WAITING_RUNS,
} from '../scenes/legWaitingOnYouFixtures'
import type { NativeView } from './views'

const noop = () => undefined

function Legs({ runs }: { runs: Record<string, Pick<ProcessRun, 'status' | 'park'>> }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 8 }}>
        {processGroupLegRows(LEG_WAITING_GROUP)
          .flat()
          .map((row) => (
            <ProcessGroupLegCard
              key={row.leg.id}
              row={row}
              delivery={undefined}
              now={LEG_WAITING_NOW}
              onOpen={noop}
              onMarkLanded={noop}
              waitingOnYou={
                <LegWaitingOnYou
                  leg={row.leg}
                  run={row.leg.runId ? runs[row.leg.runId] : undefined}
                  now={LEG_WAITING_NOW}
                  tone={row.tone}
                />
              }
            />
          ))}
      </View>
    </ScrollView>
  )
}

/** A parked leg's wait on mobile, at `?view=group-leg-waiting-on-you&state=long-parked|just-parked`. */
export const LEG_WAITING_ON_YOU_VIEWS: readonly NativeView[] = [
  {
    id: 'group-leg-waiting-on-you',
    title: 'A parked leg says how long it has waited',
    render: (address) => (
      <Legs
        runs={address.get('state') === 'just-parked' ? LEG_JUST_PARKED_RUNS : LEG_WAITING_RUNS}
      />
    ),
  },
]
