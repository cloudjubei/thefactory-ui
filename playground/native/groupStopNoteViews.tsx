import { ScrollView, Text, View } from 'react-native'
import { FilesProvider, processGroupBadge } from 'thefactory-ui/headless'

import ToneBadge from '../../src/native/compound/chips/ToneBadge'
import ProcessGroupParkReview from '../../src/native/compound/process/ProcessGroupParkReview'
import ProcessGroupPipeline from '../../src/native/compound/process/ProcessGroupPipeline'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { GROUP_STOP_NOTE_STATES, type GroupStopNoteState } from '../scenes/groupStopNoteFixtures'
import { Acted, OnFixtures } from '../scenes/onFixtures'
import { groupPipelineRoutes } from '../testing/groupPipelineFixtures'
import { OfflineApp } from './offlineApp'
import type { NativeView } from './views'

const noop = () => {}

function Page({ group, steps = [], answeredAt }: GroupStopNoteState) {
  const { theme } = useNativeTheme()
  return (
    <OnFixtures routes={groupPipelineRoutes(group, noop, answeredAt)}>
      <FilesProvider>
        <Acted steps={steps}>
          <View
            style={{
              width: 390,
              maxWidth: '100%',
              height: 780,
              backgroundColor: theme.surface.base,
            }}
          >
            <ProcessGroupPipeline groupRunId={group.id} onOpenLegRun={noop} />
          </View>
        </Acted>
      </FilesProvider>
    </OnFixtures>
  )
}

function Stop({ group, steps = [] }: GroupStopNoteState) {
  const { theme } = useNativeTheme()
  const badge = processGroupBadge(group)
  return (
    <OfflineApp>
      <Acted steps={steps}>
        <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
          <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
                {group.title}
              </Text>
              <ToneBadge tone={badge.tone} label={badge.label} />
            </View>
            <ProcessGroupParkReview group={group} onResume={async () => true} />
          </View>
        </ScrollView>
      </Acted>
    </OfflineApp>
  )
}

/** A group stop's answers and their notes on a phone, at `?view=group-stop-note&state=` one of the scene's. */
export const GROUP_STOP_NOTE_VIEWS: NativeView[] = [
  {
    id: 'group-stop-note',
    title: `A note beside each answer to a group stop (?state=${GROUP_STOP_NOTE_STATES.map((s) => s.id).join('|')})`,
    render: (address) => {
      const state =
        GROUP_STOP_NOTE_STATES.find((one) => one.id === address.get('state')) ??
        GROUP_STOP_NOTE_STATES[0]!
      return state.answeredAt ? (
        <Page key={state.id} {...state} />
      ) : (
        <Stop key={state.id} {...state} />
      )
    },
  },
]
