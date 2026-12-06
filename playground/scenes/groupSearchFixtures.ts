import { fakeGroupSearch } from '../../src/fakeBackend/fixtures/groupMemberReads'
import type { FixtureRoutes } from './onFixtures'

/** The group search the fake backend answers, for a scene on the real search hook. */
export const GROUP_SEARCH_ROUTES: FixtureRoutes = {
  'POST /api/v1/groups/{groupId}/files/search': ({ groupId }, _, body) =>
    fakeGroupSearch(groupId ?? '', String((body as { query?: unknown })?.query ?? '')),
}
