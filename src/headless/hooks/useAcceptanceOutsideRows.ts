import { useMemo } from 'react'
import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

import { useProjectsOptional } from '../contexts/ProjectsContext'
import { acceptanceOutsideRows } from '../utils/acceptanceOutsideView'
import type { AcceptanceOutsideRow } from '../utils/acceptanceOutsideViewTypes'

/** A feature's acceptance points other projects own as warning rows, each owner named by its project's title when known. */
export function useAcceptanceOutsideRows(
  lines: readonly AcceptanceOutsideLine[] | undefined,
): AcceptanceOutsideRow[] {
  const projects = useProjectsOptional()?.allProjects
  return useMemo(
    () => acceptanceOutsideRows(lines, (id) => projects?.find((p) => p.id === id)?.title),
    [lines, projects],
  )
}
