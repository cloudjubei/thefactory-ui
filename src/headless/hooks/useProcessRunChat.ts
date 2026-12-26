import { useCallback, useEffect, useMemo, useState } from 'react'
import { processRunChatContext, workScopeKey, workScopeOfKey } from 'thefactory-tools/utils'
import type { ProcessRun } from 'thefactory-tools/types'

import { extractErrorMessage, getProcessRun, openProcessRunChat } from '../api'
import type { ChatContext } from '../api'
import { resolveProcessRunChatRoot } from '../utils/processRunChatRoot'
import type { ProcessRunTreeLink } from '../utils/processRunChatRootTypes'
import { cachedProcessRun } from './processViewCache'
import type { ProcessRunChatOpened } from './useProcessRun'

export type UseProcessRunChat = {
  /**
   * The top run of the tree `run` is in — whose chat every level of the tree
   * opens. `undefined` while a nested run's tree is climbed, or when it cannot be.
   */
  root: ProcessRunTreeLink | undefined
  /** The root's chat, as the chats list keys it. */
  context: ChatContext | undefined
  /** Open the root's chat, creating it the first time. */
  open: () => Promise<ProcessRunChatOpened | undefined>
  /** Why the last open was refused — cleared by the next one. */
  error: string | null
}

/** A run as a link of its tree: the one known already, else read. */
export async function readProcessRunTreeLink(
  runId: string,
): Promise<ProcessRunTreeLink | undefined> {
  const cached = cachedProcessRun(runId)
  if (cached) return cached
  const { data } = await getProcessRun({ path: { runId }, throwOnError: true })
  return data as ProcessRun
}

/**
 * The chat a process run's page discusses: one chat for the whole run tree,
 * the top run's — so a nested run or a step at any depth opens the same chat
 * as the run it belongs to.
 */
export function useProcessRunChat(run: ProcessRunTreeLink | undefined): UseProcessRunChat {
  const runId = run?.id
  const scope = run?.scope
  const scopeKey = scope ? workScopeKey(scope) : undefined
  const parentRunId = run?.parentRunId ?? undefined
  const [climbed, setClimbed] = useState<{ runId: string; root: ProcessRunTreeLink | undefined }>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const asked = scopeKey ? workScopeOfKey(scopeKey) : undefined
    if (!runId || !asked || !parentRunId) return
    let live = true
    void resolveProcessRunChatRoot(
      { id: runId, scope: asked, parentRunId },
      readProcessRunTreeLink,
    ).then((root) => {
      if (live) setClimbed({ runId, root })
    })
    return () => {
      live = false
    }
  }, [runId, scopeKey, parentRunId])

  const climbedRoot = climbed?.runId === runId ? climbed?.root : undefined
  const rootId = !runId || !scope ? undefined : parentRunId ? climbedRoot?.id : runId
  const rootScope = parentRunId ? climbedRoot?.scope : scope
  const rootScopeKey = rootScope ? workScopeKey(rootScope) : undefined
  const root = useMemo(() => {
    const ownScope = rootScopeKey ? workScopeOfKey(rootScopeKey) : undefined
    return rootId && ownScope ? { id: rootId, scope: ownScope } : undefined
  }, [rootId, rootScopeKey])
  const context = useMemo(() => (root ? processRunChatContext(root) : undefined), [root])

  const open = useCallback(async (): Promise<ProcessRunChatOpened | undefined> => {
    if (!rootId) return undefined
    setError(null)
    try {
      const { data } = await openProcessRunChat({ path: { runId: rootId }, throwOnError: true })
      return data as ProcessRunChatOpened
    } catch (err) {
      setError(extractErrorMessage(err, 'The run’s chat could not be opened.'))
      return undefined
    }
  }, [rootId])

  return { root, context, open, error }
}
