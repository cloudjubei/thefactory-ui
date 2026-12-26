import { ScrollView, Text, View } from 'react-native'
import { processGroupBadge } from 'thefactory-ui/headless'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import ToneBadge from '../../src/native/compound/chips/ToneBadge'
import ProcessGroupParkReview from '../../src/native/compound/process/ProcessGroupParkReview'
import { GROUP_STOP_HELD_STATES, type GroupStopHeldStateId } from '../scenes/groupStopHeldFixtures'
import { OfflineApp } from './offlineApp'
import type { NativeView } from './views'

function Stop({ id }: { id: GroupStopHeldStateId }) {
  const { theme } = useNativeTheme()
  const group = GROUP_STOP_HELD_STATES[id]
  const badge = processGroupBadge(group)
  return (
    <OfflineApp>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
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
    </OfflineApp>
  )
}

/** A held group stop on a phone, at `?view=group-stop-held&state=` held or gave-up. */
export const GROUP_STOP_HELD_VIEWS: NativeView[] = [
  {
    id: 'group-stop-held',
    title: 'A group stop the manager holds',
    render: (address) => {
      const asked = address.get('state')
      const id: GroupStopHeldStateId = asked === 'gave-up' ? 'gave-up' : 'held'
      return <Stop key={id} id={id} />
    },
  },
]
