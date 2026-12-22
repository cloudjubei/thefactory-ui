import { useCallback, useEffect, useRef, useState } from 'react'
import type { UsageRange } from 'thefactory-tools/types'

import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { extractErrorMessage } from '../api/errorMessage'
import { getUsageView } from '../api/generated'
import type { UsageView } from '../utils/providerBillingTypes'
import { USAGE_LOAD_FAILED, USAGE_UPDATED_EVENT } from '../utils/usagePageConstants'
import { onUsageChange } from './usageChangesStore'
import { useOnWsReopen } from './useOnWsReopen'

export type UseUsageView = {
  /** The last view read; kept while a newer one is worked out. `undefined` until the first lands. */
  view: UsageView | undefined
  /** A read is running. */
  computing: boolean
  /** Why the last read failed, for the person to see. */
  error: string | undefined
  reload: () => Promise<void>
}

/** One scope's usage over a range, as the backend works it out. `scope` is `all`, `project:<id>` or `group:<id>`. */
export async function loadUsageView(scope: string, range: UsageRange): Promise<UsageView> {
  const res = await getUsageView({ query: { scope, range }, throwOnError: true })
  return res.data as UsageView
}

/**
 * Settings › Usage's view of a scope and range — read on mount, whenever the
 * scope or range changes, when the summaries are updated, when this device
 * changes what they count (a plan saved), and when the socket comes back. An answer overtaken by a newer read is dropped.
 */
export function useUsageView(scope: string, range: UsageRange): UseUsageView {
  const { ws } = useApi()
  const { token } = useAuth()
  const [view, setView] = useState<UsageView>()
  const [computing, setComputing] = useState(!!token)
  const [error, setError] = useState<string>()
  const latestRead = useRef(0)

  const reload = useCallback(async () => {
    const read = ++latestRead.current
    setComputing(true)
    try {
      const next = await loadUsageView(scope, range)
      if (read !== latestRead.current) return
      setView(next)
      setError(undefined)
    } catch (err) {
      if (read === latestRead.current) setError(extractErrorMessage(err, USAGE_LOAD_FAILED))
    } finally {
      if (read === latestRead.current) setComputing(false)
    }
  }, [scope, range])

  useEffect(() => {
    if (!token) return
    void reload()
  }, [token, reload])
  useOnWsReopen(() => void reload())
  useEffect(() => ws.on(USAGE_UPDATED_EVENT, () => void reload()), [ws, reload])
  useEffect(() => onUsageChange(() => void reload()), [reload])

  return { view, computing, error, reload }
}
