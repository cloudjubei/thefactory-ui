import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeploymentRun } from 'thefactory-tools/types'
import { OSC_RECIPE, OSC_STEPS, T0, runAt } from '../utils/testUtils/deploymentFakes'

const api = vi.hoisted(() => ({
  confirmDeploymentStep: vi.fn(),
  getDeploymentRecipe: vi.fn(),
  getDeploymentStepLog: vi.fn(),
  listDeployments: vi.fn(),
  listGroupDeployments: vi.fn(),
  retryDeploymentStep: vi.fn(),
  saveDeploymentRecipe: vi.fn(),
  skipDeploymentStep: vi.fn(),
  startDeployment: vi.fn(),
  startGroupDeployment: vi.fn(),
  stopDeployment: vi.fn(),
}))

vi.mock('../api/deploymentsApi', () => api)

import { DeploymentStore } from './deploymentStore'

const SHA = 'c0ffee'.padEnd(40, '0')
const PROJECT = { kind: 'project' as const, projectId: 'compass-be' }
const GROUP = { kind: 'group' as const, groupId: 'osc', projectIds: ['compass-be', 'web'] }

const awaiting = (over: Partial<DeploymentRun> = {}): DeploymentRun =>
  runAt(4, 'waiting', {
    status: 'awaiting-confirmation',
    pendingConfirmation: {
      stepId: 'push-dev',
      what: 'Pushes dev.',
      branch: 'dev',
      sha: SHA,
      commits: [],
    },
    ...over,
  })

const failedOptional = (over: Partial<DeploymentRun> = {}): DeploymentRun =>
  runAt(1, 'failed', { status: 'failed', ...over })

const asked = (): DeploymentRun =>
  failedOptional({
    pendingSkip: {
      stepId: 'slack-tests',
      error: 'Tests: 4 failing',
      next: 'npm run release:prepare',
      askedAt: T0,
    },
    updatedAt: T0 + 2000,
  })

/** A promise and the hands that settle it. */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const refusal = (status: number, error: string) =>
  Object.assign(new Error(error), { isAxiosError: true, response: { status, data: { error } } })

async function storeWith(runs: DeploymentRun[], owner: typeof PROJECT | typeof GROUP = PROJECT) {
  api.listDeployments.mockImplementation(async (projectId: string) =>
    runs.filter((r) => r.projectId === projectId),
  )
  const store = new DeploymentStore(
    owner,
    () => 'web',
    () => T0 + 60_000,
  )
  await store.refresh()
  return store
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.getDeploymentRecipe.mockResolvedValue(OSC_RECIPE)
  api.listDeployments.mockResolvedValue([])
  api.listGroupDeployments.mockResolvedValue([])
})

describe('reading', () => {
  it('reads each project’s recipe and runs, and a group’s group runs', async () => {
    const groupRun = { id: 'g1', groupId: 'osc', runIds: [], createdAt: T0 }
    api.listGroupDeployments.mockResolvedValue([groupRun])
    api.getDeploymentRecipe.mockImplementation(async (id: string) =>
      id === 'web' ? null : OSC_RECIPE,
    )
    const store = await storeWith([runAt(2, 'running')], GROUP)
    const state = store.getState()
    expect(state.recipes).toEqual({ 'compass-be': OSC_RECIPE, web: null })
    expect(Object.keys(state.runs)).toEqual(['run-1'])
    expect(state.groupRuns).toEqual([groupRun])
    expect(state.loaded).toBe(true)
    expect(api.listGroupDeployments).toHaveBeenCalledWith('osc')
  })

  it('does not read group runs for a project', async () => {
    await storeWith([])
    expect(api.listGroupDeployments).not.toHaveBeenCalled()
  })

  it('says why a read failed, and drops a read a newer one overtook', async () => {
    const store = new DeploymentStore(PROJECT, () => 'web')
    api.getDeploymentRecipe.mockRejectedValueOnce(refusal(500, 'Disk full.'))
    await store.refresh()
    expect(store.getState()).toMatchObject({ loaded: true, error: 'Disk full.' })

    const slow = deferred<DeploymentRun[]>()
    api.listDeployments
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce([runAt(3, 'running', { updatedAt: T0 + 9 })])
    const first = store.refresh()
    await store.refresh()
    slow.resolve([])
    await first
    expect(store.getState().runs['run-1']?.cursor).toBe(3)

    const failing = deferred<DeploymentRun[]>()
    api.listDeployments.mockReturnValueOnce(failing.promise).mockResolvedValueOnce([])
    const overtaken = store.refresh()
    await store.refresh()
    failing.reject(new Error('late'))
    await overtaken
    expect(store.getState().error).toBeNull()
  })
})

describe('what the socket says', () => {
  it('keeps the owner’s runs, newest version, and watches the ones going on', async () => {
    const store = await storeWith([])
    const heard = vi.fn()
    store.subscribe(heard)
    store.onRun(runAt(2, 'running', { updatedAt: T0 + 10 }))
    store.onRun(runAt(1, 'running', { updatedAt: T0 + 5 }))
    store.onRun(runAt(2, 'running', { projectId: 'other', id: 'x' }))
    expect(store.getState().runs['run-1']?.cursor).toBe(2)
    expect(store.getState().runs.x).toBeUndefined()
    expect(store.getState().watched).toEqual(['run-1'])
    store.onRun(runAt(3, 'running', { updatedAt: T0 + 20 }))
    expect(store.getState().watched).toEqual(['run-1'])
    store.onRun(runAt(8, 'pending', { id: 'ended', status: 'succeeded' }))
    expect(store.getState().watched).toEqual(['run-1'])
    expect(heard).toHaveBeenCalledTimes(3)
  })

  it('keeps a group run of its own group only, newest first', async () => {
    const store = await storeWith([], GROUP)
    store.onGroupRun({ id: 'a', groupId: 'osc', runIds: [], createdAt: T0 })
    store.onGroupRun({ id: 'b', groupId: 'osc', runIds: [], createdAt: T0 + 1 })
    store.onGroupRun({ id: 'a', groupId: 'osc', runIds: ['r'], createdAt: T0 })
    store.onGroupRun({ id: 'c', groupId: 'other', runIds: [], createdAt: T0 })
    expect(store.getState().groupRuns.map((g) => g.id)).toEqual(['a', 'b'])
    const project = await storeWith([])
    project.onGroupRun({ id: 'a', groupId: 'osc', runIds: [], createdAt: T0 })
    expect(project.getState().groupRuns).toEqual([])
  })

  it('streams output into a log being shown, and reads it again across a gap', async () => {
    const store = await storeWith([])
    store.onOutput({ runId: 'r', stepId: 's', attempt: 1, offset: 0, chunk: 'ignored' })
    expect(store.getState().logs).toEqual({})
    api.getDeploymentStepLog.mockResolvedValueOnce({ attempt: 1, from: 0, size: 3, text: 'abc' })
    await store.readLog('r', 's', 1)
    store.onOutput({ runId: 'r', stepId: 's', attempt: 1, offset: 3, chunk: 'd' })
    expect(store.getState().logs['r:s:1']).toEqual({ text: 'abcd', size: 4 })
    const before = store.getState()
    store.onOutput({ runId: 'r', stepId: 's', attempt: 1, offset: 0, chunk: 'ab' })
    expect(store.getState()).toBe(before)
    api.getDeploymentStepLog.mockResolvedValueOnce({
      attempt: 1,
      from: 0,
      size: 9,
      text: 'abcdefghi',
    })
    store.onOutput({ runId: 'r', stepId: 's', attempt: 1, offset: 7, chunk: 'hi' })
    await vi.waitFor(() => expect(store.getState().logs['r:s:1']?.text).toBe('abcdefghi'))
    expect(api.getDeploymentStepLog).toHaveBeenLastCalledWith('r', 's', { attempt: 1 })
  })
})

describe('reading a log', () => {
  it('reads one attempt once at a time, and never before a step ran', async () => {
    const store = await storeWith([])
    await store.readLog('r', 's', 0)
    expect(api.getDeploymentStepLog).not.toHaveBeenCalled()
    const slow = deferred<{ attempt: number; from: number; size: number; text: string }>()
    api.getDeploymentStepLog.mockReturnValueOnce(slow.promise)
    const first = store.readLog('r', 's', 1)
    await store.readLog('r', 's', 1)
    slow.resolve({ attempt: 1, from: 0, size: 1, text: 'x' })
    await first
    expect(api.getDeploymentStepLog).toHaveBeenCalledTimes(1)
  })

  it('says why a log could not be read, and can read it again', async () => {
    const store = await storeWith([])
    api.getDeploymentStepLog.mockRejectedValueOnce(new Error('gone'))
    await store.readLog('r', 's', 1)
    expect(store.getState().error).toBe('gone')
    store.dismissError()
    expect(store.getState().error).toBeNull()
    store.dismissError()
    api.getDeploymentStepLog.mockResolvedValueOnce({ attempt: 1, from: 0, size: 1, text: 'x' })
    await store.readLog('r', 's', 1)
    expect(store.getState().logs['r:s:1']?.text).toBe('x')
  })
})

describe('saving the recipe', () => {
  it('keeps the saved recipe', async () => {
    const store = await storeWith([])
    const saved = { ...OSC_RECIPE, updatedAt: T0 + 5 }
    api.saveDeploymentRecipe.mockResolvedValueOnce(saved)
    expect(await store.saveRecipe('compass-be', OSC_STEPS)).toBe(true)
    expect(api.saveDeploymentRecipe).toHaveBeenCalledWith('compass-be', OSC_STEPS)
    expect(store.getState()).toMatchObject({ savingRecipe: false, recipeProblems: [] })
    expect(store.getState().recipes['compass-be']).toBe(saved)
  })

  it('shows a refusal’s problems one by one, and another failure whole', async () => {
    const store = await storeWith([])
    api.saveDeploymentRecipe.mockRejectedValueOnce(
      refusal(
        400,
        'Step "a": a push step needs "branch". Step "b": needs a checkout step before it.',
      ),
    )
    expect(await store.saveRecipe('compass-be', [])).toBe(false)
    expect(store.getState().recipeProblems).toEqual([
      'Step "a": a push step needs "branch".',
      'Step "b": needs a checkout step before it.',
    ])
    store.clearRecipeProblems()
    expect(store.getState().recipeProblems).toEqual([])
    const before = store.getState()
    store.clearRecipeProblems()
    expect(store.getState()).toBe(before)
    api.saveDeploymentRecipe.mockRejectedValueOnce(refusal(500, 'Disk full. Try later.'))
    await store.saveRecipe('compass-be', [])
    expect(store.getState().recipeProblems).toEqual(['Disk full. Try later.'])
  })

  it('saves once at a time', async () => {
    const store = await storeWith([])
    const slow = deferred<typeof OSC_RECIPE>()
    api.saveDeploymentRecipe.mockReturnValueOnce(slow.promise)
    const first = store.saveRecipe('compass-be', OSC_STEPS)
    expect(await store.saveRecipe('compass-be', OSC_STEPS)).toBe(false)
    slow.resolve(OSC_RECIPE)
    expect(await first).toBe(true)
    expect(api.saveDeploymentRecipe).toHaveBeenCalledTimes(1)
  })
})

describe('starting a project’s deployment', () => {
  const agent = { runner: 'cli' as const, cliTool: 'claude', model: 'opus' }

  it('shows the start at once, sends the skips and the agent, and keeps the run it got', async () => {
    const store = await storeWith([])
    const started = runAt(0, 'running', { id: 'new' })
    const answer = deferred<DeploymentRun>()
    api.startDeployment.mockReturnValueOnce(answer.promise)
    const going = store.start('compass-be', {
      title: 'compass-be',
      skipStepIds: ['slack-tests'],
      agent,
    })
    expect(store.shownRuns().map((r) => r.id)).toEqual(['starting-compass-be-1'])
    expect(
      await store.start('compass-be', { title: 'compass-be', skipStepIds: [], agent: {} }),
    ).toBeUndefined()
    answer.resolve(started)
    expect(await going).toBe(started)
    expect(api.startDeployment).toHaveBeenCalledTimes(1)
    expect(api.startDeployment).toHaveBeenCalledWith('compass-be', {
      ...agent,
      skipStepIds: ['slack-tests'],
      decidedVia: 'web',
    })
    expect(store.shownRuns().map((r) => r.id)).toEqual(['new'])
    expect(store.getState().watched).toEqual(['new'])
  })

  it('sends no skips when none are off', async () => {
    const store = await storeWith([])
    api.startDeployment.mockResolvedValueOnce(runAt(0, 'running'))
    await store.start('compass-be', { title: 't', skipStepIds: [], agent: {} })
    expect(api.startDeployment).toHaveBeenCalledWith('compass-be', { decidedVia: 'web' })
  })

  it('takes the start back with why when refused', async () => {
    const store = await storeWith([])
    api.startDeployment.mockRejectedValueOnce(refusal(409, 'This project is already deploying.'))
    expect(
      await store.start('compass-be', { title: 't', skipStepIds: [], agent: {} }),
    ).toBeUndefined()
    expect(store.shownRuns()).toEqual([])
    expect(store.getState().error).toBe('This project is already deploying.')
  })

  it('starts nothing without a recipe or while one goes on', async () => {
    api.getDeploymentRecipe.mockResolvedValue(null)
    const none = await storeWith([])
    expect(
      await none.start('compass-be', { title: 't', skipStepIds: [], agent: {} }),
    ).toBeUndefined()
    api.getDeploymentRecipe.mockResolvedValue(OSC_RECIPE)
    const busy = await storeWith([runAt(2, 'running')])
    expect(
      await busy.start('compass-be', { title: 't', skipStepIds: [], agent: {} }),
    ).toBeUndefined()
    expect(api.startDeployment).not.toHaveBeenCalled()
  })
})

describe('starting a group deployment', () => {
  const projects = [
    { projectId: 'compass-be', title: 'compass-be', skipStepIds: ['slack-tests'] },
    { projectId: 'web', title: 'web', skipStepIds: [] },
  ]

  it('starts the projects that can, shown at once, and keeps the ones that could not with why', async () => {
    const store = await storeWith([], GROUP)
    const groupRun = { id: 'g1', groupId: 'osc', runIds: ['be-run'], createdAt: T0 }
    const answer = deferred<unknown>()
    api.startGroupDeployment.mockReturnValueOnce(answer.promise)
    const going = store.startGroup({ projects, agent: { runner: 'api' } })
    expect(
      store
        .shownRuns()
        .map((r) => r.projectId)
        .sort(),
    ).toEqual(['compass-be', 'web'])
    answer.resolve({
      groupRun,
      runs: [runAt(0, 'running', { id: 'be-run', groupRunId: 'g1' })],
      notStarted: [{ projectId: 'web', reason: 'Its recipe has no steps.' }],
    })
    expect(await going).toBe(true)
    expect(api.startGroupDeployment).toHaveBeenCalledWith('osc', {
      runner: 'api',
      projects: [{ projectId: 'compass-be', skipStepIds: ['slack-tests'] }, { projectId: 'web' }],
      decidedVia: 'web',
    })
    expect(store.shownRuns().map((r) => r.id)).toEqual(['be-run'])
    expect(store.getState()).toMatchObject({
      groupRuns: [groupRun],
      watched: ['be-run'],
      notStarted: [{ projectId: 'web', reason: 'Its recipe has no steps.' }],
    })
  })

  it('reads the projects not started off the group run, else none', async () => {
    const store = await storeWith([], GROUP)
    const notStarted = [{ projectId: 'web', reason: 'Already deploying.' }]
    api.startGroupDeployment.mockResolvedValueOnce({
      groupRun: { id: 'g1', groupId: 'osc', runIds: [], createdAt: T0, notStarted },
      runs: [],
    })
    await store.startGroup({ projects, agent: {} })
    expect(store.getState().notStarted).toEqual(notStarted)
    api.startGroupDeployment.mockResolvedValueOnce({
      groupRun: { id: 'g2', groupId: 'osc', runIds: [], createdAt: T0 },
      runs: [],
    })
    await store.startGroup({ projects, agent: {} })
    expect(store.getState().notStarted).toEqual([])
    expect(store.getState().groupRuns.map((g) => g.id)).toEqual(['g2', 'g1'])
  })

  it('takes every start back with why when none could start', async () => {
    const store = await storeWith([], GROUP)
    api.startGroupDeployment.mockRejectedValueOnce(refusal(409, 'No project could start.'))
    expect(await store.startGroup({ projects, agent: {} })).toBe(false)
    expect(store.shownRuns()).toEqual([])
    expect(store.getState().error).toBe('No project could start.')
  })

  it('leaves out projects with no recipe or going on, and starts nothing for a project page', async () => {
    api.getDeploymentRecipe.mockImplementation(async (id: string) =>
      id === 'web' ? null : OSC_RECIPE,
    )
    const store = await storeWith([runAt(2, 'running')], GROUP)
    expect(await store.startGroup({ projects, agent: {} })).toBe(false)
    const project = await storeWith([])
    expect(await project.startGroup({ projects, agent: {} })).toBe(false)
    expect(api.startGroupDeployment).not.toHaveBeenCalled()
  })
})

describe('confirming', () => {
  it('sends the commit the backend says the step waits on, and shows it going on at once', async () => {
    const store = await storeWith([awaiting()])
    const answer = deferred<DeploymentRun>()
    api.confirmDeploymentStep.mockReturnValueOnce(answer.promise)
    const going = store.confirm('run-1', 'push-dev')
    expect(store.shownRuns()[0]!.status).toBe('running')
    answer.resolve(runAt(5, 'waiting', { updatedAt: T0 + 9000 }))
    expect(await going).toBe(true)
    expect(api.confirmDeploymentStep).toHaveBeenCalledWith('run-1', {
      stepId: 'push-dev',
      sha: SHA,
      decidedVia: 'web',
    })
    expect(store.shownRuns()[0]!.cursor).toBe(5)
  })

  it('sends nothing for a step the run does not wait on, or a run not held', async () => {
    const store = await storeWith([awaiting()])
    expect(await store.confirm('run-1', 'merge-staging')).toBe(false)
    expect(await store.confirm('missing', 'push-dev')).toBe(false)
    const going = await storeWith([runAt(2, 'running')])
    expect(await going.confirm('run-1', 'push-dev')).toBe(false)
    expect(api.confirmDeploymentStep).not.toHaveBeenCalled()
  })

  it('sends a repeated click once', async () => {
    const store = await storeWith([awaiting()])
    const answer = deferred<DeploymentRun>()
    api.confirmDeploymentStep.mockReturnValueOnce(answer.promise)
    const first = store.confirm('run-1', 'push-dev')
    expect(await store.confirm('run-1', 'push-dev')).toBe(false)
    answer.resolve(runAt(5, 'running', { updatedAt: T0 + 9000 }))
    await first
    expect(api.confirmDeploymentStep).toHaveBeenCalledTimes(1)
  })

  it('puts the confirmation back with why when refused', async () => {
    const store = await storeWith([awaiting()])
    api.confirmDeploymentStep.mockRejectedValueOnce(
      refusal(409, 'What you confirmed is no longer what would be pushed.'),
    )
    expect(await store.confirm('run-1', 'push-dev')).toBe(false)
    expect(store.shownRuns()[0]!.status).toBe('awaiting-confirmation')
    expect(store.getState()).toMatchObject({
      pending: [],
      error: 'What you confirmed is no longer what would be pushed.',
    })
  })
})

describe('retrying', () => {
  it('runs the failed step again at once', async () => {
    const store = await storeWith([failedOptional()])
    api.retryDeploymentStep.mockResolvedValueOnce(runAt(1, 'running', { updatedAt: T0 + 9000 }))
    const going = store.retry('run-1', 'slack-tests')
    expect(store.shownRuns()[0]!.status).toBe('running')
    expect(await going).toBe(true)
    expect(api.retryDeploymentStep).toHaveBeenCalledWith('run-1', {
      stepId: 'slack-tests',
      decidedVia: 'web',
    })
  })
})

describe('carrying on', () => {
  it('asks once on the first click: the run stays failed with the ask shown', async () => {
    const store = await storeWith([failedOptional()])
    const answer = deferred<DeploymentRun>()
    api.skipDeploymentStep.mockReturnValueOnce(answer.promise)
    const going = store.askCarryOn('run-1', 'slack-tests')
    expect(store.shownRuns()[0]!.pendingSkip?.stepId).toBe('slack-tests')
    expect(store.shownRuns()[0]!.status).toBe('failed')
    expect(await store.askCarryOn('run-1', 'slack-tests')).toBe(false)
    answer.resolve(asked())
    expect(await going).toBe(true)
    expect(api.skipDeploymentStep).toHaveBeenCalledTimes(1)
    expect(api.skipDeploymentStep).toHaveBeenCalledWith('run-1', {
      stepId: 'slack-tests',
      decidedVia: 'web',
    })
  })

  it('never asks again once the backend asked', async () => {
    const store = await storeWith([asked()])
    expect(await store.askCarryOn('run-1', 'slack-tests')).toBe(true)
    expect(api.skipDeploymentStep).not.toHaveBeenCalled()
  })

  it('offers no carry-on past a required step, a run not failed, or another step', async () => {
    const store = await storeWith([runAt(2, 'failed', { status: 'failed' })])
    expect(await store.askCarryOn('run-1', 'release')).toBe(false)
    expect(await store.askCarryOn('run-1', 'slack-tests')).toBe(false)
    expect(await store.askCarryOn('missing', 'release')).toBe(false)
    const going = await storeWith([runAt(1, 'running')])
    expect(await going.askCarryOn('run-1', 'slack-tests')).toBe(false)
    expect(api.skipDeploymentStep).not.toHaveBeenCalled()
  })

  it('carries on on the second click only once the backend itself asked', async () => {
    const store = await storeWith([failedOptional()])
    expect(await store.carryOn('run-1', 'slack-tests')).toBe(false)
    expect(api.skipDeploymentStep).not.toHaveBeenCalled()

    const shown = deferred<DeploymentRun>()
    api.skipDeploymentStep.mockReturnValueOnce(shown.promise)
    const asking = store.askCarryOn('run-1', 'slack-tests')
    expect(store.shownRuns()[0]!.pendingSkip).toBeDefined()
    expect(await store.carryOn('run-1', 'slack-tests')).toBe(false)
    expect(api.skipDeploymentStep).toHaveBeenCalledTimes(1)
    shown.resolve(asked())
    await asking

    api.skipDeploymentStep.mockResolvedValueOnce(runAt(2, 'running', { updatedAt: T0 + 9000 }))
    expect(await store.carryOn('run-1', 'slack-tests')).toBe(true)
    expect(api.skipDeploymentStep).toHaveBeenCalledTimes(2)
    expect(store.shownRuns()[0]!.cursor).toBe(2)
  })

  it('carries on past the step asked about only', async () => {
    const store = await storeWith([asked()])
    expect(await store.carryOn('run-1', 'release')).toBe(false)
    expect(api.skipDeploymentStep).not.toHaveBeenCalled()
  })
})

describe('stopping', () => {
  it('asks first: nothing stops on the first press', async () => {
    const store = await storeWith([runAt(2, 'running')])
    store.requestStop('run-1')
    expect(store.getState().stopAsked).toBe('run-1')
    expect(api.stopDeployment).not.toHaveBeenCalled()
    store.cancelStop()
    expect(store.getState().stopAsked).toBeUndefined()
    const before = store.getState()
    store.cancelStop()
    expect(store.getState()).toBe(before)
  })

  it('stops only the run asked about, once confirmed, at once', async () => {
    const store = await storeWith([runAt(2, 'running')])
    expect(await store.confirmStop('run-1')).toBe(false)
    store.requestStop('other')
    expect(await store.confirmStop('run-1')).toBe(false)
    expect(api.stopDeployment).not.toHaveBeenCalled()

    store.requestStop('run-1')
    const answer = deferred<DeploymentRun>()
    api.stopDeployment.mockReturnValueOnce(answer.promise)
    const going = store.confirmStop('run-1')
    expect(store.getState().stopAsked).toBeUndefined()
    expect(store.shownRuns()[0]!.status).toBe('stopped')
    expect(await store.confirmStop('run-1')).toBe(false)
    answer.resolve(runAt(2, 'failed', { status: 'stopped', updatedAt: T0 + 9000 }))
    expect(await going).toBe(true)
    expect(api.stopDeployment).toHaveBeenCalledTimes(1)
    expect(api.stopDeployment).toHaveBeenCalledWith('run-1', { decidedVia: 'web' })
  })

  it('takes the stop back with why when refused', async () => {
    const store = await storeWith([runAt(2, 'running')])
    store.requestStop('run-1')
    api.stopDeployment.mockRejectedValueOnce(refusal(409, 'That deployment has already ended.'))
    expect(await store.confirmStop('run-1')).toBe(false)
    expect(store.shownRuns()[0]!.status).toBe('running')
    expect(store.getState().error).toBe('That deployment has already ended.')
  })
})

describe('the clock', () => {
  it('reads the time from the system when none is given', () => {
    const store = new DeploymentStore(PROJECT, () => 'mobile')
    expect(store.shownRuns()).toEqual([])
  })
})
