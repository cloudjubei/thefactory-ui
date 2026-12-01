import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  extractErrorMessage,
  getGroupGitStatus,
  getGroupKnowledgeOverview,
  listGroupFiles,
} from '../api'
import { useAuth } from '../api/AuthContext'
import { useProjectsOptional } from '../contexts/ProjectsContext'
import { groupFilesRows, groupGitRows, groupKnowledgeRows } from '../utils/groupMemberTabs'
import {
  GROUP_MEMBER_TAB_LINGER_MS,
  GROUP_MEMBER_TAB_TEXT,
} from '../utils/groupMemberTabsConstants'
import type {
  GroupFilesRead,
  GroupGitRead,
  GroupKnowledgeRead,
  GroupMemberTabRow,
} from '../utils/groupMemberTabsTypes'
import { LiveResourceStore } from '../utils/liveResourceStore'
import type { MemberTabKey } from '../utils/memberTabTypes'

type Reads =
  | { tab: 'files'; members: GroupFilesRead[] }
  | { tab: 'git'; members: GroupGitRead[] }
  | {
      tab: 'knowledge'
      members: GroupKnowledgeRead[]
    }

const KEY_SEPARATOR = '\n'

async function readMembers(key: string): Promise<Reads> {
  const [tab, groupId = ''] = key.split(KEY_SEPARATOR)
  const path = { groupId }
  if (tab === 'files') {
    const { data } = await listGroupFiles({ path, throwOnError: true })
    return { tab, members: data.members }
  }
  if (tab === 'git') {
    const { data } = await getGroupGitStatus({ path, throwOnError: true })
    return { tab, members: data.members }
  }
  const { data } = await getGroupKnowledgeOverview({ path, throwOnError: true })
  return { tab: 'knowledge', members: data.members }
}

const lastRead = new Map<string, Reads>()

const store = new LiveResourceStore<Reads>({
  load: readMembers,
  lingerMs: GROUP_MEMBER_TAB_LINGER_MS,
  recall: (key) => lastRead.get(key),
  remember: (key, reads) => lastRead.set(key, reads),
})

export type UseGroupMemberTab = {
  /** Each member as the tab lists it, in the group's order. */
  rows: GroupMemberTabRow[]
  /** True once the first read answered, whether or not it worked. */
  loaded: boolean
  error: string | undefined
  /** Read the members again — on opening the tab, or when the app comes back into view. */
  refresh: () => Promise<void>
}

/**
 * A group's Files, Git or Knowledge tab: every member read at once, each listed with one line about
 * it in that tab. Read every time the tab opens and again on `refresh`; what an earlier visit read
 * is shown meanwhile. Pass `groupId === undefined` to idle.
 */
export function useGroupMemberTab(
  groupId: string | undefined,
  tab: MemberTabKey,
): UseGroupMemberTab {
  const { token } = useAuth()
  const projects = useProjectsOptional()?.projects
  const key = groupId ? `${tab}${KEY_SEPARATOR}${groupId}` : ''

  useEffect(() => {
    if (!token || !key) return
    return store.retain(key)
  }, [key, token])

  const snapshot = useSyncExternalStore(
    useCallback((listener: () => void) => store.listen(key, listener), [key]),
    () => store.snapshot(key),
    () => store.snapshot(key),
  )
  const refresh = useCallback(() => (key ? store.refresh(key) : Promise.resolve()), [key])

  const rows = useMemo(() => {
    const titleOf = (projectId: string) =>
      projects?.find((p) => p.id === projectId)?.title ?? projectId
    const reads = snapshot.data
    if (!reads) return []
    if (reads.tab === 'files') return groupFilesRows(reads.members, titleOf)
    if (reads.tab === 'git') return groupGitRows(reads.members, titleOf)
    return groupKnowledgeRows(reads.members, titleOf)
  }, [snapshot.data, projects])

  return {
    rows,
    loaded: snapshot.settled,
    error: snapshot.error
      ? extractErrorMessage(snapshot.error, GROUP_MEMBER_TAB_TEXT.failed)
      : undefined,
    refresh,
  }
}
