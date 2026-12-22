import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeploymentRun } from 'thefactory-tools/types'
import { OSC_RECIPE, OSC_STEPS, T0, runAt } from '../utils/testUtils/deploymentFakes'

const api = vi.hoisted(() => ({
  checkDeploymentSignIn: vi.fn(),
  checkGroupDeploymentSignIn: vi.fn(),
  answerDeploymentVersion: vi.fn(),
  confirmDeploymentStep: vi.fn(),
  getDeploymentPackage: vi.fn(),
  getDeploymentRecipe: vi.fn(),
  getDeploymentStepLog: vi.fn(),
  listDeployments: vi.fn(),
  listGroupDeployments: vi.fn(),
  retryDeploymentStep: vi.fn(),
  revealDeploymentOutput: vi.fn(),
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

describe('reading the package a publish puts out', () => {
  const pkg = (version: string) => ({ name: 'video', version, source: 'clone' as const })

  it('keeps each project’s package, null when it has none', async () => {
    const store = new DeploymentStore(GROUP, () => 'web')
    expect(store.getState().packages).toEqual({})
    api.getDeploymentPackage.mockImplementation(async (id: string) =>
      id === 'web' ? null : pkg('0.3.0'),
    )
    await store.readPackage('compass-be')
    await store.readPackage('web')
    expect(store.getState().packages).toEqual({ 'compass-be': pkg('0.3.0'), web: null })
    expect(api.getDeploymentPackage.mock.calls).toEqual([['compass-be'], ['web']])
  })

  it('leaves it unread when the read fails, and drops a read a newer one overtook', async () => {
    const store = new DeploymentStore(PROJECT, () => 'web')
    api.getDeploymentPackage.mockRejectedValueOnce(refusal(500, 'Disk full.'))
    await store.readPackage('compass-be')
    expect(store.getState().packages).toEqual({})
    expect(store.getState().error).toBeNull()

    const slow = deferred<ReturnType<typeof pkg>>()
    api.getDeploymentPackage.mockReturnValueOnce(slow.promise).mockResolvedValueOnce(pkg('0.4.0'))
    const first = store.readPackage('compass-be')
    await store.readPackage('compass-be')
    slow.resolve(pkg('0.3.0'))
    await first
    expect(store.getState().packages['compass-be']).toEqual(pkg('0.4.0'))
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

describe('answering a version ask', () => {
  const asking = (): DeploymentRun =>
    runAt(1, 'waiting', {
      status: 'awaiting-confirmation',
      pendingVersion: {
        stepId: 'slack-tests',
        branch: 'dev',
        targets: [
          { label: 'App', version: '5.16.13', build: 115, next: '5.16.14', nextBuild: 116 },
        ],
        askedAt: T0,
      },
    })

  it('sends the versions picked, the run going on at once', async () => {
    const store = await storeWith([asking()])
    const sent = deferred<DeploymentRun>()
    api.answerDeploymentVersion.mockReturnValueOnce(sent.promise)
    const going = store.answerVersion('run-1', 'slack-tests', [
      { label: 'App', version: '5.16.14' },
    ])
    expect(store.shownRuns()[0]!.status).toBe('running')
    expect(api.answerDeploymentVersion).toHaveBeenCalledWith('run-1', {
      stepId: 'slack-tests',
      versions: [{ label: 'App', version: '5.16.14' }],
      decidedVia: 'web',
    })
    sent.resolve(runAt(2, 'running'))
    expect(await going).toBe(true)
  })

  it('builds the current version again with no versions, and asks nothing of a step not asking', async () => {
    const store = await storeWith([asking()])
    api.answerDeploymentVersion.mockResolvedValueOnce(runAt(2, 'running'))
    expect(await store.answerVersion('run-1', 'slack-tests')).toBe(true)
    expect(api.answerDeploymentVersion).toHaveBeenCalledWith('run-1', {
      stepId: 'slack-tests',
      decidedVia: 'web',
    })
    expect(await store.answerVersion('run-1', 'release')).toBe(false)
    expect(api.answerDeploymentVersion).toHaveBeenCalledTimes(1)
  })
})

describe('showing a built file in Finder', () => {
  it('shows it as shown at once, and keeps it so once the host showed it', async () => {
    const store = await storeWith([])
    const sent = deferred<{ revealed: true }>()
    api.revealDeploymentOutput.mockReturnValueOnce(sent.promise)
    const going = store.revealOutput('run-1', 'test-apk', 'out/a.apk')
    expect(store.getState().reveals['run-1:test-apk:out/a.apk']).toEqual({ shown: true })
    expect(api.revealDeploymentOutput).toHaveBeenCalledWith('run-1', 'test-apk', 'out/a.apk')
    sent.resolve({ revealed: true })
    expect(await going).toBe(true)
    expect(store.getState().reveals['run-1:test-apk:out/a.apk']).toEqual({ shown: true })
  })

  it('puts the refusal on that file’s line, and clears it on the next press', async () => {
    const store = await storeWith([])
    api.revealDeploymentOutput.mockRejectedValueOnce(
      refusal(409, 'Rebuilt since — open the newest deployment’s build.'),
    )
    expect(await store.revealOutput('run-1', 'test-apk', 'out/a.apk')).toBe(false)
    expect(store.getState().reveals['run-1:test-apk:out/a.apk']).toEqual({
      error: 'Rebuilt since — open the newest deployment’s build.',
    })
    expect(store.getState().error).toBeNull()
    const again = deferred<{ revealed: true }>()
    api.revealDeploymentOutput.mockReturnValueOnce(again.promise)
    const going = store.revealOutput('run-1', 'test-apk', 'out/a.apk')
    expect(store.getState().reveals['run-1:test-apk:out/a.apk']).toEqual({ shown: true })
    again.resolve({ revealed: true })
    await going
  })

  it('says it could not show it when the failure names nothing', async () => {
    const store = await storeWith([])
    api.revealDeploymentOutput.mockRejectedValueOnce({})
    await store.revealOutput('run-1', 'event-apk', 'out/b.apk')
    expect(store.getState().reveals['run-1:event-apk:out/b.apk']).toEqual({
      error: 'Could not show it in Finder.',
    })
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

  it('sends the version picked, and the dry run only when asked', async () => {
    const store = await storeWith([])
    api.startDeployment.mockResolvedValue(runAt(0, 'running', { status: 'succeeded' }))
    await store.start('compass-be', {
      title: 't',
      skipStepIds: [],
      agent: {},
      release: { version: 'minor', dryRun: false },
    })
    expect(api.startDeployment).toHaveBeenLastCalledWith('compass-be', {
      version: 'minor',
      decidedVia: 'web',
    })
    await store.start('compass-be', {
      title: 't',
      skipStepIds: [],
      agent: {},
      release: { version: '2.0.0-rc.1', dryRun: true },
    })
    expect(api.startDeployment).toHaveBeenLastCalledWith('compass-be', {
      version: '2.0.0-rc.1',
      dryRun: true,
      decidedVia: 'web',
    })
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

describe('asking for a sign-in before a start', () => {
  const need = {
    provider: 'aws',
    reason: 'Sign in to AWS to start: this deployment checks its deploy there.',
    neededUntil: T0 + 3_600_000,
  }
  const signInRefusal = () =>
    Object.assign(new Error(need.reason), {
      isAxiosError: true,
      response: { status: 409, data: { error: need.reason, signIn: need } },
    })

  it('checks a project start with its skips, keeping the newest answer and none on a failure', async () => {
    const store = await storeWith([])
    const first = deferred<unknown>()
    api.checkDeploymentSignIn.mockReturnValueOnce(first.promise).mockResolvedValueOnce(null)
    const overtaken = store.checkSignIn([{ projectId: 'compass-be', skipStepIds: ['slack-tests'] }])
    await store.checkSignIn([{ projectId: 'compass-be', skipStepIds: [] }])
    first.resolve(need)
    await overtaken
    expect(store.getState().signInNeed).toBeNull()
    expect(api.checkDeploymentSignIn).toHaveBeenNthCalledWith(1, 'compass-be', {
      skipStepIds: ['slack-tests'],
    })
    expect(api.checkDeploymentSignIn).toHaveBeenNthCalledWith(2, 'compass-be', {})
    api.checkDeploymentSignIn.mockResolvedValueOnce(need)
    await store.checkSignIn([{ projectId: 'compass-be' }])
    expect(store.getState().signInNeed).toEqual(need)
    api.checkDeploymentSignIn.mockRejectedValueOnce(new Error('offline'))
    await store.checkSignIn([{ projectId: 'compass-be' }])
    expect(store.getState().signInNeed).toBeUndefined()
    const late = deferred<unknown>()
    api.checkDeploymentSignIn.mockReturnValueOnce(late.promise).mockResolvedValueOnce(null)
    const failing = store.checkSignIn([{ projectId: 'compass-be' }])
    await store.checkSignIn([{ projectId: 'compass-be' }])
    late.reject(new Error('late'))
    await failing
    expect(store.getState().signInNeed).toBeNull()
  })

  it('checks a group start as one, and nothing to check with nothing picked', async () => {
    const store = await storeWith([], GROUP)
    api.checkGroupDeploymentSignIn.mockResolvedValueOnce(need)
    await store.checkSignIn([
      { projectId: 'compass-be', skipStepIds: ['slack-tests'] },
      { projectId: 'web' },
    ])
    expect(api.checkGroupDeploymentSignIn).toHaveBeenCalledWith('osc', {
      projects: [{ projectId: 'compass-be', skipStepIds: ['slack-tests'] }, { projectId: 'web' }],
    })
    expect(store.getState().signInNeed).toEqual(need)
    await store.checkSignIn([])
    expect(store.getState().signInNeed).toBeNull()
    expect(api.checkGroupDeploymentSignIn).toHaveBeenCalledTimes(1)
  })

  it('asks for the sign-in a check found instead of starting, then starts once signed in', async () => {
    const store = await storeWith([])
    api.checkDeploymentSignIn.mockResolvedValueOnce(need)
    await store.checkSignIn([{ projectId: 'compass-be' }])
    const input = {
      title: 'compass-be',
      skipStepIds: ['slack-tests'],
      agent: { runner: 'api' as const },
    }
    expect(await store.start('compass-be', input)).toBeUndefined()
    expect(api.startDeployment).not.toHaveBeenCalled()
    expect(store.shownRuns()).toEqual([])
    expect(store.getState().signInAsk).toEqual({
      need,
      start: { kind: 'project', projectId: 'compass-be', ...input },
    })
    const started = runAt(0, 'running', { id: 'new' })
    api.startDeployment.mockResolvedValueOnce(started)
    expect(await store.resumeStart()).toBe(true)
    expect(api.startDeployment).toHaveBeenCalledWith('compass-be', {
      runner: 'api',
      skipStepIds: ['slack-tests'],
      decidedVia: 'web',
    })
    expect(store.getState().signInAsk).toBeUndefined()
    expect(store.shownRuns().map((r) => r.id)).toEqual(['new'])
    expect(await store.resumeStart()).toBe(false)
  })

  it('asks for the sign-in a refusal names, with no error, and can be left', async () => {
    const store = await storeWith([])
    api.startDeployment.mockRejectedValueOnce(signInRefusal())
    expect(
      await store.start('compass-be', { title: 't', skipStepIds: [], agent: {} }),
    ).toBeUndefined()
    expect(store.getState()).toMatchObject({ error: null, signInAsk: { need }, signInNeed: need })
    expect(store.shownRuns()).toEqual([])
    store.dismissSignInAsk()
    expect(store.getState().signInAsk).toBeUndefined()
    store.dismissSignInAsk()
    expect(store.getState().signInAsk).toBeUndefined()
  })

  it('asks a group start for the one sign-in, then starts every project once signed in', async () => {
    const store = await storeWith([], GROUP)
    const projects = [{ projectId: 'compass-be', title: 'compass-be', skipStepIds: [] }]
    api.checkGroupDeploymentSignIn.mockResolvedValueOnce(need)
    await store.checkSignIn([{ projectId: 'compass-be' }])
    expect(await store.startGroup({ projects, agent: {} })).toBe(false)
    expect(api.startGroupDeployment).not.toHaveBeenCalled()
    expect(store.getState().signInAsk).toEqual({
      need,
      start: { kind: 'group', projects, agent: {} },
    })
    const groupRun = { id: 'g1', groupId: 'osc', runIds: ['be-run'], createdAt: T0 }
    api.startGroupDeployment.mockResolvedValueOnce({
      groupRun,
      runs: [runAt(0, 'running', { id: 'be-run', groupRunId: 'g1' })],
    })
    expect(await store.resumeStart()).toBe(true)
    expect(api.startGroupDeployment).toHaveBeenCalledTimes(1)
    api.startGroupDeployment.mockRejectedValueOnce(signInRefusal())
    const again = await storeWith([], GROUP)
    expect(await again.startGroup({ projects, agent: {} })).toBe(false)
    expect(again.getState()).toMatchObject({ error: null, signInAsk: { need } })
  })
})

describe('starting a project again in its group deployment', () => {
  const groupRun = { id: 'g1', groupId: 'osc', runIds: ['be-run', 'web-run'], createdAt: T0 }

  it('shows the new run in the stopped one’s place at once, and puts it there in the group', async () => {
    api.listGroupDeployments.mockResolvedValue([groupRun])
    const stopped = runAt(3, 'failed', { id: 'be-run', groupRunId: 'g1', status: 'stopped' })
    const web = runAt(2, 'running', { id: 'web-run', projectId: 'web', groupRunId: 'g1' })
    const store = await storeWith([stopped, web], GROUP)
    const answer = deferred<DeploymentRun>()
    api.startDeployment.mockReturnValueOnce(answer.promise)
    const going = store.start('compass-be', {
      title: 'compass-be',
      skipStepIds: [],
      agent: {},
      groupRunId: 'g1',
    })
    expect(store.shownRuns().find((r) => r.id.startsWith('starting-'))).toMatchObject({
      groupRunId: 'g1',
    })
    answer.resolve(runAt(0, 'running', { id: 'be-2', groupRunId: 'g1' }))
    await going
    expect(api.startDeployment).toHaveBeenCalledWith('compass-be', {
      groupRunId: 'g1',
      decidedVia: 'web',
    })
    expect(store.getState().groupRuns).toEqual([
      { ...groupRun, runIds: ['be-2', 'web-run'], earlierRunIds: ['be-run'] },
    ])
  })

  it('starts again even with a sign-in check that found one, leaving the backend to say', async () => {
    api.listGroupDeployments.mockResolvedValue([groupRun, { ...groupRun, id: 'g0' }])
    const stopped = runAt(3, 'failed', { id: 'be-run', groupRunId: 'g1', status: 'stopped' })
    const store = await storeWith([stopped], GROUP)
    api.checkGroupDeploymentSignIn.mockResolvedValueOnce({
      provider: 'aws',
      reason: 'r',
      neededUntil: 1,
    })
    await store.checkSignIn([{ projectId: 'web' }])
    api.startDeployment.mockResolvedValueOnce(
      runAt(0, 'running', { id: 'be-run', groupRunId: 'g1' }),
    )
    await store.start('compass-be', { title: 't', skipStepIds: [], agent: {}, groupRunId: 'g1' })
    expect(api.startDeployment).toHaveBeenCalledTimes(1)
    expect(store.getState().groupRuns[0]).toEqual(groupRun)
    expect(store.getState().groupRuns[1]).toEqual({ ...groupRun, id: 'g0' })
  })

  it('adds the new run to a group it had no run in', async () => {
    api.listGroupDeployments.mockResolvedValue([{ ...groupRun, runIds: ['web-run'] }])
    const store = await storeWith([], GROUP)
    api.startDeployment.mockResolvedValueOnce(runAt(0, 'running', { id: 'be-2', groupRunId: 'g1' }))
    await store.start('compass-be', { title: 't', skipStepIds: [], agent: {}, groupRunId: 'g1' })
    expect(store.getState().groupRuns[0]!.runIds).toEqual(['web-run', 'be-2'])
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

  it('asks to carry on past a failed CI wait, though it is required', async () => {
    const failedCi = runAt(5, 'failed', { status: 'failed' })
    const store = await storeWith([failedCi])
    api.skipDeploymentStep.mockResolvedValueOnce({
      ...failedCi,
      pendingSkip: { stepId: 'ci-dev', error: 'CI failed on dev: Playwright.', askedAt: T0 },
      updatedAt: T0 + 5000,
    })
    expect(await store.askCarryOn('run-1', 'ci-dev')).toBe(true)
    expect(api.skipDeploymentStep).toHaveBeenCalledWith('run-1', {
      stepId: 'ci-dev',
      decidedVia: 'web',
    })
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
