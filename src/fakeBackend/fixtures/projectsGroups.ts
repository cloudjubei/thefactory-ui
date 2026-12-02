import type { GetProjectsGroupConstellationResponse } from '../../headless/api/generated/types.gen'
import { FAKE_GROUP_ID, MEMBERS } from './projects'

type Dependency = GetProjectsGroupConstellationResponse['dependencies'][number]

const SYSTEM_LEVEL = { level: 4, name: 'System', items: [] }

const edge = (
  sourceProjectId: string,
  targetProjectId: string,
  mechanism: string,
  importCount?: number,
): Dependency => ({
  sourceProjectId,
  targetProjectId,
  mechanism,
  ...(importCount !== undefined ? { importCount } : {}),
})

/** The group's dependency map: three layers, a dev-only edge, no checkout, no map yet. */
export const FAKE_GROUP_CONSTELLATION: GetProjectsGroupConstellationResponse = {
  groupId: FAKE_GROUP_ID,
  title: 'Overseer',
  projects: MEMBERS.map(({ id }) => ({
    projectId: id,
    projectRoot: id === 'overseer-local' ? '' : `/fake/projects/${id}`,
    systemLevel:
      id === 'overseer-local' || id === 'thefactory-overseer-mobile' ? null : SYSTEM_LEVEL,
  })),
  dependencies: [
    edge('thefactory-backend', 'thefactory-tools', 'file:'),
    edge('thefactory-ui', 'thefactory-tools', 'import', 412),
    edge('thefactory-ui', 'thefactory-backend', 'devDependency'),
    edge('thefactory-overseer-web', 'thefactory-ui', 'import', 96),
    edge('overseer-local', 'thefactory-ui', 'dependency'),
    edge('thefactory-overseer-mobile', 'thefactory-ui', 'file:'),
  ],
}
