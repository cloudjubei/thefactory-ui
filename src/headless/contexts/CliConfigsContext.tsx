import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { CliPlan } from 'thefactory-tools/types'
import {
  checkCliAuthStatus,
  createCliAuthCache,
  deleteCliAuthCache,
  getActiveCliState,
  listCliAgentModels,
  listCliAgentSubscriptionWindows,
  type CliAgentSubscriptionWindowEntry,
  listCliAuthCaches,
  liveCliAgentModels,
  listCliCapabilityScorecards,
  liveCliAgentProbe,
  type RunCliCapabilityCheckResponse,
  runCliCapabilityCheck,
  setActiveCli as apiSetActiveCli,
  setCliDefaultModel as apiSetCliDefaultModel,
  setCliEffort as apiSetCliEffort,
  setCliModelEffort as apiSetCliModelEffort,
  setCliEnabled as apiSetCliEnabled,
  updateCliAuthCache,
  type UpdateCliAuthCacheData,
  type CheckCliAuthStatusResponse,
  type CliAuthCacheCreateInput,
  type RedactedCliAuthCacheEntry,
  type CliConfigsActiveState,
  type CliReasoningEffort,
  type CliTool,
  type ModelInfo,
  listCliImageVersions,
  checkCliImageUpdates,
  readCliPlanUsage,
  startCliImageUpdate,
} from '../api/generated'
import type { ListCliImageVersionsResponse } from '../api/generated'
import { useApi, useAuth } from '../api'
import { extractErrorMessage } from '../api/errorMessage'
import { announceUsageChange } from '../hooks/usageChangesStore'
import { useUsageChangeBroadcasts } from '../hooks/useUsageChangeBroadcasts'
import {
  CLI_LOGIN_CHECK_TEXT,
  CLI_PLAN_READ_WAIT_MS,
  CLI_PLAN_USAGE_READ_EVENT,
  CLI_SUBSCRIPTION_WINDOWS_CHANGED_EVENT,
} from '../utils/cliLoginCheckConstants'
import type {
  CliLoginCheck,
  CliLoginCheckChange,
  CliPlanUsageReadEvent,
} from '../utils/cliLoginCheckTypes'
import { cliLoginCheckBusy, cliLoginChecksAfter } from '../utils/cliLoginCheckUtils'
import { CLI_AUTH_STATUS_EVENT } from '../utils/credentialStoreEventConstants'
import { createCoalescedRefresh } from '../utils/runUpdateRefresh'
import { USAGE_CLI_BROADCASTS } from '../utils/usagePageConstants'
import { useOnWsReopen } from '../hooks/useOnWsReopen'
import {
  applyCliImageUpdateEvent,
  mergeCliImageReload,
  optimisticCliImageBuild,
  pendingCliImageUpdateId,
} from '../utils/cliImageView'
import type { CliImageUpdateEvent } from '../utils/cliImageViewTypes'

export type CliImageVersion = ListCliImageVersionsResponse['images'][number]

export type { CliImageUpdateEvent }

const CLI_IMAGE_UPSTREAM_TTL_MS = 6 * 60 * 60 * 1000
import { enabledClis as deriveEnabledClis, groupCachesByCli } from '../utils/cliRunner'

export type CliLiveProbeResult =
  | { ok: true; durationMs: number; transcriptHead: string }
  | { ok: false; error: string; durationMs: number }

/** The model catalogue plus the reasoning-effort ladder a CLI accepts, from one probe. */
export type CliProbeResult = { models: ModelInfo[]; efforts: CliReasoningEffort[] }

/** Outcome of a live (account-aware) model fetch — mirrors the backend's discriminated result. */
export type CliLiveModelsResult =
  | { ok: true; durationMs: number; models: ModelInfo[] }
  | { ok: false; durationMs: number; error: string }

export type CliConfigsContextValue = {
  isLoaded: boolean
  loadError: Error | null
  caches: RedactedCliAuthCacheEntry[]
  /** Latest captured window per CLI and credential; empty until any run reports one. */
  subscriptionWindows?: CliAgentSubscriptionWindowEntry[]
  subscriptionWindowsError?: string
  cachesByCli: Record<string, RedactedCliAuthCacheEntry[]>
  activeState: CliConfigsActiveState
  activeCli: string | null
  activeCliCredentialId: string | null
  enabledClis: string[]
  /** Per-CLI default model id the user picked in settings (keyed by CLI tool). */
  defaultModel: Record<string, string>
  /** Per-CLI default reasoning effort the user picked in settings (keyed by CLI tool). */
  effort: Record<string, string>
  /** Per-model default reasoning effort, keyed by CLI tool then model id; over the CLI's. */
  modelEffort: Record<string, Record<string, string>>
  createCache: (input: CliAuthCacheCreateInput) => Promise<RedactedCliAuthCacheEntry>
  updateCache: (
    id: string,
    patch: Partial<CliAuthCacheCreateInput>,
  ) => Promise<RedactedCliAuthCacheEntry>
  deleteCache: (id: string) => Promise<void>
  /**
   * Declare the plan a sign-in runs on, or clear it with `undefined`. Shown at
   * once; the old plan comes back, and the call throws, if the save is refused.
   */
  setCachePlan: (id: string, plan: CliPlan | undefined) => Promise<void>
  /**
   * Count a sign-in's runs from `day` under its earliest plan (`coverFrom`),
   * moving only that period's start back. When that period is the current one
   * (`movesCurrent`), the plan shows `coveredFrom` at once — never a new
   * `since` — and loses it again, with the call throwing, when refused. A
   * plan save on its way is never taken for the backend's by a cover.
   */
  coverCachePlanFrom: (id: string, day: string, movesCurrent: boolean) => Promise<void>
  setActiveCli: (cli: string, credentialId: string) => Promise<void>
  setCliEnabled: (cli: string, enabled: boolean) => Promise<void>
  /** Set (or clear, with `undefined`) the default model for `cli`. */
  setCliDefaultModel: (cli: string, model: string | undefined) => Promise<void>
  /** Set (or clear, with `undefined`) the default reasoning effort for `cli`. */
  setCliEffort: (cli: string, effort: string | undefined) => Promise<void>
  /** Set (or clear, with `undefined`) one model's default reasoning effort for `cli`. */
  setCliModelEffort: (cli: string, model: string, effort: string | undefined) => Promise<void>
  probeModels: (cli: CliTool) => Promise<CliProbeResult>
  /**
   * Fetch the live, account-aware model list (Cursor sandbox / Codex cache).
   * On success the result is cached per `cli:credentialId` and exposed via
   * {@link cachedLiveModels}; failures are returned (not thrown) so the caller
   * can surface a retry while keeping the static list visible.
   */
  probeModelsLive: (cli: CliTool, credentialId: string) => Promise<CliLiveModelsResult>
  /** The last successfully-fetched live model list for `cli:credentialId`, if any. */
  cachedLiveModels: (cli: CliTool, credentialId: string) => ModelInfo[] | undefined
  probeLive: (cli: CliTool, credentialId: string) => Promise<CliLiveProbeResult>
  /**
   * Run the CLI capability BATTERY against a credential — deterministic probes for structured output,
   * grounding, off-topic refusal, canonicalization, latency and web search. Returns a comparable scorecard.
   */
  /** Per-CLI image version state: installed vs newest published. Read from the image label; no container is started. */
  cliImageVersions: CliImageVersion[]
  /** Whether Docker answered. 'missing' means every version is unknowable, NOT that they are up to date. */
  cliImageDocker: 'ok' | 'missing'
  /** Re-check the newest published version for one CLI (or all) and persist it server-side. */
  checkCliImages: (cli?: CliTool) => Promise<void>
  /** Start a rebuild. Progress arrives on `cli:image-update`; resolves with the updateId. */
  startCliImageBuild: (cli: CliTool, version?: string) => Promise<string>
  /** Streamed docker build output keyed by updateId. */
  cliImageBuildOutput: Record<string, string>
  cliImagesLoading: boolean
  probeCapability: (
    cli: CliTool,
    credentialId: string,
    modelId?: string,
  ) => Promise<RunCliCapabilityCheckResponse>
  /** The last persisted capability scorecard per CLI, keyed `cli:modelId` — survives a page refresh. */
  capabilityScorecards: RunCliCapabilityCheckResponse[]
  /**
   * Actively check whether a stored credential is authenticated (Check now's
   * sign-in check / cursor sandbox probe). Records the result on the credential and
   * refreshes the cache list so the chip + settings reflect it. Returns the status.
   */
  checkAuth: (credentialId: string) => Promise<CheckCliAuthStatusResponse>
  /** Where Check now stands for each CLI login, keyed by credential id. */
  cliLoginChecks: Readonly<Record<string, CliLoginCheck>>
  /**
   * Check now on a CLI login: its sign-in check and a fresh read of its plan usage, together.
   * Busy from the press until the sign-in check comes back and the backend says the plan read
   * settled (`cli:plan-usage-read`), when the plan windows are read again; any outcome but a
   * reading leaves its line. It stops waiting for the read once the longest one can take has
   * passed, or when the socket comes back, and the read's word, should it come after that, still
   * leaves its line. A press while busy does nothing, and a refused ask of an earlier press
   * changes nothing once Check now was pressed again.
   */
  checkCliLogin: (credentialId: string) => void
  refresh: () => Promise<void>
}

const CliConfigsContext = createContext<CliConfigsContextValue | null>(null)

function withCliPlan(
  entry: RedactedCliAuthCacheEntry,
  plan: CliPlan | undefined,
): RedactedCliAuthCacheEntry {
  const { plan: _old, ...rest } = entry
  return plan ? { ...rest, plan } : rest
}

function withCoveredFrom(plan: CliPlan, coveredFrom: string | undefined): CliPlan {
  const { coveredFrom: _old, ...rest } = plan
  return coveredFrom ? { ...rest, coveredFrom } : rest
}

export type CliConfigsProviderProps = {
  children: ReactNode
}

export function CliConfigsProvider({ children }: CliConfigsProviderProps) {
  const { token } = useAuth()
  const { ws } = useApi()
  const [caches, setCaches] = useState<RedactedCliAuthCacheEntry[]>([])
  const cachesRef = useRef(caches)
  cachesRef.current = caches
  // Per sign-in: the plan saves still on their way, the newest save that
  // succeeded, and the plan the backend holds as last read or saved. Always
  // optimistic: a settled save with nothing newer on its way shows the newest
  // save still on its way if newer than the newest saved, else what the backend
  // holds. An older success never overwrites a newer one; when the last save on
  // its way settles, the list is read once to show what the backend holds.
  const pendingPlanSavesRef = useRef(new Map<string, Map<number, CliPlan | undefined>>())
  const planSaveSeqRef = useRef(0)
  const newestSavedPlanRef = useRef(new Map<string, number>())
  const serverPlanRef = useRef(new Map<string, CliPlan | undefined>())

  const [activeState, setActiveState] = useState<CliConfigsActiveState>({})
  const [subscriptionWindows, setSubscriptionWindows] = useState<CliAgentSubscriptionWindowEntry[]>(
    [],
  )
  const [subscriptionWindowsError, setSubscriptionWindowsError] = useState<string>()
  const [isLoaded, setIsLoaded] = useState(false)
  const [loadError, setLoadError] = useState<Error | null>(null)
  // Live model lists keyed by `${cli}:${credentialId}`, populated on a manual
  // refresh and cleared whenever a credential changes (the list is account-aware).
  const [liveModelsCache, setLiveModelsCache] = useState<Record<string, ModelInfo[]>>({})
  // Bumped on every credential mutation so an in-flight live fetch started
  // against the prior credential state can't restore a just-cleared entry.
  const cacheGenerationRef = useRef(0)
  const invalidateLiveModelsCache = useCallback(() => {
    cacheGenerationRef.current += 1
    setLiveModelsCache({})
  }, [])

  // Refreshes overlap (a sign-in finishing and its status broadcast arrive
  // together); only the newest may land, or an older read puts a cleared
  // "Needs re-auth" back.
  const refreshSeqRef = useRef(0)
  const windowsSeqRef = useRef(0)
  const refreshWindows = useCallback(async () => {
    const seq = ++windowsSeqRef.current
    const windows = await listCliAgentSubscriptionWindows({ throwOnError: true }).catch(
      () => undefined,
    )
    if (seq !== windowsSeqRef.current) return
    setSubscriptionWindows(windows?.data ?? [])
    setSubscriptionWindowsError(windows ? undefined : 'Could not load plan windows.')
  }, [])
  const rereadWindows = useMemo(() => createCoalescedRefresh(refreshWindows), [refreshWindows])
  const refresh = useCallback(async () => {
    const seq = ++refreshSeqRef.current
    // Plan windows are advisory: neither credential readiness nor mutations wait for them.
    void refreshWindows()

    try {
      const [{ data: cacheList }, { data: state }] = await Promise.all([
        listCliAuthCaches({ throwOnError: true }),
        getActiveCliState({ throwOnError: true }),
      ])
      if (seq !== refreshSeqRef.current) return
      for (const entry of cacheList) serverPlanRef.current.set(entry.id, entry.plan)
      setCaches((shown) =>
        cacheList.map((entry) =>
          pendingPlanSavesRef.current.get(entry.id)?.size
            ? withCliPlan(entry, shown.find((s) => s.id === entry.id)?.plan)
            : entry,
        ),
      )
      setActiveState(state)
      setLoadError(null)
    } catch (err) {
      if (seq !== refreshSeqRef.current) return
      setLoadError(err instanceof Error ? err : new Error(String(err)))
    } finally {
      if (seq === refreshSeqRef.current) setIsLoaded(true)
    }
  }, [refreshWindows])

  const [cliLoginChecks, setCliLoginChecks] = useState<Readonly<Record<string, CliLoginCheck>>>({})
  const cliLoginChecksRef = useRef(cliLoginChecks)
  const changeCliLoginChecks = useCallback((change: CliLoginCheckChange) => {
    const next = cliLoginChecksAfter(cliLoginChecksRef.current, change)
    if (next === cliLoginChecksRef.current) return
    cliLoginChecksRef.current = next
    setCliLoginChecks(next)
  }, [])
  const planReadWaitsRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const planReadPressesRef = useRef(new Map<string, number>())
  const stopPlanReadWait = useCallback((credentialId: string) => {
    const wait = planReadWaitsRef.current.get(credentialId)
    if (wait === undefined) return
    clearTimeout(wait)
    planReadWaitsRef.current.delete(credentialId)
  }, [])
  useEffect(() => {
    const waits = planReadWaitsRef.current
    return () => {
      for (const wait of waits.values()) clearTimeout(wait)
      waits.clear()
    }
  }, [])

  // A status change broadcast while the socket was down is lost: read again on reconnect.
  useOnWsReopen(() => {
    for (const wait of planReadWaitsRef.current.values()) clearTimeout(wait)
    planReadWaitsRef.current.clear()
    changeCliLoginChecks({ kind: 'reconnected' })
    void refresh()
  })

  useEffect(() => {
    if (!token) return
    void refresh()
  }, [token, refresh])

  // A CLI credential's auth health changed server-side (a run/inference just failed auth → stale, or a
  // re-login cleared it). Refresh the caches so the model chip's re-auth badge appears/clears at once —
  // this is what makes a broken CLI login visible immediately, without a page reload.
  useEffect(() => ws.on(CLI_AUTH_STATUS_EVENT, () => void refresh()), [ws, refresh])
  useEffect(
    () =>
      ws.on<CliPlanUsageReadEvent | undefined>(CLI_PLAN_USAGE_READ_EVENT, (event) => {
        if (typeof event?.credentialId !== 'string') return
        stopPlanReadWait(event.credentialId)
        changeCliLoginChecks({ kind: 'plan-read', event })
        void rereadWindows()
      }),
    [ws, changeCliLoginChecks, rereadWindows, stopPlanReadWait],
  )
  useEffect(
    () => ws.on(CLI_SUBSCRIPTION_WINDOWS_CHANGED_EVENT, () => void rereadWindows()),
    [ws, rereadWindows],
  )
  useUsageChangeBroadcasts(USAGE_CLI_BROADCASTS)

  const createCache = useCallback(
    async (input: CliAuthCacheCreateInput) => {
      const { data } = await createCliAuthCache({ body: input, throwOnError: true })
      invalidateLiveModelsCache()
      await refresh()
      return data
    },
    [refresh, invalidateLiveModelsCache],
  )

  const updateCache = useCallback(
    async (id: string, patch: Partial<CliAuthCacheCreateInput>) => {
      const { data } = await updateCliAuthCache({ path: { id }, body: patch, throwOnError: true })
      invalidateLiveModelsCache()
      await refresh()
      return data
    },
    [refresh, invalidateLiveModelsCache],
  )

  const savePlan = useCallback(
    async (id: string, plan: CliPlan | undefined, body: UpdateCliAuthCacheData['body']) => {
      const showPlan = (next: CliPlan | undefined) =>
        setCaches((list) =>
          list.map((entry) => (entry.id === id ? withCliPlan(entry, next) : entry)),
        )
      const seq = ++planSaveSeqRef.current
      const pending = pendingPlanSavesRef.current.get(id) ?? new Map<number, CliPlan | undefined>()
      pendingPlanSavesRef.current.set(id, pending)
      if (!serverPlanRef.current.has(id)) {
        serverPlanRef.current.set(id, cachesRef.current.find((entry) => entry.id === id)?.plan)
      }
      pending.set(seq, plan)
      showPlan(plan)
      const settle = () => {
        pending.delete(seq)
        const newestPending = Math.max(0, ...pending.keys())
        if (newestPending < seq) {
          const newestSaved = newestSavedPlanRef.current.get(id) ?? 0
          showPlan(
            newestPending > newestSaved
              ? pending.get(newestPending)
              : serverPlanRef.current.get(id),
          )
        }
        if (pending.size === 0) void refresh()
      }
      try {
        await updateCliAuthCache({ path: { id }, body, throwOnError: true })
      } catch (err) {
        settle()
        throw err
      }
      if (seq > (newestSavedPlanRef.current.get(id) ?? 0)) {
        newestSavedPlanRef.current.set(id, seq)
        serverPlanRef.current.set(id, plan)
      }
      settle()
      announceUsageChange()
    },
    [refresh],
  )

  const setCachePlan = useCallback(
    (id: string, plan: CliPlan | undefined) => savePlan(id, plan, { plan: plan ?? null }),
    [savePlan],
  )

  const coverCachePlanFrom = useCallback(
    async (id: string, day: string, movesCurrent: boolean) => {
      const before = cachesRef.current.find((entry) => entry.id === id)?.plan?.coveredFrom
      const showCovered = (from: string | undefined, only?: string) =>
        setCaches((list) =>
          list.map((entry) =>
            entry.id === id && entry.plan && (only === undefined || entry.plan.coveredFrom === only)
              ? withCliPlan(entry, withCoveredFrom(entry.plan, from))
              : entry,
          ),
        )
      if (movesCurrent) showCovered(day)
      try {
        await updateCliAuthCache({ path: { id }, body: { coverFrom: day }, throwOnError: true })
      } catch (err) {
        if (movesCurrent) showCovered(before, day)
        throw err
      }
      const server = serverPlanRef.current.get(id)
      if (movesCurrent && server) serverPlanRef.current.set(id, withCoveredFrom(server, day))
      if (!pendingPlanSavesRef.current.get(id)?.size) void refresh()
      announceUsageChange()
    },
    [refresh],
  )

  const deleteCache = useCallback(
    async (id: string) => {
      await deleteCliAuthCache({ path: { id }, throwOnError: true })
      invalidateLiveModelsCache()
      await refresh()
    },
    [refresh, invalidateLiveModelsCache],
  )

  const setActiveCli = useCallback(
    async (cli: string, credentialId: string) => {
      await apiSetActiveCli({ body: { cli: cli as CliTool, credentialId }, throwOnError: true })
      await refresh()
    },
    [refresh],
  )

  const setCliEnabled = useCallback(
    async (cli: string, enabled: boolean) => {
      await apiSetCliEnabled({ body: { cli: cli as CliTool, enabled }, throwOnError: true })
      await refresh()
    },
    [refresh],
  )

  const setCliDefaultModel = useCallback(
    async (cli: string, model: string | undefined) => {
      await apiSetCliDefaultModel({
        body: { cli: cli as CliTool, model: model ?? null },
        throwOnError: true,
      })
      await refresh()
    },
    [refresh],
  )

  const setCliEffort = useCallback(
    async (cli: string, effort: string | undefined) => {
      await apiSetCliEffort({
        body: { cli: cli as CliTool, effort: effort ?? null },
        throwOnError: true,
      })
      await refresh()
    },
    [refresh],
  )

  const setCliModelEffort = useCallback(
    async (cli: string, model: string, effort: string | undefined) => {
      await apiSetCliModelEffort({
        body: { cli: cli as CliTool, model, effort: effort ?? null },
        throwOnError: true,
      })
      await refresh()
    },
    [refresh],
  )

  const probeModels = useCallback(async (cli: CliTool): Promise<CliProbeResult> => {
    const { data } = await listCliAgentModels({ query: { cli }, throwOnError: true })
    return { models: data.models, efforts: data.efforts }
  }, [])

  const probeModelsLive = useCallback(
    async (cli: CliTool, credentialId: string): Promise<CliLiveModelsResult> => {
      const gen = cacheGenerationRef.current
      const { data } = await liveCliAgentModels({ body: { cli, credentialId }, throwOnError: true })
      // Drop the result if a credential mutation invalidated the cache while
      // this fetch was in flight — it was resolved against stale auth state.
      if (data.ok && cacheGenerationRef.current === gen) {
        setLiveModelsCache((prev) => ({ ...prev, [`${cli}:${credentialId}`]: data.models }))
      }
      return data as CliLiveModelsResult
    },
    [],
  )

  const cachedLiveModels = useCallback(
    (cli: CliTool, credentialId: string): ModelInfo[] | undefined => {
      // Never serve an account-aware list for a credential that no longer exists.
      if (!caches.some((c) => c.id === credentialId)) return undefined
      return liveModelsCache[`${cli}:${credentialId}`]
    },
    [liveModelsCache, caches],
  )

  const probeLive = useCallback(async (cli: CliTool, credentialId: string) => {
    const { data } = await liveCliAgentProbe({ body: { cli, credentialId }, throwOnError: true })
    return data as CliLiveProbeResult
  }, [])

  const [capabilityScorecards, setCapabilityScorecards] = useState<RunCliCapabilityCheckResponse[]>(
    [],
  )

  useEffect(() => {
    if (!token) return
    let cancelled = false
    void listCliCapabilityScorecards({ throwOnError: false }).then(({ data }) => {
      if (!cancelled && Array.isArray(data)) setCapabilityScorecards(data)
    })
    return () => {
      cancelled = true
    }
  }, [token])

  const probeCapability = useCallback(
    async (cli: CliTool, credentialId: string, modelId?: string) => {
      const { data } = await runCliCapabilityCheck({
        body: { cli, credentialId, ...(modelId ? { modelId } : {}) },
        throwOnError: true,
      })
      const card = data as RunCliCapabilityCheckResponse
      setCapabilityScorecards((prev) => [
        card,
        ...prev.filter((c) => !(c.cli === card.cli && c.modelId === card.modelId)),
      ])
      return card
    },
    [],
  )

  const checkAuth = useCallback(
    async (credentialId: string): Promise<CheckCliAuthStatusResponse> => {
      const { data } = await checkCliAuthStatus({ body: { credentialId }, throwOnError: true })
      // The probe persisted the status on the credential — reload so the chip +
      // settings badge reflect it immediately.
      await refresh()
      return data
    },
    [refresh],
  )

  const checkCliLogin = useCallback(
    (credentialId: string) => {
      if (cliLoginCheckBusy(cliLoginChecksRef.current[credentialId])) return
      const press = (planReadPressesRef.current.get(credentialId) ?? 0) + 1
      planReadPressesRef.current.set(credentialId, press)
      changeCliLoginChecks({ kind: 'pressed', credentialId })
      stopPlanReadWait(credentialId)
      planReadWaitsRef.current.set(
        credentialId,
        setTimeout(() => {
          planReadWaitsRef.current.delete(credentialId)
          changeCliLoginChecks({ kind: 'plan-read-overdue', credentialId })
          void rereadWindows()
        }, CLI_PLAN_READ_WAIT_MS),
      )
      void checkAuth(credentialId)
        .catch(() => undefined)
        .finally(() => changeCliLoginChecks({ kind: 'sign-in-checked', credentialId }))
      void readCliPlanUsage({ body: { credentialId }, throwOnError: true }).catch(
        (err: unknown) => {
          if (planReadPressesRef.current.get(credentialId) !== press) return
          stopPlanReadWait(credentialId)
          changeCliLoginChecks({
            kind: 'plan-read-refused',
            credentialId,
            message: extractErrorMessage(err, CLI_LOGIN_CHECK_TEXT.planReadRefused),
          })
        },
      )
    },
    [changeCliLoginChecks, checkAuth, rereadWindows, stopPlanReadWait],
  )

  const cachesByCli = useMemo(() => groupCachesByCli(caches), [caches])
  const enabledClis = useMemo(() => deriveEnabledClis(activeState), [activeState])

  const [cliImageVersions, setCliImageVersions] = useState<CliImageVersion[]>([])
  const [cliImageDocker, setCliImageDocker] = useState<'ok' | 'missing'>('ok')
  const [cliImageBuildOutput, setCliImageBuildOutput] = useState<Record<string, string>>({})
  const [cliImagesLoading, setCliImagesLoading] = useState(true)
  const upstreamCheckedRef = useRef(false)

  const cliImageVersionsRef = useRef(cliImageVersions)
  const imagesReloadSeqRef = useRef(0)
  const imagesReloadAppliedRef = useRef(0)
  const imagesReloadInFlightRef = useRef<Promise<ListCliImageVersionsResponse | undefined> | null>(
    null,
  )
  const imagesReloadQueuedRef = useRef(false)

  const applyCliImageList = useCallback((data: ListCliImageVersionsResponse, seq: number) => {
    if (seq < imagesReloadAppliedRef.current) return
    imagesReloadAppliedRef.current = seq
    setCliImageVersions((held) => {
      const next = mergeCliImageReload(held, data.images)
      cliImageVersionsRef.current = next
      return next
    })
    setCliImageDocker(data.docker)
  }, [])

  const refreshCliImages = useCallback(async () => {
    if (imagesReloadInFlightRef.current) {
      imagesReloadQueuedRef.current = true
      return imagesReloadInFlightRef.current
    }
    const run = (async () => {
      const seq = ++imagesReloadSeqRef.current
      const answered = await listCliImageVersions({ throwOnError: false })
      const data = answered?.data
      if (!data) return undefined
      applyCliImageList(data, seq)
      return data
    })()
    imagesReloadInFlightRef.current = run
    try {
      return await run
    } finally {
      if (imagesReloadInFlightRef.current === run) imagesReloadInFlightRef.current = null
      if (imagesReloadQueuedRef.current) {
        imagesReloadQueuedRef.current = false
        void refreshCliImages()
      }
    }
  }, [applyCliImageList])

  const checkCliImages = useCallback(
    async (cli?: CliTool) => {
      while (imagesReloadInFlightRef.current) {
        await imagesReloadInFlightRef.current
      }
      const run = (async () => {
        const seq = ++imagesReloadSeqRef.current
        const answered = await checkCliImageUpdates({
          body: cli ? { cli } : {},
          throwOnError: false,
        })
        const data = answered?.data
        if (!data) return undefined
        applyCliImageList(data, seq)
        return data
      })()
      imagesReloadInFlightRef.current = run
      try {
        await run
      } finally {
        if (imagesReloadInFlightRef.current === run) imagesReloadInFlightRef.current = null
        if (imagesReloadQueuedRef.current) {
          imagesReloadQueuedRef.current = false
          void refreshCliImages()
        }
      }
    },
    [applyCliImageList, refreshCliImages],
  )

  // Signed out there is no backend to answer: a page drawn without one (the showcase) would get its
  // own HTML back as the image list.
  useEffect(() => {
    if (!token) return
    let cancelled = false
    void (async () => {
      let data: Awaited<ReturnType<typeof refreshCliImages>>
      try {
        data = await refreshCliImages()
      } finally {
        if (!cancelled) setCliImagesLoading(false)
      }
      if (cancelled || !data || data.docker !== 'ok' || upstreamCheckedRef.current) return
      const stale = data.images.some(
        (row) =>
          !row.latestCheckedAt ||
          Date.now() - Date.parse(row.latestCheckedAt) > CLI_IMAGE_UPSTREAM_TTL_MS,
      )
      if (!stale) return
      upstreamCheckedRef.current = true
      await checkCliImages()
    })()
    return () => {
      cancelled = true
    }
  }, [token, refreshCliImages, checkCliImages])

  // While any image is building, poll — a silent build (e.g. codex's npm install emits nothing early)
  // produces no `cli:image-update` chunks, so without this the chip never leaves its pre-build state.
  // Depend on whether a build is running, not on the row list, so a phase or chunk does not reset the timer.
  const cliImageBuilding = cliImageVersions.some((row) => row.state === 'updating')
  useEffect(() => {
    if (!cliImageBuilding) return
    const id = setInterval(() => void refreshCliImages(), 3000)
    return () => clearInterval(id)
  }, [cliImageBuilding, refreshCliImages])

  useEffect(() => {
    cliImageVersionsRef.current = cliImageVersions
  }, [cliImageVersions])

  const startCliImageBuild = useCallback(async (cli: CliTool, version?: string) => {
    const previous = cliImageVersionsRef.current.find((row) => row.cli === cli)
    const startedAt = new Date().toISOString()
    // Flip the row in the same turn as the click, before the start request is sent.
    if (previous) {
      const optimistic = cliImageVersionsRef.current.map((row) =>
        row.cli === cli ? optimisticCliImageBuild(row, startedAt, version) : row,
      )
      cliImageVersionsRef.current = optimistic
      setCliImageVersions(optimistic)
    }
    try {
      const { data } = await startCliImageUpdate({
        body: { cli, ...(version ? { version } : {}) },
        throwOnError: true,
      })
      const updateId = (data as { updateId: string }).updateId
      setCliImageVersions((prev) => {
        const next = prev.map((row) =>
          row.cli === cli && row.update?.status === 'building'
            ? { ...row, state: 'updating' as const, update: { ...row.update, updateId } }
            : row,
        )
        cliImageVersionsRef.current = next
        return next
      })
      setCliImageBuildOutput((prev) => {
        const pendingId = previous ? pendingCliImageUpdateId(cli) : undefined
        if (!pendingId || prev[pendingId] === undefined) return prev
        const { [pendingId]: pendingOutput, ...rest } = prev
        return { ...rest, [updateId]: (rest[updateId] ?? '') + pendingOutput }
      })
      return updateId
    } catch (err) {
      if (previous) {
        setCliImageVersions((prev) => {
          const next = prev.map((row) => (row.cli === cli ? previous : row))
          cliImageVersionsRef.current = next
          return next
        })
      }
      throw err
    }
  }, [])

  useEffect(
    () =>
      ws.on<CliImageUpdateEvent>('cli:image-update', (data) => {
        if (!data) return
        if (data.type === 'chunk') {
          setCliImageBuildOutput((prev) => ({
            ...prev,
            [data.updateId]: (prev[data.updateId] ?? '') + data.event.chunk,
          }))
        }
        const applied = applyCliImageUpdateEvent(
          cliImageVersionsRef.current,
          data,
          new Date().toISOString(),
        )
        if (!applied.known) {
          void refreshCliImages()
          return
        }
        cliImageVersionsRef.current = applied.rows
        setCliImageVersions(applied.rows)
      }),
    [ws, refreshCliImages],
  )

  const value = useMemo<CliConfigsContextValue>(
    () => ({
      isLoaded,
      loadError,
      caches,
      cachesByCli,
      subscriptionWindows,
      subscriptionWindowsError,
      activeState,
      activeCli: activeState.activeCli ?? null,
      activeCliCredentialId: activeState.activeCliCredentialId ?? null,
      enabledClis,
      defaultModel: activeState.defaultModel ?? {},
      effort: activeState.effort ?? {},
      modelEffort: activeState.modelEffort ?? {},
      createCache,
      updateCache,
      deleteCache,
      setCachePlan,
      coverCachePlanFrom,
      setActiveCli,
      setCliEnabled,
      setCliDefaultModel,
      setCliEffort,
      setCliModelEffort,
      probeModels,
      probeModelsLive,
      cachedLiveModels,
      probeLive,
      probeCapability,
      cliImageVersions,
      cliImageDocker,
      checkCliImages,
      startCliImageBuild,
      cliImageBuildOutput,
      cliImagesLoading,
      capabilityScorecards,
      checkAuth,
      cliLoginChecks,
      checkCliLogin,
      refresh,
    }),
    [
      isLoaded,
      loadError,
      caches,
      cachesByCli,
      subscriptionWindows,
      subscriptionWindowsError,
      activeState,
      enabledClis,
      createCache,
      updateCache,
      deleteCache,
      setCachePlan,
      coverCachePlanFrom,
      setActiveCli,
      setCliEnabled,
      setCliDefaultModel,
      setCliEffort,
      setCliModelEffort,
      probeModels,
      probeModelsLive,
      cachedLiveModels,
      probeLive,
      probeCapability,
      cliImageVersions,
      cliImageDocker,
      checkCliImages,
      startCliImageBuild,
      cliImageBuildOutput,
      cliImagesLoading,
      capabilityScorecards,
      checkAuth,
      cliLoginChecks,
      checkCliLogin,
      refresh,
    ],
  )

  return <CliConfigsContext.Provider value={value}>{children}</CliConfigsContext.Provider>
}

export function useCliConfigs(): CliConfigsContextValue {
  const ctx = useContext(CliConfigsContext)
  if (!ctx) throw new Error('useCliConfigs must be used within CliConfigsProvider')
  return ctx
}
