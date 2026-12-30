import type {
  BranchCleanUp,
  BranchCleanUpInput,
  BranchCleanUpResult,
} from '../headless/api/generated/types.gen'
import type { FakeRouteRequest } from './fakeBackendTypes'
import type { FakeProjects } from './FakeProjects'
import {
  FAKE_CLEAN_UP_BASE,
  FAKE_CLEAN_UP_KEEP,
  FAKE_CLEAN_UP_REMOVE,
  FAKE_CLEAN_UP_TEXT,
} from './fixtures/branchCleanUp'

/**
 * Each project's branch clean-up: the same made-up branches for every project
 * whose setting is on, deleted once confirmed. Switching the setting off
 * clears the confirmation, not the deletions.
 */
export class FakeBranchCleanUps {
  private readonly _projects: FakeProjects
  private readonly _confirmed = new Set<string>()
  private readonly _deleted = new Map<string, Set<string>>()

  constructor(projects: FakeProjects) {
    this._projects = projects
  }

  read(projectId: string, missing: FakeRouteRequest['missing']): BranchCleanUp {
    const enabled = this._projects.deletesMerged(projectId)
    if (enabled === undefined) return missing(`Project ${projectId} not checked out`)
    if (!enabled) return { enabled, confirmed: false, remove: [], keep: [] }
    return {
      enabled,
      confirmed: this._confirmed.has(projectId),
      baseBranch: FAKE_CLEAN_UP_BASE,
      remove: this.left(projectId),
      keep: FAKE_CLEAN_UP_KEEP,
    }
  }

  confirm(
    projectId: string,
    { branches }: BranchCleanUpInput,
    { missing, refuse }: Pick<FakeRouteRequest, 'missing' | 'refuse'>,
  ): BranchCleanUpResult {
    if (!this.read(projectId, missing).enabled) return refuse(409, FAKE_CLEAN_UP_TEXT.off)
    const left = this.left(projectId)
    const removed: string[] = []
    const kept: BranchCleanUpResult['kept'] = []
    for (const { branch, tip } of branches) {
      const held = left.find((removal) => removal.branch === branch)
      if (held?.tip === tip) removed.push(branch)
      else {
        const stays = FAKE_CLEAN_UP_KEEP.find((keep) => keep.branch === branch)
        const why = held ? FAKE_CLEAN_UP_TEXT.moved : FAKE_CLEAN_UP_TEXT.notPushed
        kept.push({ branch, reason: stays?.reason ?? why })
      }
    }
    this._confirmed.add(projectId)
    this._deleted.set(projectId, new Set([...(this._deleted.get(projectId) ?? []), ...removed]))
    return { removed, kept }
  }

  /** Forget a project's confirmation once its setting is off. */
  settingSaved(projectId: string): void {
    if (!this._projects.deletesMerged(projectId)) this._confirmed.delete(projectId)
  }

  private left(projectId: string): BranchCleanUp['remove'] {
    const deleted = this._deleted.get(projectId)
    return FAKE_CLEAN_UP_REMOVE.filter(({ branch }) => !deleted?.has(branch))
  }
}
