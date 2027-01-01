import type { GoalAgentView } from 'thefactory-tools/types'
import type { LaunchModelChipSlot } from 'thefactory-ui/headless'
import { FAKE_CLI_AUTH_CACHES, FAKE_CLI_STATE } from '../../src/fakeBackend/fixtures/account'
import { withFakeGoalAgents } from '../../src/fakeBackend/fixtures/goalLoopAgents'
import { withFakeGoalTallies } from '../../src/fakeBackend/fixtures/goalLoopTallies'
import { FAKE_GOAL_LOOP_NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import { fakeGoalLoopScene } from '../../src/fakeBackend/fixtures/goalLoops'
import { CLI_MODELS, FAKE_LLM_CONFIGS } from '../../src/fakeBackend/fixtures/models'
import { FixtureRefusal, type FixtureRoutes } from './onFixtures'

const noop = () => {}

/** The CLIs, logins and models the list of a loop's agents is put together from. */
export const GOAL_AGENT_CLI_ROUTES: FixtureRoutes = {
  '/api/v1/cli-auth-caches': () => FAKE_CLI_AUTH_CACHES,
  '/api/v1/cli-configs/active': () => FAKE_CLI_STATE,
  '/api/v1/cli-runs/probe/models': (_params, query) => ({
    models: CLI_MODELS.filter(({ cli }) => cli === query.get('cli')),
    efforts: [],
  }),
}

/** What the app's launch chooser for one agent is drawn with, web and native, on the fixtures' logins and models. */
export function goalAgentChipProps(slot: LaunchModelChipSlot) {
  const { cli } = slot
  return {
    editable: true,
    mode: 'chat' as const,
    useCli: !slot.api,
    ...(slot.model ? { model: slot.model } : {}),
    activeConfig: FAKE_LLM_CONFIGS.find(({ id }) => id === slot.apiModel?.picked) ?? null,
    recents: FAKE_LLM_CONFIGS,
    configs: FAKE_LLM_CONFIGS,
    onPick: (id: string) => slot.apiModel?.onPick(id),
    onOpenSettings: noop,
    getPrice: async (provider: string, model: string) => ({
      provider,
      model,
      inputPerMTokensUSD: 3,
      outputPerMTokensUSD: 15,
    }),
    onToggleUseCli: (next: boolean) =>
      next ? slot.onPickCli('codex', 'cli-3', 'gpt-5.3-codex') : slot.onPickApi(),
    enabledClis: ['claude-code', 'cursor-agent', 'codex', 'antigravity'],
    activeCli: cli ?? null,
    onPickCli: (next: string) =>
      slot.onPickCli(
        next,
        FAKE_CLI_AUTH_CACHES.find((login) => login.cli === next)?.id,
        FAKE_CLI_STATE.defaultModel?.[next],
      ),
    cliModels: CLI_MODELS.filter((model) => model.cli === cli),
    onPickCliModel: slot.onPick,
    cliLogins: FAKE_CLI_AUTH_CACHES.filter((login) => login.cli === cli).map(({ id, name }) => ({
      id,
      label: name,
    })),
    ...(slot.login?.picked ? { activeCliLogin: slot.login.picked } : {}),
    onPickCliLogin: (id: string) => slot.login?.onPick(id),
    effort: {
      levels: ['low' as const, 'medium' as const, 'high' as const],
      ...(slot.effort === 'high' ? { value: 'high' as const } : {}),
      onPick: slot.onPickEffort,
    },
    ...(slot.note ? { note: slot.note } : {}),
    ...(slot.startsOpen ? { defaultOpen: true } : {}),
  }
}

/** Refuses a list for its third agent. */
export const NO_LIST_PRICE = () => {
  throw new FixtureRefusal(400, {
    error:
      'Agent 3 of the list: composer-preview has no list price, so the budget could not hold it. Pick one that has, for example composer-2.5.',
    agentAt: 2,
  })
}

/** The loop with four agents, the first away, with something of its list other than there. */
const listed = (change: (agents: GoalAgentView[]) => GoalAgentView[]) => () => {
  const answer = fakeGoalLoopScene('agents', { now: FAKE_GOAL_LOOP_NOW })
  const loop = answer.loop!
  const next = withFakeGoalAgents(loop, change(loop.agents), FAKE_GOAL_LOOP_NOW)
  return { ...answer, loop: withFakeGoalTallies(next, FAKE_GOAL_LOOP_NOW) }
}

/** Two models on one Codex login, both within one limit. */
export const ON_ONE_LOGIN = listed(([first, second]) => [
  first!,
  { ...second!, spendCapUsd: 100 },
  { ...second!, model: 'gpt-5.3-codex-mini', name: 'Codex · gpt-5.3-codex-mini', spendCapUsd: 100 },
])

/** The limit of the agent on Cursor is used up. */
export const LIMIT_USED = listed((agents) =>
  agents.map((agent) => (agent.cli === 'cursor-agent' ? { ...agent, spendCapUsd: 10 } : agent)),
)

export const AGY = 'Antigravity · Gemini 4 Hydrogen'
export const CODEX = 'Codex · GPT-5.3 Codex'
export const CODEX_MINI = 'Codex · GPT-5.3 Codex Mini'
export const CURSOR = 'Cursor · Composer 2.5'
