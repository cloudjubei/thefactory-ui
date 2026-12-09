import { useCallback, useRef, useState } from 'react'
import { checkProviderConnection } from '../api/providerConnectionCheckApi'
import { extractErrorMessage } from '../api/errorMessage'
import { NPM_CONNECTION_COPY } from '../utils/npmConnectionConstants'
import type { NpmConnectionCheckState } from '../utils/npmConnectionTypes'

export type UseNpmConnectionChecks = {
  /** Each npm connection's last check, by connection id. */
  checks: Readonly<Record<string, NpmConnectionCheckState>>
  /** Check a connection against its registry: shown as checking at once, once at a time. */
  check: (id: string) => Promise<void>
}

/** The npm connections' Check: what each registry said, and when. */
export function useNpmConnectionChecks(now: () => number = Date.now): UseNpmConnectionChecks {
  const [checks, setChecks] = useState<Record<string, NpmConnectionCheckState>>({})
  const going = useRef(new Set<string>())
  const check = useCallback(
    async (id: string) => {
      if (going.current.has(id)) return
      going.current.add(id)
      setChecks((all) => ({ ...all, [id]: { state: 'checking' } }))
      try {
        const result = await checkProviderConnection(id)
        setChecks((all) => ({ ...all, [id]: { state: 'done', result, at: now() } }))
      } catch (err) {
        const error = extractErrorMessage(err, NPM_CONNECTION_COPY.checkFailed)
        setChecks((all) => ({ ...all, [id]: { state: 'failed', error } }))
      } finally {
        going.current.delete(id)
      }
    },
    [now],
  )
  return { checks, check }
}
