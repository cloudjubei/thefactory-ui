import type { SearchGroupFilesResponse, SearchHit } from '../../headless/api/generated/types.gen'
import { FAKE_GROUPS } from './projects'

/** The member with no checkout on this machine — the group search says so for it. */
const FAKE_AWAY_MEMBER = 'thefactory-overseer-mobile'

type MemberRead<T> = { projectId: string; result?: T; error?: string }

/** Every member of the group read with `read`, the away member saying it has no checkout; `undefined` for a group the fixtures do not hold. */
function readMembers<T>(
  groupId: string,
  read: (projectId: string) => T,
): { members: MemberRead<T>[] } | undefined {
  const members = FAKE_GROUPS.find((g) => g.id === groupId)?.projects
  if (!members) return undefined
  return {
    members: members.map((projectId) =>
      projectId === FAKE_AWAY_MEMBER
        ? { projectId, error: `Project ${projectId} has no checkout here.` }
        : { projectId, result: read(projectId) },
    ),
  }
}

const SEARCHABLE: Record<string, SearchHit[]> = {
  'thefactory-tools': [
    {
      path: 'src/projectsgroups/projectsGroupsTypes.ts',
      snippet: { line: 225, text: 'export type WorkScope = WorkScopeProject | WorkScopeGroup' },
    },
  ],
  'thefactory-backend': [
    {
      path: 'src/routes/groupMemberReads.ts',
      snippet: {
        line: 37,
        text: 'export async function groupMemberReadsRoutes(fastify: FastifyInstance) {',
      },
    },
    { path: 'src/utils/groupChat.ts', startLine: 12, endLine: 20 },
  ],
  'thefactory-ui': [
    {
      path: 'src/headless/utils/shellNav.ts',
      snippet: { line: 143, text: 'export const GROUP_TAB_DEFS: readonly GroupTabDef[] = [' },
    },
  ],
}

/** Each member's hits whose path or text holds a word of the query. */
export function fakeGroupSearch(
  groupId: string,
  query: string,
): SearchGroupFilesResponse | undefined {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (hit: SearchHit) => {
    const text = 'path' in hit ? `${hit.path} ${hit.snippet?.text ?? ''}` : (hit.text ?? '')
    return words.some((w) => text.toLowerCase().includes(w))
  }
  return readMembers(groupId, (projectId) => (SEARCHABLE[projectId] ?? []).filter(matches))
}
