import { useEffect, useState } from 'react'
import { useCliConfigs } from '../contexts/CliConfigsContext'
import { useLLMConfigs } from '../contexts/LLMConfigsContext'
import {
  goalAgentNumberOf,
  goalAgentRows,
  goalAgentsWithNumber,
  movedGoalAgent,
  nextGoalAgent,
  pickedGoalAgent,
} from '../utils/goalLoopAgents'
import { GOAL_LOOP_COPY } from '../utils/goalLoopViewConstants'
import type {
  GoalAgentDraft,
  GoalAgentMenuKey,
  GoalAgentNumber,
  GoalAgentPick,
  GoalAgentRow,
  GoalAgentRowsContext,
} from '../utils/goalLoopViewTypes'
import type { LaunchModelChipSlot } from '../utils/launchAgentPickTypes'

export type UseGoalAgentListInput = Omit<GoalAgentRowsContext, 'loginName'> & {
  /** The list as the person has it. */
  agents: readonly GoalAgentDraft[]
  change: (make: (agents: readonly GoalAgentDraft[]) => readonly GoalAgentDraft[]) => void
  /** Has an agent that is away tried again; no list to do that on at a start. */
  tryAgain?: (id: string) => void
  /** What the chooser of each agent opens with: from when a pick counts. */
  note?: string
}

export type UseGoalAgentList = {
  /** `chip`: the app's launch chooser, which picks for this agent alone and changes no setting. */
  rows: (GoalAgentRow & { chip: LaunchModelChipSlot })[]
  /** What the order means; absent while there is one agent. */
  rule?: string
  /** Beside “Add agent” while there is one. */
  hint?: string
  /** Put another agent in, with its chooser open. */
  add: () => void
  /** Move an agent to a place, counted from 0. */
  move: (id: string, toIndex: number) => void
  /** Move an agent past the one above (-1) or below (1). */
  step: (id: string, by: -1 | 1) => void
  /** What the menu of an agent does; its limit and its turns are then typed in its row. */
  choose: (id: string, key: GoalAgentMenuKey) => void
  /** Give an agent the limit its trouble offers. */
  takeLimit: (id: string) => void
  /** The list with the number that is typed set in it, as Save and Start take it; absent while that number cannot be. */
  settle: () => readonly GoalAgentDraft[] | undefined
  /** The number being typed. */
  number?: GoalAgentNumber & {
    type: (text: string) => void
    set: () => void
    /** Take the limit away. */
    clear: () => void
    cancel: () => void
  }
}

const COPY = GOAL_LOOP_COPY.agents

/**
 * A list of agents a person puts together, the same at a start and for a loop
 * that is there: who holds it decides what a change does. Every pick is the
 * agent's own, its login and its API model included.
 */
export function useGoalAgentList({
  agents,
  change,
  tryAgain,
  note,
  ...context
}: UseGoalAgentListInput): UseGoalAgentList {
  const { activeAgentRunConfig, configs } = useLLMConfigs()
  const { enabledClis, cachesByCli, defaultModel } = useCliConfigs()
  const [typed, setTyped] = useState<Pick<GoalAgentNumber, 'id' | 'kind' | 'text'>>()
  const [added, setAdded] = useState<string>()
  useEffect(() => {
    if (added !== undefined) setAdded(undefined)
  }, [added])

  const edit = (id: string, make: (agent: GoalAgentDraft) => GoalAgentDraft) =>
    change((list) => list.map((agent) => (agent.id === id ? make(agent) : agent)))
  const pick = (id: string, picked: GoalAgentPick) =>
    edit(id, (agent) => pickedGoalAgent(agent, picked))
  const limit = (id: string, usd: number | undefined) =>
    edit(id, ({ spendCapUsd: _before, ...agent }) =>
      usd === undefined ? agent : { ...agent, spendCapUsd: usd },
    )

  const loginName = ({ runner, cli, authCredentialId }: GoalAgentDraft): string | undefined => {
    const logins = runner === 'cli' && cli ? (cachesByCli[cli] ?? []) : []
    return logins.length > 1 ? logins.find(({ id }) => id === authCredentialId)?.name : undefined
  }

  const chipOf = (agent: GoalAgentDraft): LaunchModelChipSlot => {
    const { id } = agent
    const isApi = agent.runner === 'api'
    return {
      model: isApi ? undefined : agent.model,
      onPick: (model) => pick(id, { model }),
      cli: isApi ? undefined : agent.cli,
      onPickCli: (cli, login, model) => pick(id, { cli, login, model }),
      api: isApi,
      onPickApi: () => pick(id, { toApi: activeAgentRunConfig ?? undefined }),
      effort: agent.effort,
      onPickEffort: (effort) => pick(id, { effort }),
      login: { picked: agent.authCredentialId, onPick: (login) => pick(id, { login }) },
      apiModel: {
        picked: agent.llmConfigId,
        onPick: (configId) => {
          const api = configs.find((config) => config.id === configId)
          if (api) pick(id, { api })
        },
      },
      ...(note ? { note } : {}),
      ...(id === added ? { startsOpen: true as const } : {}),
    }
  }

  const step = (id: string, by: -1 | 1) =>
    change((list) => movedGoalAgent(list, id, list.findIndex((agent) => agent.id === id) + by))

  const number = typed && goalAgentNumberOf(typed, agents)
  const done = () => setTyped(undefined)
  const settle = () => {
    if (!number) return agents
    if (number.isBad) return undefined
    done()
    const settled = goalAgentsWithNumber(agents, number)
    if (settled !== agents) change((list) => goalAgentsWithNumber(list, number))
    return settled
  }

  const type = (id: string, kind: GoalAgentNumber['kind']) => {
    const agent = (settle() ?? agents).find((of) => of.id === id)
    if (!agent) return
    const value = kind === 'limit' ? agent.spendCapUsd : agent.turnLimit?.maxTurns
    setTyped({ id, kind, text: value === undefined ? '' : String(value) })
  }

  const rows = goalAgentRows(agents, { ...context, loginName })
  const isOne = agents.length === 1
  return {
    rows: rows.map((row, at) => ({ ...row, chip: chipOf(agents[at]!) })),
    ...(agents.length > 1 ? { rule: COPY.rule } : {}),
    ...(isOne ? { hint: context.loop ? COPY.alone : COPY.aloneAtStart } : {}),
    settle,
    add: () => {
      const choices = { clis: enabledClis, logins: cachesByCli, models: defaultModel, configs }
      const next = nextGoalAgent(settle() ?? agents, choices)
      setAdded(next.id)
      change((list) => [...list, next])
    },
    move: (id, toIndex) => change((list) => movedGoalAgent(list, id, toIndex)),
    step,
    choose: (id, key) => {
      switch (key) {
        case 'up':
          return step(id, -1)
        case 'down':
          return step(id, 1)
        case 'limit':
        case 'turns':
          return type(id, key)
        case 'try-again':
          return tryAgain?.(id)
        case 'remove':
          if (number?.id === id) done()
          return change((list) => list.filter((agent) => agent.id !== id))
      }
    },
    takeLimit: (id) => {
      const use = rows.find((row) => row.id === id)?.trouble?.use
      if (!use) return
      if (number?.id === id && number.kind === 'limit') done()
      limit(id, use.usd)
    },
    ...(number
      ? {
          number: {
            ...number,
            type: (text) => setTyped((before) => before && { ...before, text }),
            set: () => {
              if (number.canSet) settle()
            },
            clear: () => {
              done()
              limit(number.id, undefined)
            },
            cancel: done,
          },
        }
      : {}),
  }
}
