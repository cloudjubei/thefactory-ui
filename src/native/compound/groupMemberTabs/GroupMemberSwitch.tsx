import { ScrollView, View } from 'react-native'
import { ALL_MEMBERS, GROUP_MEMBER_TAB_TEXT, memberOptions } from '../../../headless'
import SegmentedControl from '../../primitives/SegmentedControl'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export interface GroupMemberSwitchProps {
  /** The group's members, in its order. */
  members: readonly { id: string; title: string }[]
  /** The member shown now. */
  projectId: string
  /** Opens another member's tab, or every member (`undefined`) — the tab's list. */
  onChange: (projectId: string | undefined) => void
}

/** Native peer of web's `GroupMemberSwitch`: hop to another member's same tab, or back to every member. */
export default function GroupMemberSwitch({
  members,
  projectId,
  onChange,
}: GroupMemberSwitchProps) {
  const { theme } = useNativeTheme()
  const titleOf = (id: string) => members.find((m) => m.id === id)?.title ?? id
  return (
    <View
      style={{
        paddingHorizontal: nativeSpace[3],
        paddingVertical: nativeSpace[2],
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
      }}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <SegmentedControl
          size="sm"
          ariaLabel={GROUP_MEMBER_TAB_TEXT.switchLabel}
          value={projectId}
          onChange={(value) => onChange(value === ALL_MEMBERS ? undefined : value)}
          options={memberOptions(
            members.map((m) => ({ projectId: m.id })),
            titleOf,
          ).map((o) => ({ value: o.value, label: o.label }))}
        />
      </ScrollView>
    </View>
  )
}
