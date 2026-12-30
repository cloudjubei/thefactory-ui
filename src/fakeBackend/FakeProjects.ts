import type {
  ListProjectsResponse,
  UpdateProjectData,
  UpdateProjectResponse,
} from '../headless/api/generated/types.gen'
import type { FakeRouteRequest } from './fakeBackendTypes'
import { FAKE_GROUPS, FAKE_PROJECTS } from './fixtures/projects'

type FakeProject = ListProjectsResponse[number]

/**
 * The fake's projects, whose metadata a client can save: a save replaces it
 * whole, as the real backend does. One per route table, so each fake server
 * starts from the seed.
 */
export class FakeProjects {
  private _projects: FakeProject[] = FAKE_PROJECTS

  list(): FakeProject[] {
    return this._projects
  }

  update(
    id: string,
    body: UpdateProjectData['body'],
    missing: FakeRouteRequest['missing'],
  ): UpdateProjectResponse {
    const held = this._projects.find((project) => project.id === id)
    if (!held) return missing(`No fake project '${id}'.`)
    const next: FakeProject = { ...held, ...(body.metadata ? { metadata: body.metadata } : {}) }
    this._projects = this._projects.map((project) => (project.id === id ? next : project))
    return next
  }

  /** Whether the project's merged branches are deleted, its main group's answer counted; nothing for an unknown project. */
  deletesMerged(id: string): boolean | undefined {
    const project = this._projects.find((held) => held.id === id)
    if (!project) return undefined
    const own = project.metadata?.delivery as { deleteMergedBranches?: boolean } | undefined
    const group = FAKE_GROUPS.find((held) => held.id === project.mainGroupId)
    return (own?.deleteMergedBranches ?? group?.delivery?.deleteMergedBranches) === true
  }
}
