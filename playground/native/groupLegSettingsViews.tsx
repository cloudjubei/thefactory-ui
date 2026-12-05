import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import type { ProcessGroupLeg } from 'thefactory-tools/types'
import { FilesProvider, processGroupLegRows, processGroupWithLegBase } from 'thefactory-ui/headless'
import { ProcessGroupLegCard } from '../../src/native/compound/process/ProcessGroupPipeline'
import ProcessGroupLegSettingsDialog from '../../src/native/compound/process/ProcessGroupLegSettingsDialog'
import ProcessGroupParkReview from '../../src/native/compound/process/ProcessGroupParkReview'
import { LEG_SETTINGS_STATES, type LegSettingsStateId } from '../scenes/groupLegSettingsFixtures'
import type { NativeView } from './views'

const noop = () => undefined

const OPEN: Record<string, { id: LegSettingsStateId; open?: string }> = {
  'failed-to-start': { id: 'failed-to-start' },
  'settings-open': { id: 'failed-to-start', open: 'shop-admin' },
  'stack-options': { id: 'waiting-to-start', open: 'shop-api-2' },
  park: { id: 'park' },
  'fell-back': { id: 'fell-back' },
}

function Legs({ id, open }: { id: LegSettingsStateId; open?: string }) {
  const [group, setGroup] = useState(LEG_SETTINGS_STATES[id])
  const [settingsLeg, setSettingsLeg] = useState<ProcessGroupLeg | undefined>(
    open ? group.legs.find((l) => l.id === open) : undefined,
  )
  return (
    <FilesProvider>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
          {group.park ? (
            <ProcessGroupParkReview
              group={group}
              onResume={async () => true}
              onLegSettings={setSettingsLeg}
            />
          ) : null}
          {processGroupLegRows(group)
            .flat()
            .map((row) => (
              <ProcessGroupLegCard
                key={row.leg.id}
                row={row}
                delivery={undefined}
                now={0}
                onOpen={noop}
                onMarkLanded={noop}
                onSettings={setSettingsLeg}
              />
            ))}
        </View>
        {settingsLeg ? (
          <ProcessGroupLegSettingsDialog
            group={group}
            leg={settingsLeg}
            setLegBase={async (legId, change) => {
              setGroup((g) => processGroupWithLegBase(g, legId, change))
              return true
            }}
            onClose={() => setSettingsLeg(undefined)}
          />
        ) : null}
      </ScrollView>
    </FilesProvider>
  )
}

/**
 * Leg settings on a phone, at `?view=group-leg-settings&state=` one of the web
 * scene's: failed-to-start, settings-open, stack-options, park or fell-back.
 */
export const GROUP_LEG_SETTINGS_VIEWS: NativeView[] = [
  {
    id: 'group-leg-settings',
    title: 'Leg settings: where a leg starts',
    render: (address) => {
      const asked = address.get('state') ?? 'failed-to-start'
      const state = OPEN[asked] ?? OPEN['failed-to-start']!
      return <Legs key={asked} id={state.id} {...(state.open ? { open: state.open } : {})} />
    },
  },
]
