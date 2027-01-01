import type {
  ListProjectsGroupsResponse,
  UpdateProjectsGroupData,
  UpdateProjectsGroupResponse,
} from '../headless/api/generated/types.gen'
import type { FakeRouteRequest } from './fakeBackendTypes'
import { FAKE_GROUP_REFUSED } from './fakeProjectsGroupsConstants'
import { FAKE_GROUPS } from './fixtures/projects'

type FakeGroup = ListProjectsGroupsResponse[number]

/**
 * The fake's groups, whose reference-only projects a client can switch: a
 * patch sets the whole list, each project once, and refuses one the group
 * does not have, as the real backend does. One per route table.
 */
export class FakeProjectsGroups {
  private _groups: FakeGroup[] = FAKE_GROUPS

  list(): FakeGroup[] {
    return this._groups
  }

  update(
    id: string,
    body: UpdateProjectsGroupData['body'],
    missing: FakeRouteRequest['missing'],
    refuse: FakeRouteRequest['refuse'],
  ): UpdateProjectsGroupResponse {
    const held = this._groups.find((group) => group.id === id)
    if (!held) return missing(`No fake group '${id}'.`)
    if (!('referenceOnlyProjects' in body)) return held
    const asked = Array.isArray(body.referenceOnlyProjects) ? body.referenceOnlyProjects : []
    const strangers = [...new Set(asked.filter((projectId) => !held.projects.includes(projectId)))]
    if (strangers.length > 0)
      return refuse(400, FAKE_GROUP_REFUSED.referenceOnlyNotMembers(strangers))
    const { referenceOnlyProjects: _was, ...rest } = held
    const next: FakeGroup =
      asked.length > 0 ? { ...rest, referenceOnlyProjects: [...new Set(asked)] } : rest
    this._groups = this._groups.map((group) => (group.id === id ? next : group))
    return next
  }
}
