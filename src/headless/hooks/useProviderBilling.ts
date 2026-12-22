import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { errorStatus, extractErrorMessage } from '../api/errorMessage'
import {
  addProviderBillingKey,
  pullProviderBillingKey,
  removeProviderBillingKey,
} from '../api/generated'
import { providerBillingRows, type ProviderBillingLocal } from '../utils/providerBilling'
import { PROVIDER_BILLING_TEXT } from '../utils/providerBillingConstants'
import type {
  ProviderBillingProvider,
  ProviderBillingRow,
  ProviderBillingRowView,
} from '../utils/providerBillingTypes'
import { announceUsageChange } from './usageChangesStore'

/** Refused with the backend's words: the provider rejected the key (422), or it is saved already (409). */
const REFUSED: ReadonlySet<number | undefined> = new Set([409, 422])

export type UseProviderBilling = {
  rows: ProviderBillingRowView[]
  /** This device's key saves on their way or refused, and keys removed, for the lines that link here. */
  local: ProviderBillingLocal
  pulling: Partial<Record<ProviderBillingProvider, boolean>>
  errors: Partial<Record<ProviderBillingProvider, string>>
  /** Shows checking at once; refused, in the backend's words, when the key is refused or saved already; the backend's row once saved. */
  save: (provider: ProviderBillingProvider, key: string) => Promise<void>
  pull: (provider: ProviderBillingProvider, id: string) => Promise<void>
  /** Shows no key at once; the key comes back, with the error, when the removal is refused. */
  remove: (provider: ProviderBillingProvider, id: string) => Promise<void>
}

/**
 * The Provider billing block of Settings › Usage, on web and native alike:
 * the view's provider accounts, worded, with saving, pulling and removing
 * their admin keys. Every action shows its result at once; Usage reads again
 * when the backend answers.
 */
export function useProviderBilling(
  rows: readonly ProviderBillingRow[] | undefined,
  fixedNow?: number,
): UseProviderBilling {
  const now = fixedNow ?? Date.now()
  const [local, setLocal] = useState<ProviderBillingLocal>({})
  const [pulling, setPulling] = useState<UseProviderBilling['pulling']>({})
  const [errors, setErrors] = useState<UseProviderBilling['errors']>({})
  const inFlight = useRef(new Set<ProviderBillingProvider>())

  useEffect(() => {
    setLocal((prev) => {
      const kept = Object.entries(prev).filter(
        ([provider, state]) =>
          state.kind === 'refused' || inFlight.current.has(provider as ProviderBillingProvider),
      )
      return kept.length === Object.keys(prev).length ? prev : Object.fromEntries(kept)
    })
  }, [rows])

  const setLocalOf = (
    provider: ProviderBillingProvider,
    next: ProviderBillingLocal[ProviderBillingProvider],
  ) => setLocal(({ [provider]: _old, ...rest }) => (next ? { ...rest, [provider]: next } : rest))
  const setErrorOf = (provider: ProviderBillingProvider, error?: string) =>
    setErrors(({ [provider]: _old, ...rest }) => (error ? { ...rest, [provider]: error } : rest))

  const save = useCallback(async (provider: ProviderBillingProvider, key: string) => {
    setErrorOf(provider)
    setLocalOf(provider, { kind: 'checking' })
    inFlight.current.add(provider)
    try {
      await addProviderBillingKey({ body: { provider, key }, throwOnError: true })
      inFlight.current.delete(provider)
      announceUsageChange()
    } catch (err) {
      inFlight.current.delete(provider)
      if (REFUSED.has(errorStatus(err))) {
        setLocalOf(provider, {
          kind: 'refused',
          message: extractErrorMessage(err, PROVIDER_BILLING_TEXT.saveFailed),
        })
      } else {
        setLocalOf(provider, undefined)
        setErrorOf(provider, extractErrorMessage(err, PROVIDER_BILLING_TEXT.saveFailed))
      }
    }
  }, [])

  const pull = useCallback(async (provider: ProviderBillingProvider, id: string) => {
    setErrorOf(provider)
    setPulling((prev) => ({ ...prev, [provider]: true }))
    try {
      await pullProviderBillingKey({ path: { id }, throwOnError: true })
      announceUsageChange()
    } catch (err) {
      setErrorOf(provider, extractErrorMessage(err, PROVIDER_BILLING_TEXT.pullFailed))
    } finally {
      setPulling((prev) => ({ ...prev, [provider]: false }))
    }
  }, [])

  const remove = useCallback(async (provider: ProviderBillingProvider, id: string) => {
    setErrorOf(provider)
    setLocalOf(provider, { kind: 'removed' })
    inFlight.current.add(provider)
    try {
      await removeProviderBillingKey({ path: { id }, throwOnError: true })
      inFlight.current.delete(provider)
      announceUsageChange()
    } catch (err) {
      inFlight.current.delete(provider)
      setLocalOf(provider, undefined)
      setErrorOf(provider, extractErrorMessage(err, PROVIDER_BILLING_TEXT.removeFailed))
    }
  }, [])

  const today = new Date(now).toISOString().slice(0, 10)
  const worded = useMemo(
    () => providerBillingRows(rows ?? [], local, now, today),
    [rows, local, now, today],
  )
  return { rows: worded, local, pulling, errors, save, pull, remove }
}
