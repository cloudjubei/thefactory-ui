import { useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { visibleCliModelsForAuth } from 'thefactory-tools/utils'

import { extractErrorMessage } from '../../../headless/api'
import type {
  RedactedCliAuthCacheEntry,
  CliReasoningEffort,
  CliTool,
  ModelInfo,
} from '../../../headless/api'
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
import { CLI_SIGN_IN_TEXT } from '../../../headless/utils/cliSignInConstants'
import { CLI_LOGIN_CHECK_TEXT } from '../../../headless/utils/cliLoginCheckConstants'
import { cliLoginCheckBusy } from '../../../headless/utils/cliLoginCheckUtils'
import { cliModelEffortRows, effortLevelLabel } from '../../../headless/utils/modelEffort'
import {
  CLI_MODEL_DEFAULT_EFFORT_HINT,
  CLI_MODEL_DEFAULT_EFFORT_LABEL,
  EFFORT_DEFAULT_LABEL,
} from '../../../headless/utils/modelEffortConstants'
import Alert from '../../primitives/Alert'
import LinkedText from '../LinkedText'
import { Button } from '../../primitives/Button'
import { ConfirmDialog } from '../../primitives/Modal'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import Spinner from '../../primitives/Spinner'
import { IconCheck } from '../../icons/IconCheck'
import { IconDelete } from '../../icons/IconDelete'
import { IconPlay } from '../../icons/IconPlay'
import { nativeLightStatus, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { CliCapabilityCardPanel } from './CliCapabilityCardPanel'
import { CliPlanPanel, CliPlanSummary } from './CliPlanPanel'
import { CliImageBuildProgress } from './CliImageBuildProgress'
import { CliAgentCardHeader } from './CliAgentCardHeader'
import { CliLoginLine } from './CliLoginLine'
import PlanWindowChip from '../chips/PlanWindowChip'
import { planWindowChip, subscriptionPlanUsage } from '../../../headless/utils/planWindowUsage'
import { usePlanWindowClock } from '../../../headless/hooks/usePlanWindowClock'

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
 * Native peer of web's `CliConfigForm` — the CLI credential LIST: one card per
 * CLI, collapsed to its header and a short line per login until it is opened.
 * An open card picks the default per CLI, toggles chip
 * availability, shows and builds each CLI's sandbox image, probes models / a
 * live sandbox round-trip / the capability battery, and deletes credentials.
 * Adding is a separate modal flow ({@link CliAddCredentialForm}).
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
  const { theme, status: statusTokens } = useNativeTheme()
  const failureColor = statusTokens.stuck.softFg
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

  const checkedOnOpenRef = useRef(false)
  useEffect(() => {
    if (cliImagesLoading || checkedOnOpenRef.current) return
    checkedOnOpenRef.current = true
    if (cliImageDocker !== 'ok') return
    if (cliImagesNeedCheck(cliImageVersions, Date.now())) void checkCliImages()
  }, [cliImagesLoading, cliImageDocker, cliImageVersions, checkCliImages])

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

  const mutedBlock = {
    borderRadius: nativeRadii[1],
    backgroundColor: theme.surface.muted,
    paddingHorizontal: nativeSpace[5],
    paddingVertical: nativeSpace[4],
  } as const

  if (!isLoaded) {
    return (
      <View
        style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: nativeSpace[10] }}
      >
        <Spinner label="Loading CLI agents…" />
      </View>
    )
  }

  if (loadError) {
    return <Alert variant="error">{loadError.message}</Alert>
  }

  if (cliGroups.length === 0) {
    return (
      <Text style={{ fontSize: 14, color: theme.text.secondary }}>
        No CLI credentials yet. Tap the + button to authorise one and use a CLI agent in chat.
      </Text>
    )
  }

  return (
    <ScrollView
      style={{ maxHeight: 560 }}
      contentContainerStyle={{ gap: nativeSpace[8], paddingBottom: nativeSpace[2] }}
      keyboardShouldPersistTaps="handled"
    >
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
        const enabled = enabledClis.includes(cli)
        const modelsState = modelsProbe[cli] ?? { kind: 'idle' }
        const liveModelsState = liveModelsProbe[cli] ?? { kind: 'idle' }
        const groupCredId = caches.find((c) => c.id === activeCliCredentialId)?.id ?? caches[0]?.id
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
        const imageUpdate = imageVersion?.update
        const imageLog = imageUpdate
          ? (cliImageBuildOutput[imageUpdate.updateId] ?? imageUpdate.logTail)
          : ''
        const buildAction = cliImageBuildAction(imageVersion, {
          docker: cliImageDocker,
          starting: imageBuildStarting[cli] === true,
          cliName,
        })
        const lockedStyle = isUpdating ? { opacity: 0.5 } : null
        return (
          <View
            key={cli}
            style={{
              gap: nativeSpace[4],
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              borderColor: theme.border.default,
              padding: nativeSpace[5],
            }}
          >
            <CliAgentCardHeader
              cliName={cliName}
              open={open}
              onToggle={() => cards.toggle(cli)}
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

            {!open ? (
              <View style={{ gap: nativeSpace[8] }}>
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
              </View>
            ) : (
              <>
                {imageBuildError[cli] ? (
                  <View
                    style={{
                      ...mutedBlock,
                      borderWidth: 1,
                      borderColor: `${nativeLightStatus.stuck.bg}66`,
                    }}
                  >
                    <LinkedText
                      text={imageBuildError[cli]}
                      style={{ fontSize: 12, color: failureColor }}
                    />
                  </View>
                ) : null}

                {isUpdating && imageUpdate?.status === 'building' ? (
                  <CliImageBuildProgress
                    cliName={cliName}
                    update={imageUpdate}
                    output={cliImageBuildOutput[imageUpdate.updateId]}
                    now={buildNow}
                  />
                ) : null}

                {imageUpdate?.status === 'succeeded' &&
                watchedImageBuilds.has(imageUpdate.updateId) ? (
                  <View
                    style={{
                      ...mutedBlock,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: nativeSpace[3],
                      borderWidth: 1,
                      borderColor: `${nativeLightStatus.done.bg}66`,
                    }}
                  >
                    <IconCheck size={14} color={nativeLightStatus.done.bg} />
                    <Text
                      style={{ fontSize: 12, fontWeight: '500', color: nativeLightStatus.done.bg }}
                    >
                      {cliImageBuildSuccess(imageUpdate)}
                    </Text>
                  </View>
                ) : null}

                {imageUpdate?.status === 'failed' ? (
                  <View
                    style={{
                      ...mutedBlock,
                      gap: nativeSpace[3],
                      borderWidth: 1,
                      borderColor: `${nativeLightStatus.stuck.bg}66`,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '500', color: failureColor }}>
                      {cliImageBuildFailure(imageUpdate)}
                    </Text>
                    {imageUpdate.error ? (
                      <LinkedText
                        text={imageUpdate.error}
                        style={{ fontSize: 12, color: failureColor }}
                      />
                    ) : null}
                    {imageLog ? (
                      <ScrollView
                        style={{ maxHeight: 128 }}
                        nestedScrollEnabled
                        keyboardShouldPersistTaps="handled"
                      >
                        <Text
                          style={{
                            fontFamily: 'Courier',
                            fontSize: 11,
                            color: theme.text.secondary,
                          }}
                        >
                          {imageLog}
                        </Text>
                      </ScrollView>
                    ) : null}
                  </View>
                ) : null}

                {modelOptions.length > 0 ? (
                  <View
                    style={[{ gap: nativeSpace[3] }, lockedStyle]}
                    pointerEvents={isUpdating ? 'none' : 'auto'}
                  >
                    <View style={{ gap: nativeSpace[1] }}>
                      <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                        Default model
                      </Text>
                      <Select
                        value={defaultModel[cli] ?? ''}
                        onValueChange={(v) => void setCliDefaultModel(cli, v || undefined)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Auto (CLI default)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Auto (CLI default)</SelectItem>
                          {modelOptions.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {`${m.label ?? m.id}${m.isDefault ? ' — account default' : ''}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </View>
                    {modelsState.kind === 'ok' && modelsState.efforts.length > 0 ? (
                      <View style={{ gap: nativeSpace[1] }}>
                        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                          Reasoning effort
                        </Text>
                        <Select
                          value={effort[cli] ?? ''}
                          onValueChange={(v) => void setCliEffort(cli, v || undefined)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Default" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">Default</SelectItem>
                            {modelsState.efforts.map((lvl) => (
                              <SelectItem key={lvl} value={lvl}>
                                {lvl}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </View>
                    ) : null}
                    {canRefreshLive ? (
                      <Button
                        size="sm"
                        style={{ minHeight: 44 }}
                        variant="outline"
                        loading={liveModelsState.kind === 'loading'}
                        onPress={() => void runLiveModelsProbe(cli, groupCredId)}
                        accessibilityLabel="Fetch the live, account-specific model list"
                      >
                        {liveModels ? 'Refresh models' : 'Load live models'}
                      </Button>
                    ) : null}
                    <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                      {liveModels
                        ? `Live list — ${liveModels.length} model${liveModels.length === 1 ? '' : 's'} for this account.`
                        : canRefreshLive
                          ? 'Showing the default list. Load live models for this account.'
                          : 'Showing the default list.'}
                    </Text>
                    {liveModelsState.kind === 'error' ? (
                      <LinkedText
                        text={liveModelsState.message}
                        style={{ fontSize: 12, color: failureColor }}
                      />
                    ) : null}
                    {effortRows.length > 0 ? (
                      <View style={{ gap: nativeSpace[2] }}>
                        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                          {CLI_MODEL_DEFAULT_EFFORT_LABEL}
                        </Text>
                        {effortRows.map((row) => (
                          <View key={row.modelId} style={{ gap: nativeSpace[1] }}>
                            <Text style={{ fontSize: 13, color: theme.text.primary }}>
                              {row.label}
                            </Text>
                            <Select
                              value={row.value ?? ''}
                              onValueChange={(v) =>
                                void setCliModelEffort(cli, row.modelId, v || undefined)
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder={EFFORT_DEFAULT_LABEL} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="">{EFFORT_DEFAULT_LABEL}</SelectItem>
                                {row.levels.map((lvl) => (
                                  <SelectItem key={lvl} value={lvl}>
                                    {effortLevelLabel(lvl)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </View>
                        ))}
                        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                          {CLI_MODEL_DEFAULT_EFFORT_HINT}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {caches.map((cache) => {
                  const isDefault = activeCliCredentialId === cache.id
                  const liveState = liveProbe[cache.id] ?? { kind: 'idle' }
                  const storedCard = capabilityScorecards.find((c) => c.cli === cache.cli)
                  const capState: CapabilityState =
                    capability[cache.id] ??
                    (storedCard ? { kind: 'result', card: storedCard } : { kind: 'idle' })
                  const capView =
                    capState.kind === 'result' ? cliCapabilityCardView(capState.card) : undefined
                  const status = cache.authStatus
                  const { planWindows, billingLine, since, planInput } = loginReadings(cache)
                  const isReauthing = reauth.pending?.credentialId === cache.id
                  const reauthError = reauthPressed === cache.id ? reauth.error : undefined
                  const loginCheck = cliLoginChecks[cache.id]
                  return (
                    <View
                      key={cache.id}
                      style={[{ gap: nativeSpace[3] }, lockedStyle]}
                      pointerEvents={isUpdating ? 'none' : 'auto'}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: nativeSpace[3],
                        }}
                      >
                        <Text style={{ fontSize: 14, color: theme.text.primary }}>
                          {cache.name}
                        </Text>
                        {typeof planWindows === 'string' ? (
                          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                            {planWindows}
                          </Text>
                        ) : (
                          <PlanWindowChip view={planWindows} />
                        )}
                        <View
                          style={{
                            borderRadius: nativeRadii[1],
                            backgroundColor: theme.surface.muted,
                            paddingHorizontal: nativeSpace[3],
                            paddingVertical: 2,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              letterSpacing: 0.5,
                              textTransform: 'uppercase',
                              color: theme.text.secondary,
                            }}
                          >
                            {cliAgentName(cache.cli)}
                          </Text>
                        </View>
                        {status ? (
                          status.authenticated ? (
                            <View
                              style={{
                                borderRadius: nativeRadii[1],
                                backgroundColor: theme.surface.muted,
                                paddingHorizontal: nativeSpace[3],
                                paddingVertical: 2,
                              }}
                            >
                              <Text style={{ fontSize: 11, color: theme.text.secondary }}>
                                {CLI_AGENT_CARD_TEXT.authenticated}
                              </Text>
                            </View>
                          ) : (
                            <View
                              style={{
                                borderRadius: nativeRadii[1],
                                backgroundColor: `${nativeLightStatus.stuck.bg}1A`,
                                paddingHorizontal: nativeSpace[3],
                                paddingVertical: 2,
                              }}
                            >
                              <Text style={{ fontSize: 11, color: failureColor }}>
                                {CLI_AGENT_CARD_TEXT.needsReauth}
                              </Text>
                            </View>
                          )
                        ) : null}
                        <CliPlanSummary {...planInput} />
                      </View>

                      <CliPlanPanel
                        {...planInput}
                        onChange={(plan) => savePlan(cache.id, plan)}
                        error={planError[cache.id]}
                        billingLine={billingLine}
                        onOpenProviderBilling={onOpenProviderBilling}
                        onCoverFrom={(day) => coverFrom(cache.id, day, since)}
                      />

                      <View
                        style={{
                          flexDirection: 'row',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: nativeSpace[3],
                        }}
                      >
                        <Button
                          size="sm"
                          style={{ minHeight: 44 }}
                          variant={isDefault ? 'success' : 'outline'}
                          onPress={() => {
                            if (!isDefault) void setActiveCli(cli, cache.id)
                          }}
                          accessibilityLabel={isDefault ? 'Default credential' : 'Set as default'}
                        >
                          {isDefault ? (
                            <IconCheck size={14} color={nativeLightStatus.done.bg} />
                          ) : null}
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '500',
                              color: isDefault ? nativeLightStatus.done.bg : theme.accent.primary,
                            }}
                          >
                            {isDefault ? CLI_AGENT_CARD_TEXT.default : 'Set default'}
                          </Text>
                        </Button>
                        <Button
                          size="sm"
                          style={{ minHeight: 44 }}
                          variant="outline"
                          loading={modelsState.kind === 'loading'}
                          onPress={() => void runModelsProbe(cli)}
                        >
                          Test (models)
                        </Button>
                        <Button
                          size="sm"
                          style={{ minHeight: 44 }}
                          variant="outline"
                          loading={liveState.kind === 'loading'}
                          onPress={() => void runLiveProbe(cli, cache.id)}
                        >
                          <IconPlay size={14} color={theme.accent.primary} />
                          <Text
                            style={{ fontSize: 13, fontWeight: '500', color: theme.accent.primary }}
                          >
                            Test (live)
                          </Text>
                        </Button>
                        <Button
                          size="sm"
                          style={{ minHeight: 44 }}
                          variant="outline"
                          loading={capState.kind === 'loading'}
                          onPress={() => void runCapabilityBattery(cli, cache.id)}
                          accessibilityLabel="Capability battery"
                          accessibilityHint={CLI_CAPABILITY_BATTERY_HINT}
                        >
                          Capability battery
                        </Button>
                        <Button
                          size="sm"
                          style={{ minHeight: 44 }}
                          variant="outline"
                          loading={cliLoginCheckBusy(loginCheck)}
                          onPress={() => checkCliLogin(cache.id)}
                          accessibilityLabel={CLI_LOGIN_CHECK_TEXT.checkNow}
                          accessibilityHint={CLI_LOGIN_CHECK_TEXT.checkNowHint}
                        >
                          {CLI_LOGIN_CHECK_TEXT.checkNow}
                        </Button>
                        <Button
                          size="sm"
                          style={{ minHeight: 44 }}
                          variant={status && !status.authenticated ? 'success' : 'outline'}
                          loading={isReauthing && reauth.starting}
                          onPress={() => startReauth(cli, cache)}
                          accessibilityLabel={CLI_AGENT_CARD_TEXT.reauthenticate}
                          accessibilityHint={CLI_AGENT_CARD_TEXT.reauthenticateHint}
                        >
                          {CLI_AGENT_CARD_TEXT.reauthenticate}
                        </Button>
                        <Button
                          size="icon"
                          style={{ width: 44, height: 44 }}
                          variant="danger"
                          onPress={() => setPendingDelete(cache)}
                          accessibilityLabel="Delete credential"
                        >
                          <IconDelete size={16} color={nativeLightStatus.stuck.bg} />
                        </Button>
                      </View>

                      {loginCheck?.planNotRead ? (
                        <LinkedText
                          text={loginCheck.planNotRead.text}
                          style={{
                            fontSize: 12,
                            color:
                              loginCheck.planNotRead.tone === 'error'
                                ? failureColor
                                : theme.text.secondary,
                          }}
                        />
                      ) : null}

                      {modelsState.kind === 'ok' ? (
                        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                          {modelsState.models.length} model
                          {modelsState.models.length === 1 ? '' : 's'}
                          {modelsState.models.length > 0
                            ? `: ${modelsState.models
                                .slice(0, 5)
                                .map((m) => m.id)
                                .join(', ')}${modelsState.models.length > 5 ? '…' : ''}`
                            : ''}
                        </Text>
                      ) : null}
                      {modelsState.kind === 'error' ? (
                        <LinkedText
                          text={modelsState.message}
                          style={{ fontSize: 12, color: failureColor }}
                        />
                      ) : null}

                      {liveState.kind === 'loading' ? (
                        <View
                          style={{
                            ...mutedBlock,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: nativeSpace[3],
                          }}
                        >
                          <Spinner size={14} />
                          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                            Booting sandbox — may take 10–30s
                          </Text>
                        </View>
                      ) : null}
                      {liveState.kind === 'result' ? (
                        liveState.result.ok ? (
                          <View style={{ ...mutedBlock, gap: nativeSpace[2] }}>
                            <Text style={{ fontSize: 12, color: theme.text.primary }}>
                              OK · {liveState.result.durationMs}ms
                            </Text>
                            {liveState.result.transcriptHead ? (
                              <ScrollView
                                style={{ maxHeight: 128 }}
                                nestedScrollEnabled
                                keyboardShouldPersistTaps="handled"
                              >
                                <Text
                                  style={{
                                    fontFamily: 'Courier',
                                    fontSize: 11,
                                    color: theme.text.primary,
                                  }}
                                >
                                  {liveState.result.transcriptHead}
                                </Text>
                              </ScrollView>
                            ) : null}
                          </View>
                        ) : (
                          <View style={{ gap: nativeSpace[2] }}>
                            <Text style={{ fontSize: 12, color: failureColor }}>
                              Failed · {liveState.result.durationMs}ms
                            </Text>
                            <LinkedText
                              text={liveState.result.error}
                              style={{ fontSize: 12, color: failureColor }}
                            />
                          </View>
                        )
                      ) : null}
                      {liveState.kind === 'error' ? (
                        <LinkedText
                          text={liveState.message}
                          style={{ fontSize: 12, color: failureColor }}
                        />
                      ) : null}

                      {capState.kind === 'error' ? (
                        <LinkedText
                          text={capState.message}
                          style={{ fontSize: 12, color: failureColor }}
                        />
                      ) : null}

                      {capView ? <CliCapabilityCardPanel view={capView} /> : null}

                      {isReauthing && !reauth.starting ? (
                        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                          {CLI_SIGN_IN_TEXT.signingIn}
                        </Text>
                      ) : null}
                      {reauthError ? (
                        <LinkedText
                          text={reauthError}
                          style={{ fontSize: 12, color: failureColor }}
                        />
                      ) : null}
                    </View>
                  )
                })}
              </>
            )}
          </View>
        )
      })}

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
    </ScrollView>
  )
}

export default CliConfigForm
