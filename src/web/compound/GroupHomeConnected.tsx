import {
  GROUP_CONSTELLATION_COPY,
  isReferenceOnly,
  useProjectsGroupConstellation,
  useProjectsGroups,
  type GroupConstellationLayout,
} from '../../headless'
import GroupConstellation from './groupHome/GroupConstellation'
import GroupHome, { type GroupHomeProps } from './GroupHome'

export type GroupHomeConnectedProps = Omit<GroupHomeProps, 'footer'> & {
  groupId: string
  /** How the dependencies are drawn. */
  constellationLayout?: GroupConstellationLayout
}

/**
 * The group's home with its dependency map, read on a visit and again when the
 * group's membership changes. The host wires what opening a project does.
 */
export default function GroupHomeConnected({
  groupId,
  constellationLayout,
  ...home
}: GroupHomeConnectedProps) {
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
          <section aria-label={GROUP_CONSTELLATION_COPY.title} className="mt-8">
            <h2 className="mb-2 text-xs font-semibold text-(--text-secondary)">
              {GROUP_CONSTELLATION_COPY.title}
            </h2>
            {constellation ? (
              <GroupConstellation
                constellation={constellation}
                {...(constellationLayout ? { layout: constellationLayout } : {})}
                nameOf={titleOf}
                onSelectProject={selectProject}
              />
            ) : (
              <p className="text-sm text-(--text-muted)">
                {loadError ? GROUP_CONSTELLATION_COPY.unread : GROUP_CONSTELLATION_COPY.reading}
              </p>
            )}
          </section>
        ) : null
      }
    />
  )
}
