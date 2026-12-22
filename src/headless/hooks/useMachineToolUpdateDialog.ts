import { useCallback, useEffect, useState } from 'react'
import { isMachineToolUpdateGoing, machineToolFlowView } from '../utils/machineToolsSettings'
import type { MachineToolFlowView } from '../utils/machineToolsSettingsTypes'
import type { UseMachineTools } from './useMachineTools'

export type UseMachineToolUpdateDialog = {
  /** What the open dialog shows; undefined while none is open. */
  flow: MachineToolFlowView | undefined
  /** Open the dialog of a row's tool. */
  openTool: (toolId: string) => void
  close: () => void
  /** The dialog's main button: start (or start again), or open the App Store again. */
  primary: () => void
}

type Open = { toolId: string; at: number; seen?: string }

/**
 * The update dialog of the Tools tab: it opens on a row's confirm — or on the
 * update going for that tool — and follows that update to its end once it
 * has been shown, until it is closed.
 */
export function useMachineToolUpdateDialog(tools: UseMachineTools): UseMachineToolUpdateDialog {
  const [open, setOpen] = useState<Open | undefined>()
  const row = open ? tools.listing?.rows.find(({ toolId }) => toolId === open.toolId) : undefined
  const latest = open ? tools.updateOf(open.toolId) : undefined
  const going = isMachineToolUpdateGoing(latest)
  const shown =
    latest && open && (going || latest.id === open.seen || latest.updatedAt >= open.at)
      ? latest
      : undefined

  useEffect(() => {
    if (!going || !latest) return
    setOpen((prev) => (prev && prev.seen !== latest.id ? { ...prev, seen: latest.id } : prev))
  }, [going, latest])

  const flow = row ? machineToolFlowView(row, shown) : undefined
  const openTool = useCallback((toolId: string) => setOpen({ toolId, at: Date.now() }), [])
  const close = useCallback(() => setOpen(undefined), [])
  const primary = () => {
    if (!row || !flow) return
    if (flow.step === 'waiting' && shown) {
      tools.openStoreAgain(shown)
      return
    }
    if (flow.step !== 'confirm' && flow.step !== 'failed') return
    setOpen({ toolId: row.toolId, at: Date.now() })
    tools.start(row)
  }
  return { flow, openTool, close, primary }
}
