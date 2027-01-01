import { GROUP_REFERENCE_ONLY_COPY, type GroupReferenceOnlyRow } from 'thefactory-ui/headless'
import { FAKE_GROUP_ID, FAKE_GROUPS, MEMBERS } from '../../src/fakeBackend/fixtures/projects'
import type { FixtureRoutes } from './onFixtures'

/** Whether a switch's save goes through or fails, as the board's Saving choice says. */
export type ReferenceOnlySaving = 'works' | 'fails'

export const REFERENCE_ONLY_SAVINGS: readonly ReferenceOnlySaving[] = ['works', 'fails']

export const REFERENCE_ONLY_SAVING_LABELS: Record<ReferenceOnlySaving, string> = {
  works: 'Works',
  fails: 'Fails',
}

/** How long a failing save takes before it is refused, so the switch is seen to move first. */
const FAIL_AFTER_MS = 700

const SEEDED = FAKE_GROUPS.find((group) => group.id === FAKE_GROUP_ID)?.referenceOnlyProjects ?? []

/**
 * The fake group's reads and its PATCH for one board: a save that works keeps
 * the list the switches send, so the group read after it holds it; a save that
 * fails is refused after a moment and the group keeps what it had.
 */
export function referenceOnlyRoutes(saving: ReferenceOnlySaving): FixtureRoutes {
  let listed: readonly string[] = SEEDED
  const groups = () =>
    FAKE_GROUPS.map((group) =>
      group.id === FAKE_GROUP_ID ? { ...group, referenceOnlyProjects: [...listed] } : group,
    )
  return {
    '/api/v1/projects-groups': groups,
    'PATCH /api/v1/projects-groups/{id}': (_params, _query, body) => {
      if (saving === 'fails') {
        return new Promise((_resolve, reject) =>
          setTimeout(() => reject(new Error('Not saved.')), FAIL_AFTER_MS),
        )
      }
      const asked = (body as { referenceOnlyProjects?: string[] | null }).referenceOnlyProjects
      listed = asked ?? []
      return groups().find((group) => group.id === FAKE_GROUP_ID)
    },
  }
}

/** The group's rows as the switches show them: the seeded member reference only. */
export const REFERENCE_ONLY_ROWS: GroupReferenceOnlyRow[] = MEMBERS.map(({ id, title }) => ({
  projectId: id,
  title,
  referenceOnly: SEEDED.includes(id),
}))

/** A save that failed: the switch is back as it was, and the line names the project. */
export const REFERENCE_ONLY_NOT_SAVED = GROUP_REFERENCE_ONLY_COPY.notSaved('TheFactory UI')
