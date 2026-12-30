import { afterEach, describe, expect, it } from 'vitest'
import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import { client } from '../headless/api/generated/client.gen'
import type { ReviveGoalLoopErrors } from '../headless/api/generated/types.gen'
import { GoalLoopStore } from '../headless/hooks/goalLoopStore'
import { GOAL_LOOP_COPY } from '../headless/utils/goalLoopViewConstants'
import type { GoalLoopStart } from '../headless/utils/goalLoopViewTypes'
import { sdkBodyProblems, sdkOperations } from '../headless/utils/testUtils/sdkContract'
import { fakeBackendRoutes } from './fakeBackendRoutes'
import { FakeBackendSocket } from './FakeBackendSocket'
import { FAKE_GOAL_ID } from './fixtures/goalLoopConstants'
import type { FakeGoalLoopSceneId } from './fixtures/goalLoops'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'
import { fakeBackendAdapter, type FakeRequestMade } from './testUtils/fakeBackendAdapter'

type Refusal = { status: number; body: unknown }
type Act = {
  name: string
  scene: FakeGoalLoopSceneId
  operation: string
  act: (store: GoalLoopStore) => Promise<unknown>
}

const adapter = client.getConfig().adapter
afterEach(() => client.setConfig({ adapter }))

/** The store of a page that is open on a scene, and the requests it made since. */
async function openedOn(scene: FakeGoalLoopSceneId, projectId = FAKE_PROJECT_ID) {
  const made: FakeRequestMade[] = []
  let refusal: Refusal | undefined
  const routes = fakeBackendRoutes(new FakeBackendSocket(), { goalLoopScene: scene })
  client.setConfig({
    adapter: fakeBackendAdapter(routes, (request) => {
      made.push(request)
      return request.route?.startsWith('POST') ? refusal : undefined
    }),
  })
  const store = new GoalLoopStore(projectId, () => 'desktop')
  await store.refresh()
  const read = made.splice(0)
  return { store, made, read, refuse: (as: Refusal) => (refusal = as) }
}

/** Every change the open sign-off is decided on, read. */
async function readSignOff(store: GoalLoopStore) {
  const loop = store.shownLoop()!
  const { rounds, confirmation } = loop.waits!.signOff!
  for (const { n, from, commit } of loop.rounds) {
    if (rounds.includes(n)) await store.readDiff({ from, commit: commit! })
  }
  await store.readDiff({ from: confirmation.devSha, commit: confirmation.commit })
}

const start = (agent: GoalLoopStart['agent']) => (store: GoalLoopStore) =>
  store.start({ goalId: FAKE_GOAL_ID, spendCapUsd: 250, agent })

const ACTS: readonly Act[] = [
  {
    name: 'Start loop on the API',
    scene: 'none',
    operation: 'StartGoalLoop',
    act: start({ runner: 'api', llmConfigId: 'config-1', effort: 'high' }),
  },
  {
    name: 'Start loop on a CLI',
    scene: 'reached',
    operation: 'StartGoalLoop',
    act: start({
      runner: 'cli',
      cliTool: 'codex',
      cliModel: 'gpt-5',
      cliCredentialId: 'login',
      effort: 'high',
    }),
  },
  {
    name: 'Stop',
    scene: 'working',
    operation: 'StopGoalLoop',
    act: (store) => {
      store.requestStop()
      return store.confirmStop()
    },
  },
  {
    name: 'Start again',
    scene: 'stopped',
    operation: 'ReviveGoalLoop',
    act: (store) => store.revive(),
  },
  {
    name: 'Go on after a fault',
    scene: 'host-fault',
    operation: 'GoOnGoalLoop',
    act: (store) => store.goOn(),
  },
  {
    name: 'Go on without what no longer holds',
    scene: 'not-confirmed',
    operation: 'GoOnGoalLoop',
    act: (store) => store.goOn(),
  },
  {
    name: 'Add to the budget',
    scene: 'budget',
    operation: 'RaiseGoalLoopBudget',
    act: (store) => store.raiseBudget(250),
  },
  {
    name: 'Approve',
    scene: 'needs',
    operation: 'SignOffGoalLoop',
    act: async (store) => {
      await readSignOff(store)
      return store.approve()
    },
  },
  {
    name: 'Reject',
    scene: 'needs',
    operation: 'SignOffGoalLoop',
    act: (store) => store.reject('Wrong direction'),
  },
]

const LOOK: Act = {
  name: 'The look',
  scene: 'working',
  operation: 'NoteGoalLoopLooked',
  act: (store) => store.noteLooked(),
}

const operations = sdkOperations()
const problemsOf = ({ route, body }: FakeRequestMade): string[] => {
  const name = operations.get(route ?? '')
  return name ? sdkBodyProblems(name, body) : [`no operation for ${route}`]
}

const { refused: REFUSED } = GOAL_LOOP_TEXT
/** Every sentence a goal loop is refused with, those that name something with a name. */
const SENTENCES: readonly string[] = [
  ...Object.values({
    ...REFUSED,
    live: REFUSED.live('What breaks?'),
    stillEnding: REFUSED.stillEnding('What breaks?'),
    baseMissing: REFUSED.baseMissing('main'),
    baseSymbolic: REFUSED.baseSymbolic('main', 'dev'),
    goalChanged: REFUSED.goalChanged(['test/a.test.ts']),
    budget: REFUSED.budget(40),
    noListPrice: REFUSED.noListPrice('opus'),
    agentTwice: REFUSED.agentTwice('Codex · gpt-5'),
    agentCap: REFUSED.agentCap('Codex · gpt-5', 40),
    agentShareMissing: REFUSED.agentShareMissing('Codex · gpt-5', 'Codex · gpt-5-mini'),
    shortModelName: REFUSED.shortModelName('opus', []),
    modelRoutesItself: REFUSED.modelRoutesItself('auto', []),
  }),
]

describe('the Loop tab against the routes', () => {
  it.each([...ACTS, LOOK])('$name calls its route with a body it takes', async (action) => {
    const { store, made } = await openedOn(action.scene)
    await action.act(store)
    const sent = made.at(-1)!
    expect(operations.get(sent.route ?? '')).toBe(action.operation)
    expect(made.flatMap(problemsOf)).toEqual([])
    expect(store.getState().error).toBeNull()
    expect(store.getState().pending).toEqual([])
  })

  it('reads by a route that exists', async () => {
    const { store, made, read } = await openedOn('needs')
    await readSignOff(store)
    expect(read.map(({ route }) => operations.get(route ?? ''))).toEqual(['GetGoalLoop'])
    expect(new Set(made.map(({ route }) => operations.get(route ?? '')))).toEqual(
      new Set(['GetGitBranchDiffSummary']),
    )
    expect([...read, ...made].flatMap(problemsOf)).toEqual([])
  })

  it('leaves out no route of a loop but two: a goal is approved on a card in the project’s chat, and the list of agents has no screen yet', () => {
    const all = [...operations].filter(([route]) => /\/goal(s|-loops?)(\/|$)/.test(route))
    const called = new Set([...ACTS, LOOK].map(({ operation }) => operation))
    expect(
      all
        .map(([, name]) => name)
        .filter((name) => !called.has(name))
        .sort(),
    ).toEqual(['ApproveGoal', 'GetGoalLoop', 'SetGoalLoopAgents'])
  })

  it.each(ACTS)('$name says every refusal in the backend’s words', async (action) => {
    expect(SENTENCES.every((sentence) => typeof sentence === 'string')).toBe(true)
    for (const [i, error] of SENTENCES.entries()) {
      const { store, refuse } = await openedOn(action.scene)
      const before = store.shownLoop()
      if (action.name === 'Approve') await readSignOff(store)
      refuse({ status: [400, 404, 409][i % 3]!, body: { error } })
      expect(await (action.name === 'Approve' ? store.approve() : action.act(store))).toBe(false)
      expect(store.getState().error).toBe(error)
      expect(store.shownLoop()).toEqual(before)
    }
  })

  it('says in its own words that a schema refused, where the backend only names the status', async () => {
    const { store, refuse } = await openedOn('stopped')
    refuse({ status: 400, body: { error: 'Bad Request', code: 'FST_ERR_VALIDATION' } })
    expect(await store.revive()).toBe(false)
    expect(store.getState().error).toBe(GOAL_LOOP_COPY.actionFailed)
  })

  it('says what a schema refused, now that the routes let it through', async () => {
    const { store, refuse } = await openedOn('stopped')
    const message = '/decidedVia: Expected union value'
    const body: ReviveGoalLoopErrors[400] = {
      error: 'Bad Request',
      code: 'FST_ERR_VALIDATION',
      message,
    }
    refuse({ status: 400, body })
    expect(await store.revive()).toBe(false)
    expect(store.getState().error).toBe(message)
  })

  it('says why there is no loop to show, and keeps still when only the look was not noted', async () => {
    const group = await openedOn('needs', FAKE_GROUP_ID)
    expect(group.store.getState()).toMatchObject({ loaded: true, error: REFUSED.group })
    const gone = await openedOn('needs', 'gone')
    expect(gone.store.getState().error).toBe('There is no project gone.')
    const { store, refuse } = await openedOn('working')
    refuse({ status: 404, body: { error: REFUSED.loopMissing } })
    await store.noteLooked()
    expect(store.getState().error).toBeNull()
  })

  it('says on a change why it could not be read', async () => {
    const { store, refuse } = await openedOn('needs')
    refuse({ status: 500, body: { error: 'The repository could not be read.' } })
    await store.readDiff({ from: 'a', commit: 'b' })
    expect(store.getState().diffs['a..b']).toEqual({
      state: 'failed',
      error: 'The repository could not be read.',
    })
  })
})
