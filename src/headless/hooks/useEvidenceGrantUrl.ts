import { useCallback, useEffect, useState } from 'react'
import { useOptionalApi } from '../api/ApiContext'
import type { ReviewEvidenceMediaUrl } from '../api/reviewEvidenceMediaApi'

export type EvidenceGrantMint = (
  projectId: string,
  evidenceId: string,
) => Promise<ReviewEvidenceMediaUrl>

export type UseEvidenceGrantUrl = {
  url: string | undefined
  loading: boolean
  error: boolean
  /** Asks for a fresh link at once, instead of waiting for the next try. */
  retry: () => void
}

const RENEW_BEFORE_MS = 30_000
const RETRY_AFTER_MS = 30_000
const MAX_TIMER_MS = 2_147_483_647

/**
 * A link carrying a short-lived grant for one evidence item, never its bytes.
 * Grants rotate before expiry and a failed one is tried again; cleanup fences
 * late responses and timers when the evidence or server changes. `mint` must
 * be a stable function.
 */
export function useEvidenceGrantUrl(
  projectId: string | undefined,
  evidenceId: string | undefined,
  mint: EvidenceGrantMint,
): UseEvidenceGrantUrl {
  const apiBaseUrl = useOptionalApi()?.apiBaseUrl
  const [attempt, setAttempt] = useState(0)
  const key = `${apiBaseUrl}\n${projectId}\n${evidenceId}\n${attempt}`
  const [state, setState] = useState<Omit<UseEvidenceGrantUrl, 'retry'> & { key: string }>({
    key,
    url: undefined,
    loading: false,
    error: false,
  })
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined
    setState({ key, url: undefined, loading: Boolean(projectId && evidenceId), error: false })
    if (!projectId || !evidenceId) return
    const request = async () => {
      try {
        const grant = await mint(projectId, evidenceId)
        if (!active) return
        const url = grant.url.startsWith('/')
          ? `${(apiBaseUrl ?? '').replace(/\/+$/, '')}${grant.url}`
          : grant.url
        setState({ key, url, loading: false, error: false })
        const remaining = Date.parse(grant.expiresAt) - Date.now()
        if (Number.isFinite(remaining)) {
          timer = setTimeout(
            () => void request(),
            Math.min(MAX_TIMER_MS, Math.max(1000, remaining - RENEW_BEFORE_MS)),
          )
        }
      } catch {
        if (!active) return
        setState({ key, url: undefined, loading: false, error: true })
        timer = setTimeout(() => void request(), RETRY_AFTER_MS)
      }
    }
    void request()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [apiBaseUrl, projectId, evidenceId, key, mint])

  const shown =
    state.key === key
      ? state
      : { url: undefined, loading: Boolean(projectId && evidenceId), error: false }
  return { url: shown.url, loading: shown.loading, error: shown.error, retry }
}
