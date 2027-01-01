import { GOAL_LOOP_TEXT, GOAL_ROUND_MAX_TURNS } from 'thefactory-tools/constants'
import type {
  GoalAgentListed,
  GoalAgentPicked,
  GoalAgentProblem,
  GoalAgentView,
  GoalLoopView,
  GoalRoundView,
} from 'thefactory-tools/types'
import {
  goalAgentProblems,
  goalAgentWords,
  isGoalAgentAway,
  isSameGoalAgent,
} from 'thefactory-tools/utils'
import { cliLabel } from './cliRunner'
import { goalAgentWork } from './goalLoopAgentWork'
import { goalBudget, goalBudgetOf, goalCapital, goalClock, goalCost } from './goalLoopFormat'
import {
  goalLoopCarriedOn,
  goalLoopGoingOn,
  goalPausedRound,
  goalRoundGivenUpBy,
} from './goalLoopPaused'
import {
  GOAL_AGENT_LIMIT_PLACEHOLDER,
  GOAL_AGENT_REFUSED_AT,
  GOAL_AGENT_TURNS_PATTERN,
  GOAL_LOOP_COPY,
} from './goalLoopViewConstants'
import type {
  GoalAgentAsked,
  GoalAgentChoices,
  GoalAgentDraft,
  GoalAgentLineEntry,
  GoalAgentMenuItem,
  GoalAgentModelName,
  GoalAgentMoney,
  GoalAgentNumber,
  GoalAgentPick,
  GoalAgentRow,
  GoalAgentRowsContext,
  GoalAgentStatus,
  GoalAgentTrouble,
  GoalAgentsFoot,
  GoalAgentsFootContext,
  GoalAgentsLine,
} from './goalLoopViewTypes'
import type { LaunchAgentPickMetadata } from './launchAgentPickTypes'
import type { ModelChipApiConfig } from './modelChipTypes'
import { asEffortLevel, effortLevelLabel } from './modelEffort'
import { modelDisplayName } from './runModel'

const COPY = GOAL_LOOP_COPY.agents
const USUAL_TURNS = { limitTurns: true, maxTurns: GOAL_ROUND_MAX_TURNS }

/** Only what is known of `fields`. */
const onlyKnown = <T extends object>(fields: T): T =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as T

/** An agent as a loop's list holds it, without what is only shown of it. */
const listed = (agent: GoalAgentListed): GoalAgentListed =>
  onlyKnown({
    runner: agent.runner,
    cli: agent.cli,
    authCredentialId: agent.authCredentialId,
    apiKeyCredentialId: agent.apiKeyCredentialId,
    llmConfigId: agent.llmConfigId,
    provider: agent.provider,
    model: agent.model,
    effort: agent.effort,
    turnLimit: agent.turnLimit,
    spendCapUsd: agent.spendCapUsd,
  })

/** A loop's list as it is sent back to say which one was read. Pure. */
export function goalAgentListOf(agents: readonly GoalAgentListed[]): GoalAgentListed[] {
  return agents.map(listed)
}

/** The same model on the same account: what no other agent of a saved list is. */
const agentId = (agent: GoalAgentPicked): string =>
  [
    agent.runner === 'api' ? agent.runner : agent.cli,
    agent.authCredentialId,
    agent.apiKeyCredentialId,
    agent.llmConfigId,
    agent.model,
  ]
    .filter(Boolean)
    .join('/')

/** A list as it is once it is saved: each agent known by what it is by now, and no more by what it was changed from. Pure. */
export function keyedGoalAgents(rows: readonly GoalAgentDraft[]): GoalAgentDraft[] {
  return rows.map((row) => ({ ...row, id: agentId(row) }))
}

/** A loop's list as a person begins to change it: each agent is known by what it is, so that another order or another list never puts one in the place of another. Pure. */
export function goalAgentDraftsOf(agents: readonly GoalAgentListed[]): GoalAgentDraft[] {
  return agents.map((agent) => ({ ...listed(agent), id: agentId(agent) }))
}

/** An agent in the words a start and a saved list name it with. Pure. */
export function goalAgentAsked(agent: GoalAgentDraft): GoalAgentAsked {
  const { runner, effort, turnLimit, spendCapUsd } = agent
  const own =
    runner === 'api'
      ? { llmConfigId: agent.llmConfigId, llmModel: agent.model }
      : { cliTool: agent.cli, cliModel: agent.model, cliCredentialId: agent.authCredentialId }
  return onlyKnown({ runner, ...own, effort, turnLimit, spendCapUsd })
}

const listKey = (agents: readonly GoalAgentDraft[]): string =>
  JSON.stringify(
    agents.map(({ turnLimit = USUAL_TURNS, ...agent }) => [
      ...[agent.runner, agent.cli, agent.authCredentialId, agent.apiKeyCredentialId],
      ...[agent.llmConfigId, agent.model, agent.effort, agent.spendCapUsd],
      ...[turnLimit.limitTurns, turnLimit.maxTurns],
    ]),
  )

/** Whether two lists hold the same agents in the same order, with the same limits, turns and efforts. Pure. */
export function isSameGoalAgentList(
  a: readonly GoalAgentDraft[],
  b: readonly GoalAgentDraft[],
): boolean {
  return listKey(a) === listKey(b)
}

/** The list with one agent at another place; the same list where that changes nothing. Pure. */
export function movedGoalAgent(
  rows: readonly GoalAgentDraft[],
  id: string,
  toIndex: number,
): readonly GoalAgentDraft[] {
  const from = rows.findIndex((row) => row.id === id)
  const row = rows[from]
  if (!row || toIndex < 0 || toIndex >= rows.length || toIndex === from) return rows
  const rest = rows.filter((other) => other !== row)
  return [...rest.slice(0, toIndex), row, ...rest.slice(toIndex)]
}

const onApi = (row: GoalAgentDraft, config: ModelChipApiConfig | undefined): GoalAgentDraft =>
  onlyKnown({
    id: row.id,
    runner: 'api',
    llmConfigId: config?.id,
    provider: config?.provider,
    model: config?.model,
    turnLimit: row.turnLimit,
    spendCapUsd: row.spendCapUsd,
  })

/** An agent after its chooser reported a pick: its limit and turns stay, the rest of another CLI or model does not. Pure. */
export function pickedGoalAgent(row: GoalAgentDraft, pick: GoalAgentPick): GoalAgentDraft {
  if ('api' in pick) return onApi(row, pick.api)
  if ('toApi' in pick) return row.runner === 'api' ? row : onApi(row, pick.toApi)
  if ('cli' in pick) {
    if (row.runner === 'cli' && row.cli === pick.cli) return row
    return onlyKnown({
      id: row.id,
      runner: 'cli',
      cli: pick.cli,
      authCredentialId: pick.login,
      model: pick.model,
      turnLimit: row.turnLimit,
      spendCapUsd: row.spendCapUsd,
    })
  }
  if ('login' in pick) {
    return onlyKnown({ ...row, authCredentialId: pick.login, apiKeyCredentialId: undefined })
  }
  if ('model' in pick) return { ...row, model: pick.model }
  return onlyKnown({ ...row, effort: pick.effort })
}

/**
 * The agent “Add agent” puts in: the first that is not in the list, another CLI
 * or the API before another login of one that is. With all of them in it, the
 * last once more: it is marked, and another model is picked for it. Pure.
 */
export function nextGoalAgent(
  rows: readonly GoalAgentDraft[],
  { clis, logins, models, configs }: GoalAgentChoices,
): GoalAgentDraft {
  let n = 1
  while (rows.some((row) => row.id === `new-${n}`)) n++
  const id = `new-${n}`
  const all: GoalAgentDraft[] = [
    ...clis.flatMap((cli) =>
      (logins[cli] ?? []).map((login) =>
        onlyKnown({
          id,
          runner: 'cli' as const,
          cli,
          authCredentialId: login.id,
          model: models[cli],
        }),
      ),
    ),
    ...configs.map((config) => onApi({ id, runner: 'api' }, config)),
  ]
  const free = all.filter((agent) => !rows.some((row) => isSameGoalAgent(row, agent)))
  const other = free.find(
    (agent) => !rows.some((row) => row.runner === agent.runner && row.cli === agent.cli),
  )
  const last = rows.at(-1)
  return other ?? free[0] ?? { ...(last ?? { runner: 'api' }), id }
}

/** The person's own run agent as the first one of a list, on the login given where it names none. Pure. */
export function ownGoalAgent(
  { runner, cliTool, cliModel, cliCredentialId, effort }: LaunchAgentPickMetadata,
  config: ModelChipApiConfig | undefined,
  loginOf: (cli: string) => string | undefined,
): GoalAgentDraft {
  const id = 'agent-0'
  if (runner === 'api') return onlyKnown({ ...onApi({ id, runner }, config), effort })
  return onlyKnown({
    id,
    runner: 'cli',
    cli: cliTool,
    authCredentialId: cliCredentialId ?? (cliTool ? loginOf(cliTool) : undefined),
    model: cliModel,
    effort,
  })
}

const viaOf = ({ runner, cli }: GoalAgentPicked): string =>
  runner === 'api' ? COPY.api : cliLabel(cli)

/** An agent as its chip names it: `Codex · GPT-5`, `API · Opus 5.5`. Pure. */
export function goalAgentName(agent: GoalAgentPicked, modelName?: GoalAgentModelName): string {
  const via = viaOf(agent)
  if (!via) return COPY.one
  const { model } = agent
  return model ? COPY.named(via, modelName?.(agent) ?? modelDisplayName(model)) : via
}

type RoundAgents = Pick<GoalRoundView, 'agent' | 'earlier'>

/** The agents that worked on a round, by name, in their order. Pure. */
export function goalRoundAgentNames(
  { agent, earlier = [] }: RoundAgents,
  modelName?: GoalAgentModelName,
): string[] {
  return [...earlier.map((share) => share.agent), agent].map((of) => goalAgentName(of, modelName))
}

/** Each agent of a round with what it used of it; absent where one alone worked on it. Pure. */
export function goalRoundAgentsUsed(
  round: RoundAgents & Pick<GoalRoundView, 'costUsd' | 'estimatedUsd'>,
  modelName?: GoalAgentModelName,
): { title: string; lines: string[] } | undefined {
  const { earlier = [], costUsd, estimatedUsd = 0 } = round
  if (earlier.length === 0) return undefined
  const before = earlier.reduce((sum, share) => sum + share.costUsd, 0)
  const estimatedBefore = earlier.reduce((sum, share) => sum + (share.estimatedUsd ?? 0), 0)
  const costs = [
    ...earlier.map((share) => goalCost(share.costUsd, share.estimatedUsd)),
    goalCost(Math.max(0, costUsd - before), Math.max(0, estimatedUsd - estimatedBefore)),
  ]
  const { agents, agentUsed } = GOAL_LOOP_COPY.round
  return {
    title: agents(costs.length),
    lines: goalRoundAgentNames(round, modelName).map((name, at) => agentUsed(name, costs[at]!)),
  }
}

const withoutModel = (agent: GoalAgentPicked): GoalAgentPicked => ({ ...agent, model: undefined })

/** Whether a limit of either counts the other's rounds: any on the login of a CLI, only its own on a stored API model. */
const sharesLimit = (a: GoalAgentPicked, b: GoalAgentPicked): boolean =>
  a.runner === 'cli' && b.runner === 'cli'
    ? isSameGoalAgent(withoutModel(a), withoutModel(b))
    : isSameGoalAgent(a, b)

type Spent = Pick<GoalAgentView, 'spentUsd' | 'estimatedUsd'>

/**
 * What a loop used so far of what an agent's limit counts. A round names its CLI
 * and no login: for a login that is not in the loop's list this is known only
 * where no round ran on that CLI at all.
 */
function spentOn({ agents, rounds }: GoalLoopView, agent: GoalAgentPicked): Spent | undefined {
  const known = agents.find((of) => sharesLimit(of, agent))
  if (known) return known
  const isUsed = rounds.some(
    ({ agent: of }) =>
      of.runner === agent.runner &&
      of.cli === agent.cli &&
      (of.runner === 'cli' || of.model === agent.model),
  )
  return isUsed ? undefined : { spentUsd: 0 }
}

const isUsedUp = (usd: number, limitUsd: number | undefined): boolean =>
  limitUsd !== undefined && usd >= limitUsd

/** An agent as the loop's list holds it; absent for one that was only put in, or picked another model for. */
const heldOf = (
  { agents }: Pick<GoalLoopView, 'agents'>,
  agent: GoalAgentPicked,
): GoalAgentView | undefined => agents.find((of) => isSameGoalAgent(of, agent))

/** Why an agent is away at this moment, when the loop's list holds it: a change of its place, limit, turns or effort ends nothing. */
function awayOf(
  loop: Pick<GoalLoopView, 'agents'>,
  agent: GoalAgentPicked,
  now: number,
): GoalAgentView['away'] {
  const held = heldOf(loop, agent)
  return held?.away?.failure && isGoalAgentAway(held, now) ? held.away : undefined
}

function awayStatus({ why, until, isTold }: NonNullable<GoalAgentView['away']>, now: number) {
  const { status } = COPY
  const text =
    until === undefined
      ? status.away
      : (isTold ? status.awayUntil : status.awayTries)(goalClock(until, now))
  return { standing: 'away' as const, text, why: goalCapital(why) }
}

function statusOf(
  loop: GoalLoopView,
  agent: GoalAgentPicked,
  now: number,
): GoalAgentStatus | undefined {
  const { status } = COPY
  const { live } = loop
  const atWork = live?.agentAt === undefined ? undefined : loop.agents[live.agentAt]
  if (live && atWork && isSameGoalAgent(atWork, agent)) {
    return { standing: 'now', text: status.now(live.round) }
  }
  const spent = spentOn(loop, agent)
  const { spendCapUsd: limitUsd } = agent
  if (spent && isUsedUp(spent.spentUsd, limitUsd)) {
    return { standing: 'used-up', text: status.usedUp }
  }
  const away = awayOf(loop, agent, now)
  if (away) return awayStatus(away, now)
  const givenUp = goalRoundGivenUpBy(loop, agent)
  if (givenUp !== undefined) return { standing: 'away', text: status.gaveUp(givenUp) }
  if (!spent) return undefined
  const held = heldOf(loop, agent)
  return (held ? held.tally !== undefined : spent.spentUsd > 0)
    ? { standing: 'ready', text: status.ready }
    : { standing: 'unused', text: status.unused }
}

function moneyOf(loop: GoalLoopView | undefined, agent: GoalAgentPicked): GoalAgentMoney {
  const { money } = COPY
  const { spendCapUsd: limitUsd } = agent
  if (limitUsd === undefined) return { text: money.none, hasLimit: false }
  const spent = loop && spentOn(loop, agent)
  if (!spent) return { lead: goalBudget(limitUsd), text: money.limit, hasLimit: true }
  return {
    lead: goalCost(spent.spentUsd, spent.estimatedUsd),
    text: money.of(goalBudget(limitUsd)),
    hasLimit: true,
    share: Math.min(1, spent.spentUsd / limitUsd),
    ...(isUsedUp(spent.spentUsd, limitUsd) ? { isSpent: true as const } : {}),
  }
}

function troubleOf(
  { kind, besideAt = 0 }: GoalAgentProblem,
  agent: GoalAgentDraft,
  rows: readonly GoalAgentDraft[],
): GoalAgentTrouble {
  const { trouble } = COPY
  const n = besideAt + 1
  switch (kind) {
    case 'twice':
      return { text: agent.runner === 'api' ? trouble.twiceApi(n) : trouble.twiceCli(n) }
    case 'limit-too-low':
      return { text: trouble.limitTooLow }
    case 'limit-missing': {
      const usd = rows[besideAt]?.spendCapUsd
      return {
        text: trouble.limitMissing(n),
        ...(usd === undefined ? {} : { use: { usd, label: trouble.use(goalBudget(usd)) } }),
      }
    }
  }
}

const turnsOf = ({ turnLimit = USUAL_TURNS }: Pick<GoalAgentDraft, 'turnLimit'>): number =>
  turnLimit.maxTurns

function moreOf(agent: GoalAgentDraft, login: string | undefined): string {
  const effort = asEffortLevel(agent.effort)
  const turns = turnsOf(agent)
  return [
    login,
    effort && COPY.effort(effortLevelLabel(effort)),
    turns !== GOAL_ROUND_MAX_TURNS && COPY.turns(turns),
  ]
    .filter(Boolean)
    .join(' · ')
}

function menuOf(
  agent: GoalAgentDraft,
  { at, count, canTryAgain }: { at: number; count: number; canTryAgain: boolean },
): GoalAgentMenuItem[] {
  const { menu } = COPY
  const isSeveral = count > 1
  const off = (isOff: boolean) => (isOff ? { isOff: true as const } : {})
  const { spendCapUsd: limitUsd } = agent
  return [
    ...(isSeveral
      ? [
          { key: 'up' as const, label: menu.up, ...off(at === 0) },
          { key: 'down' as const, label: menu.down, ...off(at === count - 1) },
        ]
      : []),
    {
      key: 'limit',
      label: menu.limit,
      hint: limitUsd === undefined ? menu.noLimit : goalBudget(limitUsd),
    },
    { key: 'turns', label: menu.turns, hint: menu.atMost(turnsOf(agent)) },
    ...(canTryAgain ? [{ key: 'try-again' as const, label: menu.tryAgain }] : []),
    ...(isSeveral ? [{ key: 'remove' as const, label: menu.remove, isDanger: true as const }] : []),
  ]
}

/** A list of agents as every platform draws it, the changes that are not saved included. Pure. */
export function goalAgentRows(
  rows: readonly GoalAgentDraft[],
  { loop, now, refusal, loginName, modelName }: GoalAgentRowsContext,
): GoalAgentRow[] {
  const problems = goalAgentProblems(rows)
  const count = rows.length
  const [first] = rows
  const isUsual =
    first && first.spendCapUsd === undefined && turnsOf(first) === GOAL_ROUND_MAX_TURNS
  const isBare = !loop && count === 1 && isUsual
  return rows.map((agent, at) => {
    const name = goalAgentName(agent, modelName)
    const status = loop && statusOf(loop, agent, now)
    const more = moreOf(agent, loginName?.(agent))
    const work = loop && goalAgentWork(heldOf(loop, agent)?.tally, now)
    const problem = problems.find(({ agentAt }) => agentAt === at)
    const trouble =
      refusal?.id === agent.id ? { text: refusal.text } : problem && troubleOf(problem, agent, rows)
    const canTryAgain = !!loop && awayOf(loop, agent, now) !== undefined
    return {
      id: agent.id,
      n: at + 1,
      name,
      ...(status ? { status } : {}),
      ...(more && !isBare ? { more } : {}),
      ...(work ? { work } : {}),
      ...(isBare ? {} : { money: moneyOf(loop, agent) }),
      moneyLabel: COPY.money.label(name),
      ...(count > 1 ? { moveLabel: COPY.move(name, at + 1, count) } : {}),
      menuLabel: COPY.menu.label(name),
      menu: isBare ? [] : menuOf(agent, { at, count, canTryAgain }),
      ...(trouble ? { trouble } : {}),
    }
  })
}

/** The number being typed at an agent of the list; `undefined` once that is not in it any more. Pure. */
export function goalAgentNumberOf(
  { id, kind, text }: Pick<GoalAgentNumber, 'id' | 'kind' | 'text'>,
  rows: readonly GoalAgentDraft[],
): GoalAgentNumber | undefined {
  const row = rows.find((of) => of.id === id)
  if (!row) return undefined
  const { number, trouble } = COPY
  const value = goalAgentNumber({ kind, text })
  const isBlank = text.trim() === ''
  if (kind === 'turns') {
    return {
      ...{ id, kind, text },
      label: number.turns,
      before: number.turnsBefore,
      after: number.turnsAfter,
      placeholder: String(GOAL_ROUND_MAX_TURNS),
      ...(value === undefined ? { hint: number.turnsHint } : {}),
      isBad: value === undefined,
      canSet: value !== undefined,
      canClear: false,
    }
  }
  const canClear = row.spendCapUsd !== undefined
  const isBad = isBlank ? canClear : value === undefined
  const isShared = row.runner === 'cli' && rows.some((of) => of !== row && sharesLimit(of, row))
  return {
    ...{ id, kind, text },
    label: number.limit,
    before: number.limitBefore,
    placeholder: GOAL_AGENT_LIMIT_PLACEHOLDER,
    hint: isBad
      ? isBlank
        ? number.limitBlank
        : trouble.limitTooLow
      : isShared
        ? number.limitShared
        : number.limitHint,
    isBad,
    canSet: value !== undefined && !isBad,
    canClear,
  }
}

/** A list with the number typed at one of its agents; the same list where nothing was typed. Pure. */
export function goalAgentsWithNumber(
  rows: readonly GoalAgentDraft[],
  { id, kind, text }: Pick<GoalAgentNumber, 'id' | 'kind' | 'text'>,
): readonly GoalAgentDraft[] {
  const value = goalAgentNumber({ kind, text })
  if (value === undefined) return rows
  const typed =
    kind === 'limit' ? { spendCapUsd: value } : { turnLimit: { limitTurns: true, maxTurns: value } }
  return rows.map((row) => (row.id === id ? { ...row, ...typed } : row))
}

/** The number typed: dollars as a budget is typed, or whole turns. Pure. */
export function goalAgentNumber({
  kind,
  text,
}: Pick<GoalAgentNumber, 'kind' | 'text'>): number | undefined {
  if (kind === 'limit') return goalBudgetOf(text)
  const turns = Number(GOAL_AGENT_TURNS_PATTERN.exec(text)?.[1])
  return turns > 0 ? turns : undefined
}

function lineEntry(row: GoalAgentRow, agent: GoalAgentView, count: number, now: number) {
  const { status } = row
  const { away, spendCapUsd: limitUsd } = agent
  const standing = status?.standing ?? 'ready'
  const until = standing === 'away' ? away?.until : undefined
  const { lead, text } = row.money ?? {}
  const note =
    until !== undefined
      ? COPY.until(goalClock(until, now))
      : standing !== 'away' && limitUsd !== undefined
        ? [lead, text].filter(Boolean).join(' ')
        : undefined
  return {
    id: row.id,
    ...(count > 1 ? { n: row.n } : {}),
    name: viaOf(agent) || row.name,
    standing,
    ...(note ? { note } : {}),
    title: status ? COPY.entry(row.name, status.text) : row.name,
  } satisfies GoalAgentLineEntry
}

/** The header's line: the agents as they are saved, never the changes that are not. Absent once the loop reached its target. Pure. */
export function goalAgentsLine(
  loop: GoalLoopView,
  {
    now,
    isUnsaved,
    modelName,
  }: { now: number; isUnsaved: boolean; modelName?: GoalAgentModelName | undefined },
): GoalAgentsLine | undefined {
  const { agents } = loop
  if (loop.state === 'reached' || agents.length === 0) return undefined
  const rows = goalAgentRows(goalAgentDraftsOf(agents), { loop, now, modelName })
  return {
    label: agents.length > 1 ? COPY.title : COPY.one,
    agents: rows.map((row, at) => lineEntry(row, agents[at]!, agents.length, now)),
    lead: Math.max(
      0,
      rows.findIndex(({ status }) => status?.standing === 'now'),
    ),
    ...(agents.length > 1 ? { others: COPY.others(agents.length - 1) } : {}),
    ...(isUnsaved ? { unsaved: COPY.unsaved } : {}),
  }
}

/** Whether one of a list could take a round of the loop at this moment. Pure. */
export function goalAgentsReady(
  rows: readonly GoalAgentPicked[],
  loop: GoalLoopView,
  now: number,
): boolean {
  return rows.some((agent) => {
    const spentUsd = spentOn(loop, agent)?.spentUsd ?? 0
    if (isUsedUp(spentUsd, agent.spendCapUsd) || awayOf(loop, agent, now)) return false
    return goalRoundGivenUpBy(loop, agent) === undefined
  })
}

/**
 * Whether a list ends the round that waits for an agent, and goes on with the
 * next one: it holds one that came no further with that round and can work, and
 * no other that works or comes back by itself. Pure.
 */
export function goalAgentsLeaveRound(
  rows: readonly GoalAgentPicked[],
  loop: GoalLoopView,
  now: number,
): boolean {
  const isGone = (agent: GoalAgentPicked): boolean => {
    if (isUsedUp(spentOn(loop, agent)?.spentUsd ?? 0, agent.spendCapUsd)) return true
    const away = awayOf(loop, agent, now)
    return away !== undefined && away.until === undefined
  }
  const gaveUp = rows.filter((agent) => goalRoundGivenUpBy(loop, agent) !== undefined)
  return (
    gaveUp.some((agent) => !isGone(agent)) &&
    rows.every((agent) => gaveUp.includes(agent) || isGone(agent))
  )
}

/** The first round a list counts for that is saved now: the one that stands still, else the one after the newest. Pure. */
export function goalAgentsCountFrom({ rounds }: Pick<GoalLoopView, 'rounds'>): number {
  return goalPausedRound({ rounds })?.n ?? Math.max(0, ...rounds.map(({ n }) => n)) + 1
}

const isSameModel = (a: GoalAgentPicked, b: GoalAgentPicked): boolean =>
  a.runner === b.runner && a.cli === b.cli && a.model === b.model

/** From when a list counts, in a sentence or two. */
function countsFrom(
  loop: GoalLoopView,
  { rows, now, modelName }: Pick<GoalAgentsFootContext, 'rows' | 'now' | 'modelName'>,
  from = goalAgentsCountFrom(loop),
): string {
  const { foot } = COPY
  if (loop.state === 'stopped' || loop.state === 'ended') return foot.onceStarted
  if (loop.state === 'needs' && loop.waits?.forAgent) {
    if (goalAgentsLeaveRound(rows, loop, now)) return foot.nextRound(from)
    return goalAgentsReady(rows, loop, now) ? foot.atOnce : foot.onceBack
  }
  const next = foot.counts(from)
  const paused = goalPausedRound(loop)
  if (paused) {
    const { n, agent } = paused
    const isListed = rows.some((row) => isSameModel(row, agent))
    const goesOn = isListed ? foot.goesOnWith(n, goalAgentName(agent, modelName)) : foot.goesOn(n)
    return `${next} ${goesOn}`
  }
  const { live } = loop
  if (!live || live.round >= from) return next
  const agent =
    (live.agentAt === undefined ? undefined : loop.agents[live.agentAt]) ??
    loop.rounds.find(({ n }) => n === live.round)?.agent ??
    loop.agent
  return `${next} ${foot.stays(live.round, goalAgentName(agent, modelName))}`
}

/** What stands under the list of a loop: whether it is saved, and from when it counts. Absent with nothing to say. Pure. */
export function goalAgentsFoot(
  loop: GoalLoopView,
  context: GoalAgentsFootContext,
): GoalAgentsFoot | undefined {
  const { foot } = COPY
  const { rows, isChanged, isMoved, isBadNumber, savedFrom, refusal } = context
  if (!isChanged) {
    if (savedFrom === undefined) return undefined
    return { state: 'saved', lead: foot.saved, text: countsFrom(loop, context, savedFrom) }
  }
  const refused = refusal?.of === 'save' ? refusal : undefined
  const isMarked = isBadNumber || refused?.id !== undefined || goalAgentProblems(rows).length > 0
  const text = isMarked
    ? foot.fix
    : isMoved
      ? foot.moved
      : (refused?.text ?? countsFrom(loop, context))
  return {
    state: refused ? 'refused' : 'unsaved',
    lead: refused ? foot.refused : foot.unsaved,
    text,
    canSave: !isMarked,
  }
}

/** Why the backend refused one agent, without the words that count it: the reason stands at that agent. Pure. */
export function goalAgentRefusalText(text: string): string {
  return text.replace(GOAL_AGENT_REFUSED_AT, '')
}

/** What a loop waits for its agents with: each one's reason, and when the first is back. */
function waitFor(agents: readonly GoalAgentView[]) {
  const { agentIs, noAgent, noAgentYet } = GOAL_LOOP_TEXT.wait
  const gone = agents.flatMap(({ name, away }) => (away ? [{ ...away, name }] : []))
  const whys = gone.map(({ name, why }) => agentIs(name, why))
  const first = gone
    .filter(({ until }) => until !== undefined)
    .sort((a, b) => (a.until ?? 0) - (b.until ?? 0))[0]
  if (!first) return { text: noAgent(whys) }
  const { until, isTold, failure } = first
  return onlyKnown({ text: noAgentYet(whys), until, isTold, failure })
}

const waitsForAgents = ({ state, waits }: GoalLoopView): boolean =>
  state === 'needs' && waits?.forAgent === true

/**
 * A loop with another list, as it is once that is saved. The round under way
 * keeps its agent, and an agent that is away and still in the list stays away. A
 * loop that waits for an agent goes on only when one of the list can work, or
 * when its round is left by all of it. Pure.
 */
export function withGoalAgents(
  loop: GoalLoopView,
  rows: readonly GoalAgentDraft[],
  now: number,
): GoalLoopView {
  const agents = rows.map(({ id: _id, turnLimit = USUAL_TURNS, ...agent }): GoalAgentView => {
    const { spentUsd, estimatedUsd } = spentOn(loop, agent) ?? { spentUsd: 0 }
    const { spendCapUsd: limitUsd } = agent
    const away =
      limitUsd !== undefined && isUsedUp(spentUsd, limitUsd)
        ? { why: GOAL_LOOP_TEXT.agent.capUsed(limitUsd) }
        : awayOf(loop, agent, now)
    return onlyKnown({
      ...agent,
      turnLimit,
      name: goalAgentWords(agent),
      spentUsd,
      estimatedUsd,
      away,
      tally: heldOf(loop, agent)?.tally,
    })
  })
  const { live } = loop
  const atWork = live?.agentAt === undefined ? undefined : loop.agents[live.agentAt]
  const at = atWork ? agents.findIndex((agent) => isSameGoalAgent(agent, atWork)) : -1
  const next: GoalLoopView = {
    ...loop,
    agents,
    ...(live ? { live: { ...live, agentAt: at < 0 ? undefined : at } } : {}),
  }
  if (!waitsForAgents(loop) || !loop.waits) return next
  if (goalAgentsReady(rows, loop, now)) return goalLoopCarriedOn(next, now)
  if (goalAgentsLeaveRound(rows, loop, now)) return goalLoopGoingOn(next)
  const { kind, since, forAgent, round } = loop.waits
  const waits = {
    ...{ kind, since, changedAt: now, forAgent },
    ...(round === undefined ? {} : { round }),
    ...waitFor(agents),
  }
  return { ...next, line: waits.text, waits }
}

const back = ({ away: _away, ...agent }: GoalAgentView): GoalAgentView => agent

/** A loop with one agent of its list not away any more; the list stays as it is. Pure. */
export function withGoalAgentTried(
  loop: GoalLoopView,
  agent: GoalAgentPicked,
  now: number,
): GoalLoopView {
  const isMeant = (of: GoalAgentView) => !!of.away?.failure && isSameGoalAgent(of, agent)
  if (!loop.agents.some(isMeant)) return loop
  const next = { ...loop, agents: loop.agents.map((of) => (isMeant(of) ? back(of) : of)) }
  return waitsForAgents(loop) ? goalLoopCarriedOn(next, now) : next
}

/** A loop with none of its agents away any more, as going on has it. Pure. */
export function withGoalAgentsBack(loop: GoalLoopView): GoalLoopView {
  return {
    ...loop,
    agents: loop.agents.map((agent) => (agent.away?.failure ? back(agent) : agent)),
  }
}
