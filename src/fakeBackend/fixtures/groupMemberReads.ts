import type {
  GetGroupGitStatusResponse,
  GetGroupKnowledgeOverviewResponse,
  ListGroupFilesResponse,
  SearchGroupFilesResponse,
  SearchHit,
} from '../../headless/api/generated/types.gen'
import { codeOnlyOverview } from './knowledge'
import { FAKE_GROUPS } from './projects'

const OK = { ok: true as const, result: { code: 0, stdout: '', stderr: '' } }

/** The member with no checkout on this machine — every group read says so for it. */
export const FAKE_AWAY_MEMBER = 'thefactory-overseer-mobile'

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

const TOP_ENTRIES: Record<string, string[]> = {
  'thefactory-tools': ['src', 'scripts', 'docs', 'package.json', 'tsconfig.json', 'README.md'],
  'thefactory-backend': ['src', 'swagger', 'package.json'],
  'thefactory-ui': ['src', 'playground', 'scripts', 'package.json', 'tsup.config.ts'],
  'thefactory-overseer-web': [],
}

/** Each member's top entries. */
export function fakeGroupFiles(groupId: string): ListGroupFilesResponse | undefined {
  return readMembers(groupId, (projectId) => TOP_ENTRIES[projectId] ?? ['src', 'package.json'])
}

const GIT: Record<string, NonNullable<GetGroupGitStatusResponse['members'][number]['result']>> = {
  'thefactory-tools': {
    ...OK,
    branch: 'feature/group-tabs',
    status: { staged: ['src/index.ts'], unstaged: ['src/utils.ts'], untracked: ['src/new.ts'] },
  },
  'thefactory-backend': {
    ...OK,
    branch: 'dev',
    status: { staged: [], unstaged: [], untracked: [] },
  },
  'thefactory-ui': {
    ...OK,
    branch: 'main',
    status: {
      staged: [],
      unstaged: ['src/index.ts'],
      untracked: [],
      merging: { source: 'dev', message: "Merge branch 'dev'", conflictedFiles: ['src/index.ts'] },
    },
  },
}

/** Each member's branch and changes: one with changes, one clean, one mid-merge. */
export function fakeGroupGitStatus(groupId: string): GetGroupGitStatusResponse | undefined {
  return readMembers(
    groupId,
    (projectId) =>
      GIT[projectId] ?? {
        ...OK,
        branch: 'main',
        status: { staged: [], unstaged: [], untracked: [] },
      },
  )
}

/** Each member's overview: the tools carry one, the rest none yet. */
export function fakeGroupKnowledge(groupId: string): GetGroupKnowledgeOverviewResponse | undefined {
  return readMembers(groupId, (projectId) =>
    projectId === 'thefactory-tools'
      ? { overview: codeOnlyOverview(), hasCheckout: true }
      : { hasCheckout: true },
  )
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
