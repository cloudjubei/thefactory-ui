import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { useAuth } from '../api/AuthContext'
import { useProjects } from '../contexts/ProjectsContext'
import { signOffOutputChips } from '../utils/groupSignOff'
import type {
  SignOffOutputActions,
  SignOffOutputChipView,
  SignOffOutputsLeaveOut,
} from '../utils/groupSignOffTypes'
import { RunSignOffOutputsStore } from './runSignOffOutputsStore'

export type UseRunSignOffOutputs = {
  /** Each output's chip, with what opens behind it; none until read. */
  outputs: SignOffOutputChipView[]
  outputActions: SignOffOutputActions
  /** Take a file left out of the sign-off out of the open edits at once; what it gives back undoes it. */
  leaveOutFile: SignOffOutputsLeaveOut
}

const NO_OUTPUTS: SignOffOutputChipView[] = []

/**
 * A single run's outputs at its own sign-off — read, edited and rewritten as a
 * group run's are — read again whenever `revision` moves on. Pass no id to read
 * nothing: a run a group sign-off covers shows the group's.
 */
export function useRunSignOffOutputs(
  runId: string | undefined,
  revision?: string | number,
): UseRunSignOffOutputs {
  const { token } = useAuth()
  const { allProjects: projects } = useProjects()
  const store = useMemo(() => new RunSignOffOutputsStore(runId ?? ''), [runId])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)

  useEffect(() => {
    if (token && runId) void store.refresh()
  }, [token, runId, store, revision])

  const nameOf = useCallback(
    (id: string) => projects.find((p) => p.id === id)?.title ?? id,
    [projects],
  )

  return useMemo(
    () => ({
      outputs: runId && state.data ? signOffOutputChips(state.data, state, nameOf) : NO_OUTPUTS,
      outputActions: {
        startEdit: store.startEdit,
        changeDraft: store.changeDraft,
        cancelEdit: store.cancelEdit,
        saveDraft: store.saveDraft,
        keepEdit: store.keepEdit,
        rewrite: store.rewrite,
      },
      leaveOutFile: store.leaveOutFile,
    }),
    [runId, state, store, nameOf],
  )
}
