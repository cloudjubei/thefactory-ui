import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useAuth } from '../api/AuthContext'
import { machineCheckLimitsView } from '../utils/machineCheckLimits'
import type { MachineCheckLimitKey, MachineCheckLimitsView } from '../utils/machineCheckLimitsTypes'
import { MachineCheckLimitsStore } from './machineCheckLimitsStore'

export type MachineCheckLimitsControls = MachineCheckLimitsView & {
  onChange: (key: MachineCheckLimitKey, text: string) => void
  /** Saves what is typed; shows at once and goes back, saying why, when refused. */
  onSave: (key: MachineCheckLimitKey) => void
  /** Drops the saved value, so the environment's or the default applies. */
  onReset: (key: MachineCheckLimitKey) => void
}

/** The machine's check limits, read once signed in, with their rows ready to draw. */
export function useMachineCheckLimits(): MachineCheckLimitsControls {
  const { token } = useAuth()
  const [store] = useState(() => new MachineCheckLimitsStore())
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)

  useEffect(() => {
    if (token) void store.refresh()
  }, [token, store])

  return useMemo(
    () => ({
      ...machineCheckLimitsView(state),
      onChange: store.setDraft,
      onSave: (key) => void store.save(key),
      onReset: (key) => void store.reset(key),
    }),
    [state, store],
  )
}
