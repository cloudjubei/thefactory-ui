import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  MachineToolRow,
  MachineToolsListing,
  MachineToolsOwner,
  MachineToolUpdate,
} from 'thefactory-tools/types'
import { extractErrorMessage, useApi } from '../api'
import {
  openMachineToolStoreAgain,
  readMachineTools,
  startMachineToolUpdate,
} from '../api/machineToolsApi'
import {
  isMachineToolUpdateGoing,
  pendingMachineToolUpdate,
  withMachineToolUpdate,
} from '../utils/machineToolsSettings'
import { MACHINE_TOOLS_SETTINGS as TEXT } from '../utils/machineToolsSettingsConstants'
import { useOnWsReopen } from './useOnWsReopen'

/** Pushed by the backend on every change to a tool update. */
const MACHINE_TOOL_UPDATED_EVENT = 'machineTools:updated'

export type UseMachineTools = {
  /** Undefined until it is read. */
  listing: MachineToolsListing | undefined
  loadError: string | undefined
  /** Why the last start or reopen failed. */
  actionError: string | undefined
  reload: () => void
  /** The newest update of a tool: one just started shows at once, before the server answers. */
  updateOf: (toolId: string) => MachineToolUpdate | undefined
  /** Start updating a tool, shown at once. */
  start: (row: MachineToolRow) => void
  /** Open the App Store page of a waiting update again. */
  openStoreAgain: (update: MachineToolUpdate) => void
}

const ownerKey = (owner: MachineToolsOwner) =>
  owner.kind === 'project' ? `project:${owner.projectId}` : `group:${owner.groupId}`

/**
 * A project's or group's tools on this Mac, and their updates as they go. A
 * started update shows at once and is replaced by the server's; every change
 * the backend pushes is shown as it comes, the rows read again once an
 * update ends.
 */
export function useMachineTools(owner: MachineToolsOwner): UseMachineTools {
  const { ws } = useApi()
  const key = ownerKey(owner)
  const ownerRef = useRef(owner)
  ownerRef.current = owner
  const currentRef = useRef<string | undefined>(key)
  const [listing, setListing] = useState<MachineToolsListing | undefined>()
  const [pending, setPending] = useState<Record<string, MachineToolUpdate>>({})
  const [loadError, setLoadError] = useState<string | undefined>()
  const [actionError, setActionError] = useState<string | undefined>()

  const reload = useCallback(() => {
    readMachineTools(ownerRef.current)
      .then((next) => {
        if (currentRef.current !== key) return
        setListing(next)
        setLoadError(undefined)
      })
      .catch((err: unknown) => {
        if (currentRef.current !== key) return
        setLoadError(extractErrorMessage(err, TEXT.loadFailed))
      })
  }, [key])

  useEffect(() => {
    currentRef.current = key
    setListing(undefined)
    setPending({})
    setLoadError(undefined)
    setActionError(undefined)
    reload()
    return () => {
      currentRef.current = undefined
    }
  }, [key, reload])

  useEffect(
    () =>
      ws.on<MachineToolUpdate>(MACHINE_TOOL_UPDATED_EVENT, (update) => {
        if (!update || currentRef.current !== key) return
        setListing((prev) => (prev ? withMachineToolUpdate(prev, update) : prev))
        setPending(({ [update.toolId]: _answered, ...rest }) => rest)
        if (!isMachineToolUpdateGoing(update)) reload()
      }),
    [ws, key, reload],
  )

  useOnWsReopen(reload)

  const updateOf = useCallback(
    (toolId: string) =>
      pending[toolId] ?? listing?.updates.find((update) => update.toolId === toolId),
    [pending, listing],
  )

  const start = useCallback(
    (row: MachineToolRow) => {
      setActionError(undefined)
      setPending((prev) => ({
        ...prev,
        [row.toolId]: pendingMachineToolUpdate(row, ownerRef.current, Date.now()),
      }))
      startMachineToolUpdate(ownerRef.current, row.toolId)
        .then((update) => {
          if (currentRef.current !== key) return
          setListing((prev) => (prev ? withMachineToolUpdate(prev, update) : prev))
        })
        .catch((err: unknown) => {
          if (currentRef.current !== key) return
          setActionError(extractErrorMessage(err, TEXT.startFailed))
        })
        .finally(() => {
          if (currentRef.current !== key) return
          setPending(({ [row.toolId]: _done, ...rest }) => rest)
        })
    },
    [key],
  )

  const openStoreAgain = useCallback(
    (update: MachineToolUpdate) => {
      setActionError(undefined)
      openMachineToolStoreAgain(update.id).catch((err: unknown) => {
        if (currentRef.current !== key) return
        setActionError(extractErrorMessage(err, TEXT.openFailed))
      })
    },
    [key],
  )

  return { listing, loadError, actionError, reload, updateOf, start, openStoreAgain }
}
