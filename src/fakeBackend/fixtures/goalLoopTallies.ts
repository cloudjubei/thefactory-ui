import type {
  GoalAgentTally,
  GoalAgentView,
  GoalLoopView,
  GoalRoundView,
  ModelSpend,
} from 'thefactory-tools/types'
import {
  FAKE_CLI_PROVIDERS,
  FAKE_GOAL_TALLY_TIME,
  FAKE_GOAL_TALLY_TOKENS,
  FAKE_GOAL_TALLY_TOOLS,
} from './goalLoopConstants'
import { fakeGoalStepsUsd, fakeGoalUsdMs } from './goalLoopSteps'

/** What an agent did of one round: what is over, and the attempt at work. */
type Part = {
  n: number
  attempts: number
  doneMs: number
  doneUsd: number
  estimatedUsd: number
  /** Absent while none of its attempts is at work. */
  running?: { ms: number; usd: number }
}

const toCents = (usd: number): number => Math.round(usd * 100) / 100
const sum = <T>(of: readonly T[], read: (one: T) => number): number =>
  of.reduce((total, one) => total + read(one), 0)

const isOfModel = (agent: GoalAgentView, { runner, cli, model }: GoalRoundView['agent']): boolean =>
  agent.runner === runner && agent.cli === cli && agent.model === model

/** What each agent of a round did of it, the present one last. */
function partsOf({ live, work }: GoalLoopView, round: GoalRoundView, now: number) {
  const { n, agent, earlier = [], costUsd, estimatedUsd = 0, steps } = round
  const before = earlier.map((share) => {
    const { costUsd: usedUsd, estimatedUsd: estimate = 0 } = share
    const part: Part = {
      ...{ n, attempts: 1, estimatedUsd: estimate },
      ...{ doneMs: fakeGoalUsdMs(usedUsd), doneUsd: usedUsd },
    }
    return { agent: share.agent, part }
  })
  const usedUsd = toCents(costUsd - sum(earlier, (share) => share.costUsd))
  const ownEstimateUsd = estimatedUsd - sum(earlier, (share) => share.estimatedUsd ?? 0)
  const isReviewed = steps.some(({ name, state }) => name === 'Review' && state === 'done')
  const own: Part = {
    ...{ n, attempts: isReviewed ? 2 : 1, estimatedUsd: ownEstimateUsd },
    ...{ doneMs: fakeGoalUsdMs(usedUsd), doneUsd: usedUsd },
  }
  if (live?.round !== n || !work) return [...before, { agent, part: own }]
  const agentSteps = work.steps.filter(
    ({ name, startedAt }) => (name === 'Build' || name === 'Review') && startedAt !== undefined,
  )
  const stepsMs = sum(agentSteps, ({ startedAt = now, endedAt = now }) => endedAt - startedAt)
  const ownMs = Math.max(0, stepsMs - sum(before, ({ part }) => part.doneMs))
  const atWork = agentSteps.find(({ state }) => state === 'now')
  const runningMs = atWork ? Math.min(ownMs, now - (atWork.startedAt ?? now)) : 0
  const runningUsd = atWork ? Math.min(usedUsd, fakeGoalStepsUsd([atWork], now)) : 0
  const part: Part = {
    ...own,
    attempts: agentSteps.length,
    doneMs: ownMs - runningMs,
    doneUsd: toCents(usedUsd - runningUsd),
    ...(atWork ? { running: { ms: runningMs, usd: runningUsd } } : {}),
  }
  return [...before, { agent, part }]
}

/** The tokens an amount stands for, on the plan of a CLI or charged by the API. */
function costOf(agent: GoalAgentView, usd: number): Partial<GoalAgentTally> {
  if (usd <= 0) return {}
  const tokens = (perDollar: number) => Math.round(usd * perDollar)
  const isOnPlan = agent.runner === 'cli'
  const { input, output, cacheRead, cacheWrite } = FAKE_GOAL_TALLY_TOKENS
  const spend: ModelSpend = {
    provider: agent.provider ?? FAKE_CLI_PROVIDERS[agent.cli ?? ''] ?? '',
    model: agent.model ?? '',
    billing: isOnPlan ? 'subscription' : 'metered',
    inputTokens: tokens(input),
    outputTokens: tokens(output),
    cacheReadTokens: tokens(cacheRead),
    cacheWriteTokens: tokens(cacheWrite),
    ...(isOnPlan ? {} : { costUsd: usd }),
    listCostUsd: usd,
  }
  const includedTokens =
    spend.inputTokens + spend.outputTokens + spend.cacheReadTokens + spend.cacheWriteTokens
  return {
    ...(isOnPlan ? { includedTokens } : { costUsd: usd }),
    listCostUsd: usd,
    byModel: [spend],
  }
}

function tallyOf(agent: GoalAgentView, parts: readonly Part[], now: number): GoalAgentTally {
  const doneMs = Math.round(sum(parts, (part) => part.doneMs))
  const runningMs = Math.round(sum(parts, ({ running }) => running?.ms ?? 0))
  const estimatedUsd = toCents(sum(parts, (part) => part.estimatedUsd))
  const doneUsd = toCents(sum(parts, (part) => part.doneUsd))
  const thinkingMs = Math.round(doneMs * FAKE_GOAL_TALLY_TIME.thinking)
  const systemMs = Math.round(doneMs * FAKE_GOAL_TALLY_TIME.system)
  const tools = FAKE_GOAL_TALLY_TOOLS.map(({ name, share, callMs }) => {
    const ms = Math.round(doneMs * share)
    return { name, calls: Math.ceil(ms / callMs), ms }
  }).filter(({ ms }) => ms > 0)
  const toolMs = sum(tools, ({ ms }) => ms)
  return {
    ...costOf(agent, toCents(doneUsd - estimatedUsd)),
    rounds: parts.map(({ n }) => n),
    attempts: sum(parts, ({ attempts }) => attempts),
    workMs: doneMs + runningMs,
    time: {
      ...{ thinkingMs, toolMs, systemMs, runningMs, waitingMs: 0, tools },
      otherMs: doneMs - thinkingMs - toolMs - systemMs,
    },
    ticking: parts.some(({ running }) => running),
    at: now,
    usedUsd: toCents(doneUsd + sum(parts, ({ running }) => running?.usd ?? 0)),
    ...(estimatedUsd > 0 ? { estimatedUsd } : {}),
  }
}

/** A loop whose agents say what each of them did in its rounds, as the real backend adds it up. */
export function withFakeGoalTallies(loop: GoalLoopView, now: number): GoalLoopView {
  const all = loop.rounds.flatMap((round) => partsOf(loop, round, now))
  const placeOf = (of: GoalRoundView['agent']) =>
    loop.agents.findIndex((agent) => isOfModel(agent, of))
  return {
    ...loop,
    agents: loop.agents.map(({ tally: _tally, ...agent }, at) => {
      const own = all.filter(
        ({ agent: of, part }) =>
          placeOf(of) === at && (part.doneUsd > 0 || part.running !== undefined),
      )
      if (own.length === 0) return agent
      const parts = own.map(({ part }) => part)
      return { ...agent, tally: tallyOf(agent, parts, now) }
    }),
  }
}
