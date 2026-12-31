import { useCallback, useEffect, useRef, useState } from 'react'
import { updateProject } from '../api'
import { extractErrorMessage } from '../api/errorMessage'
import { useProjects } from '../contexts/ProjectsContext'
import { projectIsTemplate } from '../utils/projectView'
import { PROJECT_VIEW_COPY } from '../utils/projectViewConstants'
import type { ProjectViewFlags } from '../utils/projectViewTypes'

export type UseProjectTemplateSetting = {
  /** The project's metadata as edited; `undefined` for a project that is no template. */
  metadata: Record<string, unknown> | undefined
  /** Why the last change was not kept. */
  error: string | undefined
  /** Keeps the edited metadata; shown at once, and taken back if it is refused. */
  change: (metadata: Record<string, unknown>) => void
}

/** The template choices of a project on its Settings page, kept as they are made, one save after another. */
export function useProjectTemplateSetting(projectId: string): UseProjectTemplateSetting {
  const { projects, refresh } = useProjects()
  const saved = projects.find((p) => p.id === projectId)?.metadata as
    | Record<string, unknown>
    | undefined
  const [edited, setEdited] = useState<Record<string, unknown>>()
  const [error, setError] = useState<string>()
  const latest = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    latest.current += 1
    setEdited(undefined)
    setError(undefined)
  }, [projectId])

  const change = useCallback(
    (metadata: Record<string, unknown>) => {
      const mine = ++latest.current
      setEdited(metadata)
      setError(undefined)
      queue.current = queue.current.then(async () => {
        if (latest.current !== mine) return
        try {
          await updateProject({ path: { id: projectId }, body: { metadata }, throwOnError: true })
          await refresh()
        } catch (err) {
          if (latest.current === mine) {
            setError(extractErrorMessage(err, PROJECT_VIEW_COPY.saveFailed))
          }
        }
        if (latest.current === mine) setEdited(undefined)
      })
    },
    [projectId, refresh],
  )

  const metadata = edited ?? saved
  return {
    metadata: projectIsTemplate(saved as ProjectViewFlags) ? metadata : undefined,
    error,
    change,
  }
}
