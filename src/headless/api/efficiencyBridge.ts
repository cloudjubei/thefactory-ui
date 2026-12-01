import {
  getEfficiencyStats,
  getEfficiencyTurns,
  listEfficiencyFindings,
  type ListEfficiencyFindingsData,
} from './generated'
import { extractErrorMessage } from './errorMessage'
import { bridgeMessageName, type BridgeRequest } from '../utils/appBridge'
import {
  EFFICIENCY_FINDING_KINDS,
  EFFICIENCY_FINDINGS_MESSAGE,
  EFFICIENCY_STATS_MESSAGE,
  EFFICIENCY_TURNS_MESSAGE,
} from '../utils/appBridgeConstants'

type EfficiencyQuery = NonNullable<ListEfficiencyFindingsData['query']>

const TEXT_FILTERS = ['projectId', 'model', 'role', 'agentRunId'] as const

const isKind = (value: unknown): value is EfficiencyQuery['kind'] =>
  (EFFICIENCY_FINDING_KINDS as readonly unknown[]).includes(value)

const recordOf = (payload: unknown): Record<string, unknown> =>
  (typeof payload === 'object' && payload !== null ? payload : {}) as Record<string, unknown>

/** The query an app sent, keeping only the fields the backend reads, each of its own kind. */
export function efficiencyQueryOf(payload: unknown): EfficiencyQuery {
  const p = recordOf(payload)
  const query: EfficiencyQuery = {}
  if (typeof p.sinceDays === 'number' && Number.isFinite(p.sinceDays)) query.sinceDays = p.sinceDays
  if (isKind(p.kind)) query.kind = p.kind
  for (const key of TEXT_FILTERS) {
    const value = p[key]
    if (typeof value === 'string' && value) query[key] = value
  }
  if (typeof p.limit === 'number' && Number.isInteger(p.limit) && p.limit > 0) query.limit = p.limit
  return query
}

/**
 * `overseer:efficiency.stats`, `overseer:efficiency.findings` and
 * `overseer:efficiency.turns`: how agent runs across every project spent their
 * tokens and time — totalled, as the findings behind the totals, or one run
 * turn by turn — for an app that shows that waste. Other messages pass through.
 */
export async function dispatchEfficiencyBridge(req: BridgeRequest): Promise<unknown> {
  const name = bridgeMessageName(req.type)
  if (
    name !== EFFICIENCY_STATS_MESSAGE &&
    name !== EFFICIENCY_FINDINGS_MESSAGE &&
    name !== EFFICIENCY_TURNS_MESSAGE
  ) {
    return undefined
  }
  if (name === EFFICIENCY_TURNS_MESSAGE) {
    const chatContextId = recordOf(req.payload).chatContextId
    if (typeof chatContextId !== 'string' || !chatContextId) {
      throw new Error('efficiency.turns needs the chatContextId of the agent run')
    }
    try {
      return (await getEfficiencyTurns({ query: { chatContextId }, throwOnError: true })).data
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Could not read the run’s turns'))
    }
  }
  const query = efficiencyQueryOf(req.payload)
  try {
    if (name === EFFICIENCY_FINDINGS_MESSAGE) {
      return (await listEfficiencyFindings({ query, throwOnError: true })).data
    }
    const { limit: _limit, ...statsQuery } = query
    return (await getEfficiencyStats({ query: statsQuery, throwOnError: true })).data
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Could not read agent-run efficiency'))
  }
}
