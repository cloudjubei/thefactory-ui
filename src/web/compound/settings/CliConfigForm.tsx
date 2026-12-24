import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { visibleCliModelsForAuth } from 'thefactory-tools/utils'

import { extractErrorMessage } from '../../../headless/api'
import type {
  RedactedCliAuthCacheEntry,
  CliReasoningEffort,
  CliTool,
  ModelInfo,
} from '../../../headless/api'
import { CliImageBuildProgress } from './CliImageBuildProgress'
import { CliCapabilityCardPanel } from './CliCapabilityCardPanel'
import { CliAgentCardHeader } from './CliAgentCardHeader'
import { CliLoginLine } from './CliLoginLine'
import PlanWindowChip from '../chips/PlanWindowChip'
import { planWindowChip, subscriptionPlanUsage } from '../../../headless/utils/planWindowUsage'
import { usePlanWindowClock } from '../../../headless/hooks/usePlanWindowClock'
import { useCliConfigs } from '../../../headless'
import type { CliLiveProbeResult, RunCliCapabilityCheckResponse } from '../../../headless'
import { cliCapabilityCardView } from '../../../headless/utils/cliCapabilityCard'
import { CLI_CAPABILITY_BATTERY_HINT } from '../../../headless/utils/cliCapabilityCardConstants'
import {
  cliImageBuildAction,
  cliImageBuildFailure,
  cliImageBuildSuccess,
  cliImagesNeedCheck,
  newlyBuildingImageIds,
} from '../../../headless/utils/cliImageView'
import { useCliAgentCardsOpen } from '../../../headless/hooks/useCliAgentCardsOpen'
import { CLI_AGENT_CARD_TEXT } from '../../../headless/utils/cliAgentCardConstants'
import {
  cliAgentCardNotice,
  cliAgentName,
  cliImageStartErrorsLeft,
  cliLoginLineView,
} from '../../../headless/utils/cliAgentCardUtils'
import { useCliSignIn } from '../../../headless/hooks/useCliSignIn'
import { useUsageView } from '../../../headless/hooks/useUsageView'
import { cliPlanSinceOf, cliPlanUsedThisMonth } from '../../../headless/utils/cliPlan'
import { useUncoveredSignIns } from '../../../headless/hooks/useUncoveredSignIns'
import { providerBillingLine } from '../../../headless/utils/providerBilling'
import { CLI_PLAN_TEXT } from '../../../headless/utils/cliPlanConstants'
import { USAGE_DEFAULT_RANGE } from '../../../headless/utils/usagePageConstants'
import { CliPlanPanel, CliPlanSummary } from './CliPlanPanel'
import { CLI_SIGN_IN_TEXT } from '../../../headless/utils/cliSignInConstants'
import { CLI_LOGIN_CHECK_TEXT } from '../../../headless/utils/cliLoginCheckConstants'
import { cliLoginCheckBusy } from '../../../headless/utils/cliLoginCheckUtils'
import { cliModelEffortRows, effortLevelLabel } from '../../../headless/utils/modelEffort'
import {
  CLI_MODEL_DEFAULT_EFFORT_HINT,
  CLI_MODEL_DEFAULT_EFFORT_LABEL,
  EFFORT_DEFAULT_LABEL,
} from '../../../headless/utils/modelEffortConstants'
import { Alert, Button, ConfirmDialog, NativeSelect, Spinner } from '../..'
import LinkedText from '../LinkedText'
import { IconCheck, IconDelete, IconPlay } from '../../icons'

/** The cards' list; when it is narrow, every button and field in it is a touch target. */
const LIST =
  'flex flex-col gap-6 @max-md:[&_.btn]:min-h-11! @max-md:[&_.btn-icon]:w-11! @max-md:[&_select]:h-11! @max-md:[&_input]:h-11!'

type ModelsProbeState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; models: ModelInfo[]; efforts: CliReasoningEffort[] }
  | { kind: 'error'; message: string }

type CapabilityState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'result'; card: RunCliCapabilityCheckResponse }
  | { kind: 'error'; message: string }

type LiveProbeState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'result'; result: CliLiveProbeResult }
  | { kind: 'error'; message: string }

type LiveModelsProbeState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }

/**
 * Settings → CLI agents credential LIST: one card per CLI, collapsed to its
 * header and a short line per login until it is opened. An open card lets the user pick the default credential per CLI, toggle
 * whether a CLI is offered in the chip, probe a CLI for its models or a live
 * sandbox round-trip, and delete credentials. Adding a credential is a separate
 * modal flow ({@link CliAddCredentialForm}). Consumes `useCliConfigs()`.
 */
export function CliConfigForm({
  planWindowNow: fixedPlanWindowNow,
  today: fixedToday,
  buildNow,
  onOpenProviderBilling,
}: {
  /** Epoch ms plan windows are read against; the clock's when left out, read again as each resets. */
  planWindowNow?: number
  /** `YYYY-MM-DD`, UTC: the day plan days are read and worded against; the clock's when left out. */
  today?: string
  /** Epoch ms a running image build's time is read against; the clock's when left out. */
  buildNow?: number
  /** Opens Usage at its Provider billing block, from a sign-in's "Usage from" line. */
  onOpenProviderBilling?: () => void
} = {}) {
  const {
    isLoaded,
    loadError,
    cachesByCli,
    subscriptionWindows = [],
    subscriptionWindowsError,
    activeCliCredentialId,
    enabledClis,
    defaultModel,
    effort,
    modelEffort,
    setActiveCli,
    setCliEnabled,
    setCliDefaultModel,
    setCliEffort,
    setCliModelEffort,
    deleteCache,
    setCachePlan,
    probeModels,
    probeModelsLive,
    cachedLiveModels,
    probeLive,
    probeCapability,
    capabilityScorecards,
    cliImageVersions,
    cliImageDocker,
    cliImagesLoading,
    cliImageBuildOutput,
    checkCliImages,
    startCliImageBuild,
    cliLoginChecks,
    checkCliLogin,
    coverCachePlanFrom,
  } = useCliConfigs()

  const [modelsProbe, setModelsProbe] = useState<Record<string, ModelsProbeState>>({})
  const [liveModelsProbe, setLiveModelsProbe] = useState<Record<string, LiveModelsProbeState>>({})
  const [liveProbe, setLiveProbe] = useState<Record<string, LiveProbeState>>({})
  const [capability, setCapability] = useState<Record<string, CapabilityState>>({})
  const [imageBuildError, setImageBuildError] = useState<Readonly<Record<string, string>>>({})
  const [imageBuildStarting, setImageBuildStarting] = useState<Record<string, boolean>>({})
  const [watchedImageBuilds, setWatchedImageBuilds] = useState<ReadonlySet<string>>(new Set())
  const [pendingDelete, setPendingDelete] = useState<RedactedCliAuthCacheEntry | null>(null)
  const [deleting, setDeleting] = useState(false)
  // Signing a stored login in again, in place: the credential last pressed for, for its row's notice.
  const reauth = useCliSignIn()
  const usage = useUsageView('all', USAGE_DEFAULT_RANGE)
  const { bySignIn: uncovered, cover } = useUncoveredSignIns()
  const today = fixedToday ?? new Date().toISOString().slice(0, 10)
  const planWindowNow = usePlanWindowClock(
    subscriptionWindows.flatMap(
      (row) => subscriptionPlanUsage(row.cli, row.subscription)?.windows ?? [],
    ),
    fixedPlanWindowNow,
  )
  const billingRows = usage.view?.providerBilling
  const [planError, setPlanError] = useState<Record<string, string>>({})
  const coverFrom = (credentialId: string, day: string, since: string | undefined) => {
    setPlanError(({ [credentialId]: _cleared, ...rest }) => rest)
    const current = since !== undefined && uncovered[credentialId]?.beforeDay === since
    cover(credentialId, () => coverCachePlanFrom(credentialId, day, current)).catch(
      (err: unknown) =>
        setPlanError((prev) => ({
          ...prev,
          [credentialId]: extractErrorMessage(err, CLI_PLAN_TEXT.saveFailed),
        })),
    )
  }
  const savePlan = (credentialId: string, plan: Parameters<typeof setCachePlan>[1]) => {
    setPlanError(({ [credentialId]: _cleared, ...rest }) => rest)
    setCachePlan(credentialId, plan).catch((err: unknown) =>
      setPlanError((prev) => ({
        ...prev,
        [credentialId]: extractErrorMessage(err, CLI_PLAN_TEXT.saveFailed),
      })),
    )
  }
  const cards = useCliAgentCardsOpen()
  const bodyIds = useId()
  const [reauthPressed, setReauthPressed] = useState<string | null>(null)

  const startReauth = (cli: CliTool, cache: RedactedCliAuthCacheEntry) => {
    setReauthPressed(cache.id)
    reauth.start({ cli, label: cache.name, credentialId: cache.id })
  }

  const cliGroups = useMemo(
    () => Object.entries(cachesByCli).sort(([a], [b]) => a.localeCompare(b)),
    [cachesByCli],
  )

  const runModelsProbe = async (cli: CliTool) => {
    setModelsProbe((prev) => ({ ...prev, [cli]: { kind: 'loading' } }))
    try {
      const { models, efforts } = await probeModels(cli)
      setModelsProbe((prev) => ({ ...prev, [cli]: { kind: 'ok', models, efforts } }))
    } catch (err) {
      setModelsProbe((prev) => ({
        ...prev,
        [cli]: {
          kind: 'error',
          message: extractErrorMessage(err, 'Could not list models for this CLI.'),
        },
      }))
    }
  }

  const cliKeys = useMemo(() => cliGroups.map(([cli]) => cli).join(','), [cliGroups])
  useEffect(() => {
    if (!cliKeys) return
    for (const cli of cliKeys.split(',')) void runModelsProbe(cli as CliTool)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cliKeys])

  // Check upstream CLI versions when this view opens, so a fresh "update available"
  // is shown without waiting for the app-level provider's initial check. Respects the
  // 6h staleness window the check already persists, so re-opening does not hammer the registry.
  const checkedOnOpenRef = useRef(false)
  useEffect(() => {
    if (cliImagesLoading || checkedOnOpenRef.current) return
    checkedOnOpenRef.current = true
    if (cliImageDocker !== 'ok') return
    if (cliImagesNeedCheck(cliImageVersions, Date.now())) void checkCliImages()
  }, [cliImagesLoading, cliImageDocker, cliImageVersions, checkCliImages])

  // Builds seen in progress in this view, so a success is confirmed for them and not for an old record.
  useEffect(() => {
    const building = newlyBuildingImageIds(cliImageVersions, watchedImageBuilds)
    if (building.length > 0) setWatchedImageBuilds((prev) => new Set([...prev, ...building]))
  }, [cliImageVersions, watchedImageBuilds])

  useEffect(() => {
    setImageBuildError((prev) => cliImageStartErrorsLeft(prev, cliImageVersions))
  }, [cliImageVersions, imageBuildError])

  const startImageBuild = (cli: CliTool) => {
    setImageBuildError((prev) => {
      const next = { ...prev }
      delete next[cli]
      return next
    })
    setImageBuildStarting((prev) => ({ ...prev, [cli]: true }))
    startCliImageBuild(cli)
      .catch((err: unknown) => {
        setImageBuildError((prev) => ({
          ...prev,
          [cli]: extractErrorMessage(err, CLI_AGENT_CARD_TEXT.startFailed),
        }))
      })
      .finally(() => setImageBuildStarting((prev) => ({ ...prev, [cli]: false })))
  }

  const runLiveModelsProbe = async (cli: CliTool, credentialId: string) => {
    setLiveModelsProbe((prev) => ({ ...prev, [cli]: { kind: 'loading' } }))
    try {
      const result = await probeModelsLive(cli, credentialId)
      setLiveModelsProbe((prev) => ({
        ...prev,
        [cli]: result.ok ? { kind: 'idle' } : { kind: 'error', message: result.error },
      }))
    } catch (err) {
      setLiveModelsProbe((prev) => ({
        ...prev,
        [cli]: { kind: 'error', message: extractErrorMessage(err, 'Could not fetch live models.') },
      }))
    }
  }

  const runLiveProbe = async (cli: CliTool, credentialId: string) => {
    setLiveProbe((prev) => ({ ...prev, [credentialId]: { kind: 'loading' } }))
    try {
      const result = await probeLive(cli, credentialId)
      setLiveProbe((prev) => ({ ...prev, [credentialId]: { kind: 'result', result } }))
    } catch (err) {
      setLiveProbe((prev) => ({
        ...prev,
        [credentialId]: {
          kind: 'error',
          message: extractErrorMessage(err, 'The live probe failed to run.'),
        },
      }))
    }
  }

  const runCapabilityBattery = async (cli: CliTool, credentialId: string) => {
    setCapability((prev) => ({ ...prev, [credentialId]: { kind: 'loading' } }))
    try {
      const card = await probeCapability(cli, credentialId)
      setCapability((prev) => ({ ...prev, [credentialId]: { kind: 'result', card } }))
    } catch (err) {
      setCapability((prev) => ({
        ...prev,
        [credentialId]: {
          kind: 'error',
          message: extractErrorMessage(err, 'The capability battery failed to run.'),
        },
      }))
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return
    setDeleting(true)
    try {
      await deleteCache(pendingDelete.id)
      setPendingDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center py-8">
        <Spinner label="Loading CLI agents…" />
      </div>
    )
  }

  if (loadError) {
    return <Alert>{loadError.message}</Alert>
  }

  if (cliGroups.length === 0) {
    return (
      <p className="text-sm text-(--text-secondary)">
        No CLI credentials yet. Click the + button to authorise one and use a CLI agent in chat.
      </p>
    )
  }

  return (
    <>
      <div className="@container">
        <div className={LIST}>
          {cliGroups.map(([cliKey, caches]) => {
            const cli = cliKey as CliTool
            const loginReadings = (cache: RedactedCliAuthCacheEntry) => {
              const planUsage = subscriptionPlanUsage(
                cli,
                subscriptionWindows.find((row) => row.cli === cli && row.credentialId === cache.id)
                  ?.subscription,
              )
              const billingLine = providerBillingLine(billingRows, cache.id, {}, today)
              const signInUncovered = uncovered[cache.id]
              const since = cliPlanSinceOf(cache.plan, usage.view?.plans, cache.id)
              return {
                planWindows: planUsage
                  ? planWindowChip(planUsage, planWindowNow)
                  : (subscriptionWindowsError ?? CLI_AGENT_CARD_TEXT.noPlanWindow),
                billingLine,
                since,
                planInput: {
                  cli,
                  plan: cache.plan,
                  usedThisMonthMicroUSD: cliPlanUsedThisMonth(usage.view?.plans, cache.id, today),
                  pulled: billingLine?.state === 'pulled',
                  today,
                  ...(since ? { since } : {}),
                  ...(signInUncovered ? { uncovered: signInUncovered } : {}),
                },
              }
            }
            const cliName = cliAgentName(cli)
            const open = cards.isOpen(cli)
            const bodyId = `${bodyIds}-${cli}`
            const enabled = enabledClis.includes(cli)
            const modelsState = modelsProbe[cli] ?? { kind: 'idle' }
            const liveModelsState = liveModelsProbe[cli] ?? { kind: 'idle' }
            const groupCredId =
              caches.find((c) => c.id === activeCliCredentialId)?.id ?? caches[0]?.id
            const liveModels = groupCredId ? cachedLiveModels(cli, groupCredId) : undefined
            // These are CLI auth-cache (subscription) logins, so hide API-key-only
            // models (e.g. codex's `gpt-5-codex`) from the default-model picker — a
            // subscription default that can't run would HTTP-400 every chat turn.
            const modelOptions = visibleCliModelsForAuth(
              liveModels ?? (modelsState.kind === 'ok' ? modelsState.models : []),
              'subscription',
            )
            const canRefreshLive = !!groupCredId
            const effortRows = cliModelEffortRows(modelOptions, modelEffort[cli])
            const imageVersion = cliImageVersions.find((row) => row.cli === cli)
            const isUpdating = imageVersion?.state === 'updating'
            const isStarting = imageBuildStarting[cli] === true
            const imageUpdate = imageVersion?.update
            const buildAction = cliImageBuildAction(imageVersion, {
              docker: cliImageDocker,
              starting: isStarting,
              cliName,
            })
            return (
              <div
                key={cli}
                className="flex flex-col gap-3 rounded-md border border-(--border-default) p-3"
              >
                <CliAgentCardHeader
                  cliName={cliName}
                  open={open}
                  onToggle={() => cards.toggle(cli)}
                  bodyId={bodyId}
                  version={imageVersion}
                  versionLoading={cliImagesLoading}
                  notice={cliAgentCardNotice(imageVersion, {
                    startError: imageBuildError[cli],
                    watched: watchedImageBuilds,
                  })}
                  buildAction={buildAction}
                  onBuild={() => startImageBuild(cli)}
                  enabled={enabled}
                  locked={isUpdating}
                  onToggleEnabled={() => void setCliEnabled(cli, !enabled)}
                  buildNow={buildNow}
                />

                {!open && (
                  <div className="flex flex-col gap-2 @max-md:gap-3">
                    {caches.map((cache) => {
                      const { planWindows, planInput } = loginReadings(cache)
                      return (
                        <CliLoginLine
                          key={cache.id}
                          line={cliLoginLineView(cache, {
                            loginCount: caches.length,
                            activeCredentialId: activeCliCredentialId,
                            reauth,
                            reauthPressed,
                          })}
                          planWindows={planWindows}
                          plan={planInput}
                          locked={isUpdating}
                          onReauthenticate={() => startReauth(cli, cache)}
                        />
                      )
                    })}
                  </div>
                )}

                <div
                  id={bodyId}
                  role="region"
                  aria-label={CLI_AGENT_CARD_TEXT.details(cliName)}
                  hidden={!open}
                  className={open ? 'flex flex-col gap-3' : undefined}
                >
                  {open && (
                    <>
                      {imageBuildError[cli] && (
                        <div className="rounded border border-red-500/40 bg-(--surface-muted) px-2 py-2 text-xs text-(--status-stuck-soft-fg)">
                          <LinkedText text={imageBuildError[cli]} />
                        </div>
                      )}

                      {isUpdating && imageUpdate?.status === 'building' && (
                        <CliImageBuildProgress
                          cliName={cliName}
                          update={imageUpdate}
                          output={cliImageBuildOutput[imageUpdate.updateId]}
                          now={buildNow}
                        />
                      )}

                      {imageUpdate?.status === 'succeeded' &&
                        watchedImageBuilds.has(imageUpdate.updateId) && (
                          <div className="rounded border border-green-600/40 bg-(--surface-muted) px-2 py-2 text-xs flex items-center gap-2 text-green-600">
                            <IconCheck className="w-3.5 h-3.5" />
                            <span className="font-medium">{cliImageBuildSuccess(imageUpdate)}</span>
                          </div>
                        )}

                      {imageUpdate?.status === 'failed' && (
                        <div className="rounded border border-red-500/40 bg-(--surface-muted) px-2 py-2 text-xs flex flex-col gap-2">
                          <span className="text-(--status-stuck-soft-fg) font-medium">
                            {cliImageBuildFailure(imageUpdate)}
                          </span>
                          {imageUpdate.error && (
                            <span className="text-(--status-stuck-soft-fg)">
                              <LinkedText text={imageUpdate.error} />
                            </span>
                          )}
                          {(cliImageBuildOutput[imageUpdate.updateId] ?? imageUpdate.logTail) && (
                            <pre className="m-0 max-h-32 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-(--text-secondary)">
                              {cliImageBuildOutput[imageUpdate.updateId] ?? imageUpdate.logTail}
                            </pre>
                          )}
                        </div>
                      )}

                      <div
                        className={`flex flex-col gap-3${isUpdating ? ' pointer-events-none select-none opacity-50' : ''}`}
                        aria-disabled={isUpdating}
                      >
                        {modelOptions.length > 0 && (
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-end gap-3">
                              <label className="flex flex-col gap-1 min-w-48 flex-1">
                                <span className="text-xs text-(--text-secondary)">
                                  Default model
                                </span>
                                <NativeSelect
                                  size="sm"
                                  value={defaultModel[cli] ?? ''}
                                  onChange={(e) =>
                                    void setCliDefaultModel(cli, e.target.value || undefined)
                                  }
                                >
                                  <option value="">Auto (CLI default)</option>
                                  {modelOptions.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.label ?? m.id}
                                      {m.isDefault ? ' — account default' : ''}
                                    </option>
                                  ))}
                                </NativeSelect>
                              </label>
                              {modelsState.kind === 'ok' && modelsState.efforts.length > 0 && (
                                <label className="flex flex-col gap-1 w-40">
                                  <span className="text-xs text-(--text-secondary)">
                                    Reasoning effort
                                  </span>
                                  <NativeSelect
                                    size="sm"
                                    value={effort[cli] ?? ''}
                                    onChange={(e) =>
                                      void setCliEffort(cli, e.target.value || undefined)
                                    }
                                  >
                                    <option value="">Default</option>
                                    {modelsState.efforts.map((lvl) => (
                                      <option key={lvl} value={lvl}>
                                        {lvl}
                                      </option>
                                    ))}
                                  </NativeSelect>
                                </label>
                              )}
                              {canRefreshLive && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  loading={liveModelsState.kind === 'loading'}
                                  onClick={() => void runLiveModelsProbe(cli, groupCredId)}
                                  title="Fetch the live, account-specific model list"
                                >
                                  {liveModels ? 'Refresh models' : 'Load live models'}
                                </Button>
                              )}
                            </div>
                            <p className="text-xs text-(--text-secondary)">
                              {liveModels
                                ? `Live list — ${liveModels.length} model${liveModels.length === 1 ? '' : 's'} for this account.`
                                : canRefreshLive
                                  ? 'Showing the default list. Load live models for this account.'
                                  : 'Showing the default list.'}
                            </p>
                            {liveModelsState.kind === 'loading' && cli !== 'codex' && (
                              <div className="rounded bg-(--surface-muted) px-2 py-1.5 text-xs text-(--text-secondary) flex items-center gap-2">
                                <Spinner size={14} />
                                Booting sandbox to list models — a few seconds…
                              </div>
                            )}
                            {liveModelsState.kind === 'error' && (
                              <p className="text-xs text-(--status-stuck-soft-fg)">
                                <LinkedText text={liveModelsState.message} />
                              </p>
                            )}
                            {effortRows.length > 0 && (
                              <div className="flex flex-col gap-1">
                                <span className="text-xs text-(--text-secondary)">
                                  {CLI_MODEL_DEFAULT_EFFORT_LABEL}
                                </span>
                                {effortRows.map((row) => (
                                  <label
                                    key={row.modelId}
                                    className="flex items-center justify-between gap-3"
                                  >
                                    <span className="truncate text-sm text-(--text-primary)">
                                      {row.label}
                                    </span>
                                    <NativeSelect
                                      size="sm"
                                      className="w-40"
                                      aria-label={`${row.label} ${CLI_MODEL_DEFAULT_EFFORT_LABEL}`}
                                      value={row.value ?? ''}
                                      onChange={(e) =>
                                        void setCliModelEffort(
                                          cli,
                                          row.modelId,
                                          e.target.value || undefined,
                                        )
                                      }
                                    >
                                      <option value="">{EFFORT_DEFAULT_LABEL}</option>
                                      {row.levels.map((lvl) => (
                                        <option key={lvl} value={lvl}>
                                          {effortLevelLabel(lvl)}
                                        </option>
                                      ))}
                                    </NativeSelect>
                                  </label>
                                ))}
                                <p className="text-xs text-(--text-secondary)">
                                  {CLI_MODEL_DEFAULT_EFFORT_HINT}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {caches.map((cache) => {
                          const isDefault = activeCliCredentialId === cache.id
                          const liveState = liveProbe[cache.id] ?? { kind: 'idle' }
                          const storedCard = capabilityScorecards.find((c) => c.cli === cache.cli)
                          const capState: CapabilityState =
                            capability[cache.id] ??
                            (storedCard ? { kind: 'result', card: storedCard } : { kind: 'idle' })
                          const capView =
                            capState.kind === 'result'
                              ? cliCapabilityCardView(capState.card)
                              : undefined
                          const status = cache.authStatus
                          const { planWindows, billingLine, since, planInput } =
                            loginReadings(cache)
                          const isReauthing = reauth.pending?.credentialId === cache.id
                          const reauthError = reauthPressed === cache.id ? reauth.error : undefined
                          const loginCheck = cliLoginChecks[cache.id]
                          return (
                            <div key={cache.id} className="flex flex-col gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm text-(--text-primary)">{cache.name}</span>
                                {typeof planWindows === 'string' ? (
                                  <span className="text-xs text-(--text-secondary)">
                                    {planWindows}
                                  </span>
                                ) : (
                                  <PlanWindowChip view={planWindows} />
                                )}
                                <span className="text-[11px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-(--surface-muted) text-(--text-secondary)">
                                  {cliAgentName(cache.cli)}
                                </span>
                                {status &&
                                  (status.authenticated ? (
                                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-(--surface-muted) text-(--text-secondary)">
                                      {CLI_AGENT_CARD_TEXT.authenticated}
                                    </span>
                                  ) : (
                                    <span
                                      className="text-[11px] px-1.5 py-0.5 rounded bg-red-500/10 text-(--status-stuck-soft-fg)"
                                      title={status.message ?? CLI_AGENT_CARD_TEXT.needsReauthHint}
                                    >
                                      {CLI_AGENT_CARD_TEXT.needsReauth}
                                    </span>
                                  ))}
                                <CliPlanSummary {...planInput} />
                                <div className="ml-auto flex flex-wrap items-center gap-2 whitespace-nowrap">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={isDefault ? 'success' : 'outline'}
                                    onClick={() => {
                                      if (!isDefault) void setActiveCli(cli, cache.id)
                                    }}
                                    title={isDefault ? 'Default credential' : 'Set as default'}
                                  >
                                    {isDefault && <IconCheck className="w-3.5 h-3.5 mr-1" />}
                                    {isDefault ? CLI_AGENT_CARD_TEXT.default : 'Set default'}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    loading={modelsState.kind === 'loading'}
                                    onClick={() => void runModelsProbe(cli)}
                                  >
                                    Test (models)
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    loading={liveState.kind === 'loading'}
                                    onClick={() => void runLiveProbe(cli, cache.id)}
                                  >
                                    <IconPlay className="w-3.5 h-3.5 mr-1" />
                                    Test (live)
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    loading={capState.kind === 'loading'}
                                    onClick={() => void runCapabilityBattery(cli, cache.id)}
                                    title={CLI_CAPABILITY_BATTERY_HINT}
                                  >
                                    Capability battery
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    loading={cliLoginCheckBusy(loginCheck)}
                                    onClick={() => checkCliLogin(cache.id)}
                                    title={CLI_LOGIN_CHECK_TEXT.checkNowHint}
                                  >
                                    {CLI_LOGIN_CHECK_TEXT.checkNow}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={
                                      status && !status.authenticated ? 'success' : 'outline'
                                    }
                                    loading={isReauthing && reauth.starting}
                                    onClick={() => startReauth(cli, cache)}
                                    title={CLI_AGENT_CARD_TEXT.reauthenticateHint}
                                  >
                                    {CLI_AGENT_CARD_TEXT.reauthenticate}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="danger"
                                    onClick={() => setPendingDelete(cache)}
                                    title="Delete credential"
                                    aria-label="Delete credential"
                                  >
                                    <IconDelete className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>

                              <CliPlanPanel
                                {...planInput}
                                onChange={(plan) => savePlan(cache.id, plan)}
                                error={planError[cache.id]}
                                billingLine={billingLine}
                                onOpenProviderBilling={onOpenProviderBilling}
                                onCoverFrom={(day) => coverFrom(cache.id, day, since)}
                              />

                              {loginCheck?.planNotRead && (
                                <p
                                  className={`text-xs ${loginCheck.planNotRead.tone === 'error' ? 'text-(--status-stuck-soft-fg)' : 'text-(--text-secondary)'}`}
                                >
                                  <LinkedText text={loginCheck.planNotRead.text} />
                                </p>
                              )}

                              {modelsState.kind === 'ok' && (
                                <p className="text-xs text-(--text-secondary)">
                                  {modelsState.models.length} model
                                  {modelsState.models.length === 1 ? '' : 's'}
                                  {modelsState.models.length > 0 &&
                                    `: ${modelsState.models
                                      .slice(0, 5)
                                      .map((m) => m.id)
                                      .join(', ')}${modelsState.models.length > 5 ? '…' : ''}`}
                                </p>
                              )}
                              {modelsState.kind === 'error' && (
                                <p className="text-xs text-(--status-stuck-soft-fg)">
                                  <LinkedText text={modelsState.message} />
                                </p>
                              )}

                              {liveState.kind === 'loading' && (
                                <div className="rounded bg-(--surface-muted) px-2 py-1.5 text-xs text-(--text-secondary) flex items-center gap-2">
                                  <Spinner size={14} />
                                  Booting sandbox — may take 10–30s
                                </div>
                              )}
                              {liveState.kind === 'result' &&
                                (liveState.result.ok ? (
                                  <div className="rounded bg-(--surface-muted) px-2 py-1.5 text-xs text-(--text-secondary) flex flex-col gap-1">
                                    <span className="text-(--text-primary)">
                                      OK · {liveState.result.durationMs}ms
                                    </span>
                                    {liveState.result.transcriptHead && (
                                      <pre className="m-0 max-h-32 overflow-auto whitespace-pre-wrap font-mono text-[11px]">
                                        {liveState.result.transcriptHead}
                                      </pre>
                                    )}
                                  </div>
                                ) : (
                                  <div className="rounded px-2 py-1.5 text-xs text-(--status-stuck-soft-fg) flex flex-col gap-1">
                                    <span>Failed · {liveState.result.durationMs}ms</span>
                                    <span>
                                      <LinkedText text={liveState.result.error} />
                                    </span>
                                  </div>
                                ))}
                              {liveState.kind === 'error' && (
                                <p className="text-xs text-(--status-stuck-soft-fg)">
                                  <LinkedText text={liveState.message} />
                                </p>
                              )}

                              {capState.kind === 'error' && (
                                <p className="text-xs text-(--status-stuck-soft-fg)">
                                  <LinkedText text={capState.message} />
                                </p>
                              )}

                              {capView && <CliCapabilityCardPanel view={capView} />}

                              {isReauthing && !reauth.starting && (
                                <p className="text-xs text-(--text-secondary)">
                                  {CLI_SIGN_IN_TEXT.signingIn}
                                </p>
                              )}
                              {reauthError && (
                                <p className="text-xs text-(--status-stuck-soft-fg)">
                                  <LinkedText text={reauthError} />
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete credential?"
        description={
          pendingDelete
            ? `“${pendingDelete.name}” will be removed. Chats using it will fall back to another credential.`
            : undefined
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        cancelLabel="Keep"
        destructive
      />
    </>
  )
}

export default CliConfigForm
