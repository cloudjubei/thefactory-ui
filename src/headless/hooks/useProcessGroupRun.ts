import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  ProcessGroupLegBaseChange,
  ProcessGroupLegLandingCheck,
  ProcessGroupLegLandingClaim,
  ProcessGroupRebuildPlan,
  ProcessGroupResumeInput,
  ProcessGroupRun,
} from 'thefactory-tools/types'
import {
  cancelProcessGroupRun,
  checkProcessGroupLegLanding,
  deleteProcessGroupRun,
  extractErrorMessage,
  getProcessGroupRun,
  listProcessGroupRunBranches,
  markProcessGroupLegLanded,
  planProcessGroupLegRebuild,
  reopenProcessGroupRun,
  resumeProcessGroupRun,
  reviveProcessGroupRun,
  setProcessGroupLegBase,
  setProcessGroupRunSupervisor,
  useApi,
  useAuth,
} from '../api'
import { GROUP_SIGN_OFF_TEXT } from '../utils/groupSignOffConstants'
import { processGroupWithLegBase } from '../utils/processGroupLegSettings'
import { processGroupCanRevive, processGroupRevivedShown } from '../utils/processGroupView'
import { PROCESS_GROUP_LEG_SETTINGS_COPY } from '../utils/processGroupLegSettingsConstants'
import { withRunSupervisor } from '../utils/runSupervisor'
import { RUN_SUPERVISOR_COPY } from '../utils/runSupervisorConstants'
import type { DeleteProcessRunResult, ProcessRunBranch } from './useProcessRun'

/** A `process:group-run-update` event as it arrives on the socket. */
export type ProcessGroupRunUpdate = {
  groupRunId?: string
  groupId?: string
  run?: ProcessGroupRun
  /** Set when the group run was deleted. */
  deleted?: boolean
}

export type UseProcessGroupRun = {
  isLoaded: boolean
  loadError: Error | null
  /** Why the last answer or stop was refused — shown on the run, cleared by the next one. */
  actionError: string | null
  group: ProcessGroupRun | undefined
  /** Set once the group run was deleted while open. */
  deleted: boolean
  refresh: () => Promise<void>
  /** Answer the group run's park — its sign-off, an early merge, a leg that stopped. */
  resume: (input: ProcessGroupResumeInput) => Promise<boolean>
  cancel: () => Promise<void>
  /** Whether a leg's work is on its base branch outside its run — nothing recorded. */
  checkLanding: (
    legId: string,
    claim: ProcessGroupLegLandingClaim,
  ) => Promise<ProcessGroupLegLandingCheck | undefined>
  /** Record a leg's work as landed outside its run, once the server's check proves it. */
  markLanded: (legId: string, claim: ProcessGroupLegLandingClaim) => Promise<boolean>
  /** How a merged leg would be rebuilt before the legs that need it start, and why — read now, nothing done. */
  planRebuild: (legId: string) => Promise<ProcessGroupRebuildPlan | undefined>
  /** Change where a leg that is not running starts — shown at once, put back if refused. */
  setLegBase: (legId: string, change: ProcessGroupLegBaseChange) => Promise<boolean>
  /** Switch the supervisor on or off for the group run and its legs' runs — shown at once, put back if refused. */
  setSupervisor: (enabled: boolean) => Promise<boolean>
  /** Resume an ended group run whose skipped legs can now start. */
  reopen: () => Promise<boolean>
  /** Take a cancelled group run back up — shown going again at once, put back with why if refused. */
  revive: () => Promise<boolean>
  /** The review branches every leg's runs own — for the delete confirm's list. */
  listBranches: () => Promise<ProcessRunBranch[]>
  /** Delete an ended group run and everything its legs own. */
  deleteGroupRun: (opts?: {
    deleteBranches?: boolean
  }) => Promise<DeleteProcessRunResult | undefined>
}

/**
 * One group run, kept live. The server pushes the whole record — with its legs'
 * summed totals — on every write of the group run and of any of its legs' runs.
 */
export function useProcessGroupRun(groupRunId: string | undefined): UseProcessGroupRun {
  const { token } = useAuth()
  const { ws, client } = useApi()
  const [group, setGroup] = useState<ProcessGroupRun | undefined>(undefined)
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [deleted, setDeleted] = useState(false)
  const reviving = useRef(false)

  useEffect(() => {
    setActionError(null)
    setDeleted(false)
  }, [groupRunId])

  const refresh = useCallback(async () => {
    if (!groupRunId) {
      setGroup(undefined)
      setIsLoaded(true)
      return
    }
    try {
      const { data } = await getProcessGroupRun({ path: { groupRunId }, throwOnError: true })
      setGroup(data as ProcessGroupRun)
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setIsLoaded(true)
    }
  }, [groupRunId])

  useEffect(() => {
    if (!token) return
    void refresh()
  }, [token, refresh])

  useEffect(() => {
    if (!groupRunId) return
    const offUpdate = ws.on('process:group-run-update', (data: unknown) => {
      const update = data as ProcessGroupRunUpdate
      if (update?.groupRunId !== groupRunId) return
      if (update.deleted) {
        setDeleted(true)
        setGroup(undefined)
        return
      }
      if (update.run) setGroup(update.run)
    })
    const offReconnect = ws.onReconnect(() => void refresh())
    return () => {
      offUpdate()
      offReconnect()
    }
  }, [ws, groupRunId, refresh])

  const resume = useCallback(
    async (input: ProcessGroupResumeInput): Promise<boolean> => {
      if (!groupRunId) return false
      setActionError(null)
      try {
        const { data } = await resumeProcessGroupRun({
          path: { groupRunId },
          body: input,
          throwOnError: true,
        })
        setGroup(data as ProcessGroupRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The group run could not be answered.'))
        return false
      }
    },
    [groupRunId],
  )

  const cancel = useCallback(async () => {
    if (!groupRunId) return
    setActionError(null)
    try {
      const { data } = await cancelProcessGroupRun({ path: { groupRunId }, throwOnError: true })
      setGroup(data as ProcessGroupRun)
    } catch (err) {
      setActionError(extractErrorMessage(err, 'The group run could not be stopped.'))
    }
  }, [groupRunId])

  const checkLanding = useCallback(
    async (
      legId: string,
      claim: ProcessGroupLegLandingClaim,
    ): Promise<ProcessGroupLegLandingCheck | undefined> => {
      if (!groupRunId) return undefined
      setActionError(null)
      try {
        const { data } = await checkProcessGroupLegLanding({
          path: { groupRunId, legId },
          body: claim,
          throwOnError: true,
        })
        return data as ProcessGroupLegLandingCheck
      } catch (err) {
        setActionError(extractErrorMessage(err, 'Whether the leg is merged could not be checked.'))
        return undefined
      }
    },
    [groupRunId],
  )

  const markLanded = useCallback(
    async (legId: string, claim: ProcessGroupLegLandingClaim): Promise<boolean> => {
      if (!groupRunId) return false
      setActionError(null)
      try {
        const { data } = await markProcessGroupLegLanded({
          path: { groupRunId, legId },
          body: { ...claim, decidedVia: client },
          throwOnError: true,
        })
        setGroup(data as ProcessGroupRun)
        return true
      } catch (err) {
        setActionError(extractErrorMessage(err, 'The leg could not be marked as merged.'))
        return false
      }
    },
    [groupRunId, client],
  )

  const setLegBase = useCallback(
    async (legId: string, change: ProcessGroupLegBaseChange): Promise<boolean> => {
      if (!groupRunId || !group) return false
      setActionError(null)
      const before = group
      setGroup(processGroupWithLegBase(group, legId, change))
      try {
        const { data } = await setProcessGroupLegBase({
          path: { groupRunId, legId },
          body: change,
          throwOnError: true,
        })
        setGroup(data as ProcessGroupRun)
        return true
      } catch (err) {
        setGroup(before)
        setActionError(extractErrorMessage(err, PROCESS_GROUP_LEG_SETTINGS_COPY.failed))
        return false
      }
    },
    [groupRunId, group],
  )

  const setSupervisor = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      if (!groupRunId || !group) return false
      setActionError(null)
      const before = group
      setGroup(withRunSupervisor(group, enabled, Date.now()))
      try {
        const { data } = await setProcessGroupRunSupervisor({
          path: { groupRunId },
          body: { enabled },
          throwOnError: true,
        })
        setGroup(data as ProcessGroupRun)
        return true
      } catch (err) {
        setGroup(before)
        setActionError(extractErrorMessage(err, RUN_SUPERVISOR_COPY.failed))
        return false
      }
    },
    [groupRunId, group],
  )

  const planRebuild = useCallback(
    async (legId: string): Promise<ProcessGroupRebuildPlan | undefined> => {
      if (!groupRunId) return undefined
      try {
        const { data } = await planProcessGroupLegRebuild({
          path: { groupRunId, legId },
          throwOnError: true,
        })
        return data as ProcessGroupRebuildPlan
      } catch {
        return undefined
      }
    },
    [groupRunId],
  )

  const reopen = useCallback(async (): Promise<boolean> => {
    if (!groupRunId) return false
    setActionError(null)
    try {
      const { data } = await reopenProcessGroupRun({ path: { groupRunId }, throwOnError: true })
      setGroup(data as ProcessGroupRun)
      return true
    } catch (err) {
      setActionError(extractErrorMessage(err, 'The group run could not be resumed.'))
      return false
    }
  }, [groupRunId])

  const revive = useCallback(async (): Promise<boolean> => {
    if (!groupRunId || !group || reviving.current || !processGroupCanRevive(group)) return false
    reviving.current = true
    setActionError(null)
    const before = group
    setGroup(processGroupRevivedShown(group))
    try {
      const { data } = await reviveProcessGroupRun({
        path: { groupRunId },
        body: { decidedVia: client },
        throwOnError: true,
      })
      setGroup(data as ProcessGroupRun)
      return true
    } catch (err) {
      setGroup(before)
      setActionError(extractErrorMessage(err, GROUP_SIGN_OFF_TEXT.reviveFailed))
      return false
    } finally {
      reviving.current = false
    }
  }, [groupRunId, group, client])

  const listBranches = useCallback(async (): Promise<ProcessRunBranch[]> => {
    if (!groupRunId) return []
    const { data } = await listProcessGroupRunBranches({
      path: { groupRunId },
      throwOnError: true,
    })
    return (data as ProcessRunBranch[] | undefined) ?? []
  }, [groupRunId])

  const deleteGroupRun = useCallback(
    async (opts?: { deleteBranches?: boolean }) => {
      if (!groupRunId) return undefined
      const { data } = await deleteProcessGroupRun({
        path: { groupRunId },
        body: { ...(opts?.deleteBranches ? { deleteBranches: true } : {}) },
        throwOnError: true,
      })
      return data as DeleteProcessRunResult | undefined
    },
    [groupRunId],
  )

  return useMemo<UseProcessGroupRun>(
    () => ({
      isLoaded,
      loadError,
      actionError,
      group,
      deleted,
      refresh,
      resume,
      cancel,
      checkLanding,
      markLanded,
      planRebuild,
      setLegBase,
      setSupervisor,
      reopen,
      revive,
      listBranches,
      deleteGroupRun,
    }),
    [
      isLoaded,
      loadError,
      actionError,
      group,
      deleted,
      refresh,
      resume,
      cancel,
      checkLanding,
      markLanded,
      planRebuild,
      setLegBase,
      setSupervisor,
      reopen,
      revive,
      listBranches,
      deleteGroupRun,
    ],
  )
}
