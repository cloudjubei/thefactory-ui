import { useCallback, useEffect, useRef, useState } from 'react'

import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { listUncoveredSignIns, type ListUncoveredSignInsResponse } from '../api/generated'
import { USAGE_UPDATED_EVENT } from '../utils/usagePageConstants'
import { onUsageChange } from './usageChangesStore'
import { useOnWsReopen } from './useOnWsReopen'

/** A sign-in's runs no plan covers, before its first plan, and its first use, with its name. */
export type UncoveredSignIn = ListUncoveredSignInsResponse[number]

export type UseUncoveredSignIns = {
  /** Keyed by credential id; empty until read, and when the read fails. */
  bySignIn: Readonly<Record<string, UncoveredSignIn>>
  /**
   * Counts a sign-in's earlier runs through `save` (the plan edit sending
   * `coverFrom`): the offer goes at once; it comes back, and the call throws,
   * when the save is refused. Usage reads again on the save's own news.
   */
  cover: (credentialId: string, save: () => Promise<void>) => Promise<void>
}

/**
 * Each sign-in's runs no plan covers — read on mount, when the summaries are
 * updated, when this device saves a plan, and when the socket comes back —
 * and covering them from the sign-in's first use. An answer overtaken by a
 * newer read is dropped. The offer is left out
 * rather than shown wrong when the read fails.
 */
export function useUncoveredSignIns(): UseUncoveredSignIns {
  const { ws } = useApi()
  const { token } = useAuth()
  const [bySignIn, setBySignIn] = useState<Readonly<Record<string, UncoveredSignIn>>>({})
  const shown = useRef(bySignIn)
  shown.current = bySignIn

  const latestRead = useRef(0)

  const reload = useCallback(async () => {
    const read = ++latestRead.current
    const list = await listUncoveredSignIns({ throwOnError: true }).then(
      (res) => res.data,
      () => undefined,
    )
    if (list && read === latestRead.current)
      setBySignIn(Object.fromEntries(list.map((row) => [row.credentialId, row])))
  }, [])

  const cover = useCallback(async (credentialId: string, save: () => Promise<void>) => {
    const taken = shown.current[credentialId]
    setBySignIn(({ [credentialId]: _covered, ...rest }) => rest)
    try {
      await save()
    } catch (err) {
      if (taken) setBySignIn((prev) => ({ ...prev, [credentialId]: taken }))
      throw err
    }
  }, [])

  useEffect(() => {
    if (!token) return
    void reload()
  }, [token, reload])
  useOnWsReopen(() => void reload())
  useEffect(() => ws.on(USAGE_UPDATED_EVENT, () => void reload()), [ws, reload])
  useEffect(() => onUsageChange(() => void reload()), [reload])

  return { bySignIn, cover }
}
