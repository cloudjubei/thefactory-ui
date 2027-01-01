import { useCallback, useRef, useState } from 'react'

import { useProjects } from '../contexts/ProjectsContext'
import { useProjectsGroups } from '../contexts/ProjectsGroupsContext'
import { groupReferenceOnlyRows, withReferenceOnly } from '../utils/groupReferenceOnly'
import { GROUP_REFERENCE_ONLY_COPY } from '../utils/groupReferenceOnlyConstants'
import type {
  GroupReferenceOnlyChange,
  GroupReferenceOnlyRow,
} from '../utils/groupReferenceOnlyTypes'

export type UseGroupReferenceOnly = {
  /** The group's projects, each with its Reference only switch. */
  rows: GroupReferenceOnlyRow[]
  /** Which switch was not saved; null when none failed. */
  error: string | null
  toggle: (projectId: string, referenceOnly: boolean) => void
  /** Flip the switch whose save failed again. */
  retry: () => void
}

/**
 * Read and switch which of a group's projects are reference only. A switch
 * changes at once and saves the group's whole list with every switch still
 * saving; a failed save puts it back and names the project.
 */
export function useGroupReferenceOnly(groupId: string): UseGroupReferenceOnly {
  const { groups, updateGroup } = useProjectsGroups()
  const { projects } = useProjects()
  const group = groups.find((one) => one.id === groupId)
  const [flipped, setFlipped] = useState<Record<string, boolean>>({})
  const flippedRef = useRef(flipped)
  const latestRef = useRef<Record<string, number>>({})
  const countRef = useRef(0)
  const [error, setError] = useState<string | null>(null)
  const [failed, setFailed] = useState<GroupReferenceOnlyChange | null>(null)

  const setFlips = useCallback((next: Record<string, boolean>) => {
    flippedRef.current = next
    setFlipped(next)
  }, [])

  const rows = groupReferenceOnlyRows(group, projects, flipped)

  const toggle = useCallback(
    (projectId: string, referenceOnly: boolean) => {
      if (!group) return
      const title = rows.find((row) => row.projectId === projectId)?.title ?? projectId
      countRef.current += 1
      const mine = countRef.current
      latestRef.current = { ...latestRef.current, [projectId]: mine }
      const flips = { ...flippedRef.current, [projectId]: referenceOnly }
      setFlips(flips)
      setError(null)
      setFailed(null)
      const next = Object.entries(flips).reduce<string[]>(
        (list, [id, on]) => withReferenceOnly(list, id, on),
        [...(group.referenceOnlyProjects ?? [])],
      )
      const settle = () => {
        if (latestRef.current[projectId] !== mine) return false
        const { [projectId]: _settled, ...rest } = flippedRef.current
        setFlips(rest)
        return true
      }
      updateGroup(group.id, { referenceOnlyProjects: next }).then(
        () => {
          settle()
        },
        () => {
          if (!settle()) return
          setError(GROUP_REFERENCE_ONLY_COPY.notSaved(title))
          setFailed({ projectId, referenceOnly })
        },
      )
    },
    [group, rows, setFlips, updateGroup],
  )

  const retry = useCallback(() => {
    if (failed) toggle(failed.projectId, failed.referenceOnly)
  }, [failed, toggle])

  return { rows, error, toggle, retry }
}
