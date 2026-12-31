import { Text, View } from 'react-native'

import {
  PROJECT_VIEW_COPY,
  projectViewChoice,
  useProjects,
  useProjectViews,
  type ProjectViewFlags,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Switch } from '../../primitives/Switch'

export type ProjectFullViewSettingPanelProps = {
  full: boolean
  onChange: (full: boolean) => void
}

export function ProjectFullViewSettingPanel({ full, onChange }: ProjectFullViewSettingPanelProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[6] }}>
      <View style={{ flex: 1, gap: nativeSpace[2] }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
          {PROJECT_VIEW_COPY.fullView}
        </Text>
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>
          {PROJECT_VIEW_COPY.fullViewHint}
        </Text>
      </View>
      <Switch
        checked={full}
        onCheckedChange={onChange}
        accessibilityLabel={PROJECT_VIEW_COPY.fullView}
        testID="project-full-view"
      />
    </View>
  )
}

export type ProjectFullViewSettingProps = { projectId: string }

/** Native peer of the web `ProjectFullViewSetting`. */
export default function ProjectFullViewSetting({ projectId }: ProjectFullViewSettingProps) {
  const { projects } = useProjects()
  const { viewOf, setView } = useProjectViews()
  const project = projects.find((p) => p.id === projectId)
  if (projectViewChoice(project?.metadata as ProjectViewFlags) !== 'setting') return null
  return (
    <ProjectFullViewSettingPanel
      full={viewOf(project) === 'dev'}
      onChange={(full) => setView(projectId, full ? 'dev' : 'template')}
    />
  )
}
