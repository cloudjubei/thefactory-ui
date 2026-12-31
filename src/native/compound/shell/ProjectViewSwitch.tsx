import { Text, View } from 'react-native'

import { PROJECT_VIEW_COPY, PROJECT_VIEW_OPTIONS, type ProjectView } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import SegmentedControl from '../../primitives/SegmentedControl'

export type ProjectViewSwitchProps = {
  view: ProjectView
  onChange: (view: ProjectView) => void
}

/** Native peer of the web `ProjectViewSwitch`, for the very top of the drawer. */
export default function ProjectViewSwitch({ view, onChange }: ProjectViewSwitchProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <SegmentedControl
        stretch
        ariaLabel={PROJECT_VIEW_COPY.switchLabel}
        testID="nav-project-view"
        value={view}
        onChange={(next) => onChange(next as ProjectView)}
        options={PROJECT_VIEW_OPTIONS.map(({ value, label }) => ({ value, label }))}
      />
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>
        {PROJECT_VIEW_COPY.hint[view]}
      </Text>
    </View>
  )
}
