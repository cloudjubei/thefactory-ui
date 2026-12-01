import { useCallback, useEffect, useMemo, useState } from 'react'
import type { WorkScope } from 'thefactory-tools/types'
import { workScopeKey, workScopeOfKey } from 'thefactory-tools/utils'
import { extractErrorMessage, searchFiles, searchGroupFiles } from '../api'
import { useAuth } from '../api/AuthContext'
import {
  filterSearchHits,
  groupSearchHits,
  isSearchableQuery,
  projectSearchGroups,
  projectSearchMembers,
  projectSearchRows,
  projectSearchStatus,
} from '../utils/projectSearch'
import { PROJECT_SEARCH_DEBOUNCE_MS, PROJECT_SEARCH_TEXT } from '../utils/projectSearchConstants'
import type {
  ProjectSearchGroup,
  ProjectSearchHit,
  ProjectSearchMember,
  ProjectSearchMemberRead,
  ProjectSearchRow,
  ProjectSearchStatus,
} from '../utils/projectSearchTypes'

export type UseProjectSearch = {
  /** What is typed. */
  query: string
  setQuery: (query: string) => void
  /** The query the results answer — lags `query` while a search is out. */
  searched: string
  status: ProjectSearchStatus
  /** The last results, kept while a new search is out — only the picked member's when one is. */
  groups: ProjectSearchGroup[]
  rows: ProjectSearchRow[]
  error: string | undefined
  retry: () => void
  /** A group search's members, each with its count of results or why it was not searched; none for a project. */
  members: ProjectSearchMember[]
  /** The member whose results alone are shown; undefined for all of them. */
  member: string | undefined
  setMember: (projectId: string | undefined) => void
}

type Answer = {
  scopeKey: string
  query: string
  hits: ProjectSearchHit[]
  members: ProjectSearchMemberRead[]
  error?: string
}

async function search(scope: WorkScope, query: string): Promise<Omit<Answer, 'scopeKey'>> {
  if (scope.kind === 'project') {
    const { data } = await searchFiles({
      path: { projectId: scope.projectId },
      body: { query },
      throwOnError: true,
    })
    return { query, hits: data.map((hit) => ({ projectId: scope.projectId, hit })), members: [] }
  }
  const { data } = await searchGroupFiles({
    path: { groupId: scope.groupId },
    body: { query },
    throwOnError: true,
  })
  const failed = data.members.length > 0 && data.members.every((m) => m.error !== undefined)
  return {
    query,
    hits: groupSearchHits(data.members),
    members: data.members,
    ...(failed ? { error: data.members[0]?.error ?? PROJECT_SEARCH_TEXT.failed } : {}),
  }
}

/**
 * The person's search of a project — or of a group's projects all at once — its files with the
 * lines that matched, its stories, features and notes, run once typing pauses, its results grouped
 * for the Search tab. A group search tags every result with its member and can show one member's
 * alone. `initialQuery` is searched at once, so a link (or Back) to a search shows its results.
 */
export function useProjectSearch(
  scope: WorkScope | undefined,
  initialQuery = '',
): UseProjectSearch {
  const { token } = useAuth()
  const [query, setQuery] = useState(initialQuery)
  const [settled, setSettled] = useState(initialQuery.trim())
  const [answer, setAnswer] = useState<Answer | undefined>(undefined)
  const [attempt, setAttempt] = useState(0)
  const [member, setMember] = useState<string | undefined>(undefined)
  const scopeKey = scope ? workScopeKey(scope) : undefined

  useEffect(() => {
    const timer = setTimeout(() => setSettled(query.trim()), PROJECT_SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    setMember(undefined)
  }, [scopeKey])

  useEffect(() => {
    const target = scopeKey ? workScopeOfKey(scopeKey) : undefined
    if (!token || !scopeKey || !target || !isSearchableQuery(settled)) return
    let live = true
    search(target, settled).then(
      (found) => {
        if (live) setAnswer({ scopeKey, ...found })
      },
      (err: unknown) => {
        if (live)
          setAnswer({
            scopeKey,
            query: settled,
            hits: [],
            members: [],
            error: extractErrorMessage(err, PROJECT_SEARCH_TEXT.failed),
          })
      },
    )
    return () => {
      live = false
    }
  }, [token, scopeKey, settled, attempt])

  const current = answer?.scopeKey === scopeKey ? answer : undefined
  const members = useMemo(
    () => (current ? projectSearchMembers(current.members, current.hits) : []),
    [current],
  )
  const groups = useMemo(
    () =>
      current ? projectSearchGroups(filterSearchHits(current.hits, member), current.query) : [],
    [current, member],
  )
  const rows = useMemo(() => projectSearchRows(groups), [groups])
  const retry = useCallback(() => {
    setAnswer(undefined)
    setAttempt((n) => n + 1)
  }, [])

  return {
    query,
    setQuery,
    searched: current?.query ?? '',
    status: projectSearchStatus(
      query,
      current ? { query: current.query, failed: current.error !== undefined } : undefined,
    ),
    groups,
    rows,
    error: current?.error,
    retry,
    members,
    member,
    setMember,
  }
}
