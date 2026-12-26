import { useCallback, useState } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'
import { processIntegrationMovedOffered } from 'thefactory-tools/utils'

import { extractErrorMessage, useApi } from '../api'
import { bringInProcessRunPushed } from '../api/processRunBringInPushedApi'
import { PROCESS_INTEGRATION_BRING_IN_FAILED } from '../utils/processIntegrationConstants'

export type UseProcessRunBringInPushed = {
  /** Its push was refused because someone else pushed to its published branch. */
  offered: boolean
  actionError: string | null
  busy: boolean
  bringIn: () => Promise<ProcessRun | undefined>
}

/**
 * "Bring their commits in" for a run whose push was refused because someone
 * else pushed to its published branch: their commits merged into the work,
 * then the work brought in on top of them.
 */
export function useProcessRunBringInPushed(
  run: ProcessRun | undefined,
): UseProcessRunBringInPushed {
  const { client } = useApi()
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const runId = run?.id
  const parkedAt = run?.park?.parkedAt

  const bringIn = useCallback(async () => {
    if (!runId) return undefined
    setActionError(null)
    setBusy(true)
    try {
      return await bringInProcessRunPushed(runId, client, parkedAt)
    } catch (err) {
      setActionError(extractErrorMessage(err, PROCESS_INTEGRATION_BRING_IN_FAILED))
      return undefined
    } finally {
      setBusy(false)
    }
  }, [runId, client, parkedAt])

  return {
    offered: run ? processIntegrationMovedOffered(run) : false,
    actionError,
    busy,
    bringIn,
  }
}
