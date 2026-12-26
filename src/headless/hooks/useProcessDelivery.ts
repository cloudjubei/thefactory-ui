import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import {
  processLegPublishCard,
  processMergeActive,
  processMergeRows,
  processPublishView,
  processSignOffBaseRows,
} from '../utils/processDelivery'
import { PROCESS_DELIVERY_POLL_MS } from '../utils/processDeliveryConstants'
import type {
  ProcessDeliveryData,
  ProcessDeliveryTarget,
  ProcessLegPublishCard,
  ProcessMergeRow,
  ProcessPublishEdit,
  ProcessPublishView,
  ProcessSignOffBaseRow,
} from '../utils/processDeliveryTypes'
import { ProcessDeliveryStore } from './processDeliveryStore'

export type UseProcessDelivery = {
  /** What the host says of each repo; undefined until read. */
  data: ProcessDeliveryData | undefined
  /** The publish card; undefined until read. */
  publish: ProcessPublishView | undefined
  /** Each repo's merge after Accept. */
  merge: ProcessMergeRow[]
  readError: string | null
  setEdit: (projectId: string, field: keyof ProcessPublishEdit, value: string) => void
  /**
   * Publish: a run keeps the card's edits and then `answer` answers its gate
   * (the run's own resume); a group run publishes every leg. Resolves `false`
   * when refused.
   */
  publishNow: (answer?: () => Promise<boolean>) => Promise<boolean>
  /** One leg's own publish card on its group run's page; undefined when it has none to show. */
  legPublish: (projectId: string) => ProcessLegPublishCard | undefined
  /** Publish one leg of a group run on its own. Resolves `false` when refused. */
  publishLeg: (projectId: string) => Promise<boolean>
  /** Publish a run's repo once the work it was started on top of allows. Resolves `false` when refused. */
  publishWhenReady: (runId: string) => Promise<boolean>
  /** Forget the choice to publish a run's repo once it can. Resolves `false` when refused. */
  withdrawPublishWhenReady: (runId: string) => Promise<boolean>
  /** Each repo's base standing at a run's sign-off, with "Bring in <base>" while it conflicts. */
  signOffBase: ProcessSignOffBaseRow[]
  /** Bring a run's base in at its sign-off, shown on its way at once. Resolves `false` when refused. */
  resolveBase: (runId: string) => Promise<boolean>
  /** Bring in what was pushed to a run's pull request since publish, shown on its way at once. Resolves `false` when refused. */
  bringInPushed: (runId: string, parkedAt?: number) => Promise<boolean>
  /** Bringing the base in at the publish gate is on its way. */
  bringingInBase: boolean
  /** Bring the base in at the publish gate by answering it with `answer`, shown on its way at once. */
  bringInBase: (answer: () => Promise<boolean>) => Promise<boolean>
  /** Why the last action was refused. */
  actionError: string | null
}

const NO_ROWS: ProcessMergeRow[] = []
const NO_BASE_ROWS: ProcessSignOffBaseRow[] = []

/**
 * A run's or a group run's delivery — the publish card, what was published and
 * each repo's merge — read again whenever `revision` moves on and, while a
 * merge is on its way, every few seconds. Pass no target to read nothing.
 */
export function useProcessDelivery(
  target: ProcessDeliveryTarget | undefined,
  revision?: string | number,
): UseProcessDelivery {
  const { token } = useAuth()
  const { client } = useApi()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const key = target
    ? `${target.kind}:${target.kind === 'run' ? target.runId : target.groupRunId}`
    : ''
  const store = useMemo(
    () => (target ? new ProcessDeliveryStore(target, () => decidedVia.current) : undefined),
    [key],
  )
  const state = useSyncExternalStore(
    store?.subscribe ?? NO_SUBSCRIBE,
    store?.getState ?? NO_STATE,
    store?.getState ?? NO_STATE,
  )

  useEffect(() => {
    if (token && store) void store.refresh()
  }, [token, store, revision])

  const active = processMergeActive(state?.data)
  useEffect(() => {
    if (!token || !store || !active) return
    const timer = setInterval(() => void store.refresh(), PROCESS_DELIVERY_POLL_MS)
    return () => clearInterval(timer)
  }, [token, store, active])

  return useMemo(
    () => ({
      data: state?.data,
      publish: state?.data
        ? processPublishView(state.data, state.edits, {
            publishing: state.publishing,
            error: state.actionError,
          })
        : undefined,
      merge: state?.data ? processMergeRows(state.data) : NO_ROWS,
      readError: state?.readError ?? null,
      setEdit: store?.setEdit ?? NO_EDIT,
      publishNow: store?.publish ?? NO_PUBLISH,
      legPublish: (projectId: string) =>
        state
          ? processLegPublishCard(state.data, state.edits, projectId, state.legs[projectId])
          : undefined,
      publishLeg: store?.publishLeg ?? NO_PUBLISH,
      publishWhenReady: store?.publishWhenReady ?? NO_PUBLISH,
      withdrawPublishWhenReady: store?.withdrawPublishWhenReady ?? NO_PUBLISH,
      signOffBase: state?.data
        ? processSignOffBaseRows(state.data, state.resolvingBase, state.bringingInPushed)
        : NO_BASE_ROWS,
      resolveBase: store?.resolveBase ?? NO_PUBLISH,
      bringInPushed: store?.bringInPushed ?? NO_PUBLISH,
      bringingInBase: state?.bringingInBase ?? false,
      bringInBase: store?.bringInBase ?? NO_PUBLISH,
      actionError: state?.actionError ?? null,
    }),
    [state, store],
  )
}

const NO_SUBSCRIBE = () => () => undefined
const NO_STATE = () => undefined
const NO_EDIT = () => undefined
const NO_PUBLISH = async () => false
