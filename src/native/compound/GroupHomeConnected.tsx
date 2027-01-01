import { Text, View } from 'react-native'
import {
  GROUP_CONSTELLATION_COPY,
  isReferenceOnly,
  useProjectsGroupConstellation,
  useProjectsGroups,
  type GroupConstellationLayout,
} from '../../headless'
import { nativeSpace } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import GroupConstellation from './groupHome/GroupConstellation'
import GroupHome, { type GroupHomeProps } from './GroupHome'

export type GroupHomeConnectedProps = Omit<GroupHomeProps, 'footer'> & {
  groupId: string
  /** How the dependencies are drawn. */
  constellationLayout?: GroupConstellationLayout
}

/**
 * The group's home with its dependency map. Native peer of web's
 * `GroupHomeConnected`: the host pushes its own screen for a project.
 */
export default function GroupHomeConnected({
  groupId,
  constellationLayout,
  ...home
}: GroupHomeConnectedProps) {
  const { theme } = useNativeTheme()
  const { onSelectProject } = home
  const { constellation, loadError } = useProjectsGroupConstellation(groupId)
  const group = useProjectsGroups().getGroupById(groupId)
  const projects = home.projects.map((project) =>
    isReferenceOnly(group, project.id) ? { ...project, referenceOnly: true } : project,
  )

  const titleOf = (projectId: string) =>
    projects.find((project) => project.id === projectId)?.title ?? projectId
  const selectProject = (projectId: string) =>
    onSelectProject(
      projects.find((project) => project.id === projectId) ?? { id: projectId, title: projectId },
    )

  return (
    <GroupHome
      {...home}
      projects={projects}
      footer={
        projects.length > 0 ? (
          <View style={{ gap: nativeSpace[2] }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
              {GROUP_CONSTELLATION_COPY.title}
            </Text>
            {constellation ? (
              <GroupConstellation
                constellation={constellation}
                {...(constellationLayout ? { layout: constellationLayout } : {})}
                nameOf={titleOf}
                onSelectProject={selectProject}
              />
            ) : (
              <Text style={{ fontSize: 13, color: theme.text.muted }}>
                {loadError ? GROUP_CONSTELLATION_COPY.unread : GROUP_CONSTELLATION_COPY.reading}
              </Text>
            )}
          </View>
        ) : null
      }
    />
  )
}
