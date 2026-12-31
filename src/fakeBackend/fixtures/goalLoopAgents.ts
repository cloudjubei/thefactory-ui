import type {
  GoalAgentListed,
  GoalAgentPicked,
  GoalAgentView,
  GoalLoopView,
} from 'thefactory-tools/types'
import type { SetGoalLoopAgentsData } from '../../headless/api/generated/types.gen'
import { FAKE_CLI_AUTH_CACHES } from './account'
import {
  FAKE_CLI_NAMES,
  FAKE_CLI_ROUTING_MODEL,
  FAKE_CLI_UNPRICED_MODEL,
  FAKE_GOAL_LOOP_REFUSED as REFUSED,
  FAKE_GOAL_LOOP_TEXT as TEXT,
  FAKE_GOAL_TURN_LIMIT,
} from './goalLoopConstants'
import { API_CONFIG, CLI_MODELS, FAKE_LLM_CONFIGS } from './models'

type Asked = SetGoalLoopAgentsData['body']['agents'][number]

/** Why the fake refuses a list, and which agent of it that is about. */
export interface FakeGoalAgentsRefused {
  status: 400 | 409
  text: string
  agentAt?: number
}

const TURN_LIMIT = { limitTurns: true, maxTurns: FAKE_GOAL_TURN_LIMIT }

/** An agent as the real backend names one on record. */
export function fakeGoalAgentName({ runner, cli, model }: GoalAgentPicked): string {
  if (runner === 'api') return TEXT.apiAgent(model ?? '')
  return TEXT.cliAgent(FAKE_CLI_NAMES[cli ?? ''] ?? cli ?? '', model ?? '')
}

function agentOf(asked: Asked): GoalAgentView {
  const { runner, effort, turnLimit = TURN_LIMIT, spendCapUsd } = asked
  const { cliTool: cli, cliModel, cliCredentialId: authCredentialId } = asked
  const config = FAKE_LLM_CONFIGS.find(({ id }) => id === asked.llmConfigId) ?? API_CONFIG
  const own: GoalAgentPicked =
    runner === 'api'
      ? { runner, llmConfigId: config.id, provider: config.provider, model: config.model }
      : {
          runner,
          ...(cli ? { cli } : {}),
          ...(authCredentialId ? { authCredentialId } : {}),
          ...(cliModel ? { model: cliModel } : {}),
        }
  return {
    ...own,
    ...(effort ? { effort } : {}),
    ...(spendCapUsd === undefined ? {} : { spendCapUsd }),
    turnLimit,
    name: fakeGoalAgentName(own),
    spentUsd: 0,
  }
}

const isOnSameAccount = (a: GoalAgentPicked, b: GoalAgentPicked): boolean =>
  a.runner === b.runner &&
  a.cli === b.cli &&
  a.authCredentialId === b.authCredentialId &&
  a.llmConfigId === b.llmConfigId

/** Whether two agents are one: the same model on the same account. */
export const isSameFakeGoalAgent = (a: GoalAgentPicked, b: GoalAgentPicked): boolean =>
  isOnSameAccount(a, b) && a.model === b.model

/** Whether a round of one counts for the limit of the other: any on the login of a CLI, only its own on the API. */
export const sharesFakeGoalLimit = (a: GoalAgentPicked, b: GoalAgentPicked): boolean =>
  a.runner === 'cli' ? isOnSameAccount(a, b) : isSameFakeGoalAgent(a, b)

/** Whether an agent used all of its limit. */
const isUsedUp = ({ spendCapUsd: limitUsd, spentUsd }: GoalAgentView): boolean =>
  limitUsd !== undefined && spentUsd >= limitUsd

/** Whether an agent can be given a round at this moment. */
export const canFakeGoalAgentWork = (agent: GoalAgentView, now: number): boolean =>
  !isUsedUp(agent) && (!agent.away || (agent.away.until !== undefined && agent.away.until <= now))

/** What only the real backend can say of one agent: its model and its login. */
function refusedModel(
  { runner, cliTool: cli, cliModel: model, cliCredentialId }: Asked,
  isOne: boolean,
) {
  if (runner === 'api') return undefined
  const priced = CLI_MODELS.filter(
    ({ id, cli: of }) =>
      of === cli && id !== FAKE_CLI_ROUTING_MODEL && id !== FAKE_CLI_UNPRICED_MODEL,
  ).map(({ id }) => id)
  if (!model) return REFUSED.pickModel
  if (model === FAKE_CLI_ROUTING_MODEL) return REFUSED.modelRoutesItself(model, priced)
  if (model === FAKE_CLI_UNPRICED_MODEL) return REFUSED.noListPrice(model, priced)
  const logins = FAKE_CLI_AUTH_CACHES.filter((login) => login.cli === cli)
  const name = TEXT.cliAgent(FAKE_CLI_NAMES[cli ?? ''] ?? cli ?? '', model)
  return !isOne && !cliCredentialId && logins.length > 1
    ? REFUSED.loginUnnamed(name, logins)
    : undefined
}

/** What is wrong with a list by itself, as the tools say it. */
function refusedList(agents: readonly GoalAgentView[]): FakeGoalAgentsRefused | undefined {
  if (agents.length === 0) return { status: 400, text: REFUSED.noAgents }
  for (const [agentAt, agent] of agents.entries()) {
    const { name, spendCapUsd: limitUsd } = agent
    const refused = (text: string) => ({ status: 400 as const, text, agentAt })
    if (agents.slice(0, agentAt).some((of) => isSameFakeGoalAgent(of, agent))) {
      return refused(REFUSED.agentTwice(name))
    }
    if (limitUsd !== undefined && !(limitUsd > 0)) {
      return refused(REFUSED.agentCap(name))
    }
    const beside = agents.find(
      (of) => of !== agent && of.spendCapUsd !== undefined && sharesFakeGoalLimit(of, agent),
    )
    if (limitUsd === undefined && beside)
      return refused(REFUSED.agentShareMissing(name, beside.name))
  }
  return undefined
}

/** The agents a list asks for, or why it is refused. */
export function fakeGoalAgents(
  asked: readonly Asked[],
  isStart: boolean,
): { agents: GoalAgentView[] } | FakeGoalAgentsRefused {
  const isOne = isStart && asked.length === 1
  for (const [agentAt, agent] of asked.entries()) {
    const why = refusedModel(agent, isOne)
    if (why) return { status: 400, text: isOne ? why : REFUSED.agentAt(agentAt + 1, why), agentAt }
  }
  const agents = asked.map(agentOf)
  return refusedList(agents) ?? { agents }
}

const listKey = (agents: readonly GoalAgentListed[]): string =>
  JSON.stringify(
    agents.map((agent) => [
      ...[agent.runner, agent.cli, agent.authCredentialId, agent.llmConfigId, agent.model],
      ...[agent.effort, agent.turnLimit.maxTurns, agent.spendCapUsd],
    ]),
  )

/** Whether the list that was read is still the loop's own. */
export const isFakeGoalListRead = (
  { agents }: GoalLoopView,
  lastRead: readonly GoalAgentListed[],
): boolean => listKey(agents) === listKey(lastRead)

/** A loop with another list: an agent that is away stays away, and what was used is counted on. */
export function withFakeGoalAgents(
  loop: GoalLoopView,
  asked: readonly GoalAgentView[],
  now: number,
): GoalLoopView {
  const agents = asked.map((agent): GoalAgentView => {
    const used = loop.agents.find((of) => sharesFakeGoalLimit(of, agent))
    const held = loop.agents.find((of) => isSameFakeGoalAgent(of, agent))
    const next = { ...agent, spentUsd: used?.spentUsd ?? 0 }
    if (isUsedUp(next)) return { ...next, away: { why: TEXT.limitUsed(next.spendCapUsd ?? 0) } }
    return held?.away?.failure && !canFakeGoalAgentWork({ ...next, away: held.away }, now)
      ? { ...next, away: held.away }
      : next
  })
  const { live } = loop
  if (!live) return { ...loop, agents }
  const { agentAt, ...round } = live
  const atWork = agentAt === undefined ? undefined : loop.agents[agentAt]
  const at = agents.findIndex((agent) => atWork && isSameFakeGoalAgent(agent, atWork))
  return { ...loop, agents, live: { ...round, ...(at < 0 ? {} : { agentAt: at }) } }
}
