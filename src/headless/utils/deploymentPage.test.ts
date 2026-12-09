import { describe, expect, it } from 'vitest'
import type { DeploymentRun } from 'thefactory-tools/types'
import { startingDeploymentRun } from './deployment'
import {
  deploymentGroupPageView,
  deploymentGroupRunStacks,
  deploymentProjectPageView,
  toggleDeploymentPick,
  toggleDeploymentPickSkip,
} from './deploymentPage'
import type { DeploymentGroupRunRecord } from './deploymentTypes'
import {
  NPM_RECIPE,
  ONE_STEP_RECIPE,
  OSC_RECIPE,
  OSC_STEPS,
  T0,
  runAt,
} from './testUtils/deploymentFakes'

const MIN = 60_000
const PROJECTS = [
  { id: 'be', title: 'compass-be' },
  { id: 'admin', title: 'compass-web-admin' },
  { id: 'games', title: 'WarGames' },
]
const NO_PICKS = { unpicked: [], skips: {} }

const run = (id: string, projectId: string, over: Partial<DeploymentRun> = {}, cursor = 2) =>
  runAt(cursor, 'running', { id, projectId, title: projectId, ...over })

describe('deploymentProjectPageView', () => {
  it('keeps the newest run as current with how it ended, the rest past, and the recipe to start', () => {
    const done = run('done', 'be', { status: 'succeeded', createdAt: T0 - 60 * MIN }, 8)
    const older = run('older', 'be', { status: 'succeeded', createdAt: T0 - 90 * MIN }, 8)
    const page = deploymentProjectPageView({
      recipe: OSC_RECIPE,
      runs: [older, done],
      skips: ['slack-tests'],
      now: T0,
    })
    expect(page.hasRecipe).toBe(true)
    expect(page.current).toMatchObject({ id: 'done', statusLabel: 'Done' })
    expect(page.restart).toBeUndefined()
    expect(page.recipeFolded).toBe(false)
    expect(page.recipe).toMatchObject({ runCount: 7, canStart: true })
    expect(page.past.map((r) => r.id)).toEqual(['older'])
    expect(
      deploymentProjectPageView({ recipe: OSC_RECIPE, runs: [], skips: [], now: T0 }).current,
    ).toBeUndefined()
  })

  it('puts the version picked on the publish step, from the version the runs before read', () => {
    const pick = { bump: 'major' as const, exact: '', dryRun: true }
    const released = runAt(4, 'pending', { id: 'r', status: 'succeeded' }, NPM_RECIPE)
    released.release = { package: 'p', version: '1.2.3', url: 'u', tag: 't', branch: 'main' }
    const page = deploymentProjectPageView({
      recipe: NPM_RECIPE,
      runs: [released],
      skips: [],
      now: T0,
      release: pick,
    })
    expect(page.recipe.release).toMatchObject({ from: '1.2.3', to: '2.0.0', dryRun: true })
    expect(page.recipe.startLabel).toBe('Dry run · 4 steps')
    const fresh = deploymentProjectPageView({
      recipe: NPM_RECIPE,
      runs: [],
      skips: [],
      now: T0,
      release: pick,
    })
    expect(fresh.recipe.release).not.toHaveProperty('from')
    expect(
      deploymentProjectPageView({ recipe: NPM_RECIPE, runs: [], skips: [], now: T0 }).recipe,
    ).not.toHaveProperty('release')
  })

  it('moves from the version the package holds now once read, over the runs’ guess', () => {
    const pick = { bump: 'minor' as const, exact: '', dryRun: false }
    const released = runAt(4, 'pending', { id: 'r', status: 'succeeded' }, NPM_RECIPE)
    released.release = { package: 'p', version: '1.2.3', url: 'u', tag: 't', branch: 'main' }
    const view = (pkg?: { name: string; version: string; source: 'clone' } | null) =>
      deploymentProjectPageView({
        recipe: NPM_RECIPE,
        runs: [released],
        skips: [],
        now: T0,
        release: pick,
        ...(pkg !== undefined ? { package: pkg } : {}),
      }).recipe.release
    expect(view({ name: 'p', version: '1.4.0', source: 'clone' })).toMatchObject({
      from: '1.4.0',
      to: '1.5.0',
    })
    expect(view()).toMatchObject({ from: '1.2.3', to: '1.3.0' })
    expect(view(null)).not.toHaveProperty('from')
  })

  it('offers Start again in place of a stopped or failed newest run, its skips as it had them', () => {
    const stopped = run('stopped', 'be', { status: 'stopped', skippedStepIds: ['slack-tests'] }, 3)
    const page = deploymentProjectPageView({
      recipe: OSC_RECIPE,
      runs: [stopped],
      skips: [],
      now: T0,
    })
    expect(page.current).toMatchObject({ id: 'stopped', statusLabel: 'Cancelled' })
    expect(page.recipeFolded).toBe(true)
    expect(page.restart).toMatchObject({
      projectId: 'be',
      runId: 'stopped',
      label: 'Start again',
      runCount: 7,
      canStart: true,
    })
    expect(page.restart!.optionalSteps.map((s) => [s.id, s.state])).toEqual([
      ['slack-tests', 'skipped'],
    ])
    const picked = deploymentProjectPageView({
      recipe: OSC_RECIPE,
      runs: [stopped],
      skips: [],
      restartSkips: [],
      now: T0,
    })
    expect(picked.restart!.runCount).toBe(8)
    const failed = runAt(1, 'failed', { id: 'f', projectId: 'be', status: 'failed' })
    expect(
      deploymentProjectPageView({ recipe: OSC_RECIPE, runs: [failed], skips: [], now: T0 }).restart,
    ).toMatchObject({ runId: 'f' })
  })

  it('shows a start waiting for a sign-in, never a group’s', () => {
    const need = { provider: 'aws', reason: 'Sign in to AWS to start.', neededUntil: T0 + MIN }
    const page = deploymentProjectPageView({
      recipe: {
        ...OSC_RECIPE,
        steps: [
          ...OSC_STEPS,
          {
            id: 'd',
            kind: 'wait-deploy',
            service: 'amplify',
            app: 'a',
            branch: 'dev',
            region: 'eu-west-2',
          },
        ],
      },
      runs: [],
      skips: [],
      signInAsk: {
        need,
        start: { kind: 'project', projectId: 'be', title: 'be', skipStepIds: [], agent: {} },
      },
      now: T0,
    })
    expect(page.signInAsk).toEqual({
      provider: 'aws',
      title: 'Sign in to AWS to start',
      line: 'Sign in to AWS to start.',
      note: 'It starts by itself once you are signed in.',
      region: 'eu-west-2',
    })
    expect(
      deploymentProjectPageView({
        recipe: OSC_RECIPE,
        runs: [],
        skips: [],
        signInAsk: { need, start: { kind: 'group', projects: [], agent: {} } },
        now: T0,
      }).signInAsk,
    ).toBeUndefined()
  })

  it('shows the run going on as current, apart from the past, with Start off', () => {
    const going = run('going', 'be', { createdAt: T0 })
    const old = run('old', 'be', { status: 'succeeded', createdAt: T0 - MIN }, 8)
    const page = deploymentProjectPageView({
      recipe: OSC_RECIPE,
      runs: [old, going],
      skips: [],
      now: T0,
    })
    expect(page.current?.id).toBe('going')
    expect(page.recipeFolded).toBe(true)
    expect(page.past.map((r) => r.id)).toEqual(['old'])
    expect(page.recipe).toMatchObject({ canStart: false, blocked: 'One deployment at a time' })
  })

  it('has no recipe before one is saved', () => {
    const page = deploymentProjectPageView({
      recipe: null,
      runs: [],
      skips: [],
      now: T0,
    })
    expect(page).toMatchObject({ hasRecipe: false, past: [], recipeFolded: false })
    expect(
      deploymentProjectPageView({
        recipe: { ...OSC_RECIPE, steps: [] },
        runs: [],
        skips: [],
        now: T0,
      }).hasRecipe,
    ).toBe(false)
  })
})

describe('deploymentGroupPageView', () => {
  const groupRun = (over: Partial<DeploymentGroupRunRecord> = {}): DeploymentGroupRunRecord => ({
    id: 'g1',
    groupId: 'osc',
    runIds: ['be-run', 'admin-run'],
    createdAt: T0,
    ...over,
  })
  const page = (over: Partial<Parameters<typeof deploymentGroupPageView>[0]> = {}) =>
    deploymentGroupPageView({
      projects: PROJECTS,
      recipes: { be: OSC_RECIPE, admin: OSC_RECIPE, games: null },
      runs: [],
      groupRuns: [],
      notStarted: [],
      watched: [],
      picks: NO_PICKS,
      now: T0 + MIN,
      ...over,
    })

  it('offers every project with a recipe to start, the rest blocked with why', () => {
    const view = page()
    expect(view.showStart).toBe(true)
    expect(view.picks.map((p) => [p.projectId, p.picked, p.blocked, p.runCount])).toEqual([
      ['be', true, undefined, 8],
      ['admin', true, undefined, 8],
      ['games', false, 'No recipe', 0],
    ])
    expect(view.picks[0]!.optionalSteps.map((s) => s.id)).toEqual(['slack-tests'])
    expect(view).toMatchObject({
      startLabel: 'Start 2 deployments',
      canStart: true,
      stacks: [],
      needsYou: [],
    })
  })

  it('follows the picks: projects left out and steps turned off', () => {
    const view = page({ picks: { unpicked: ['admin'], skips: { be: ['slack-tests'] } } })
    expect(view.picks.map((p) => p.picked)).toEqual([true, false, false])
    expect(view.picks[0]!.runCount).toBe(7)
    expect(view.startLabel).toBe('Start 1 deployment')
    expect(page({ picks: { unpicked: ['be', 'admin'], skips: {} } }).canStart).toBe(false)
  })

  it('shows each project of the group deployment going on, and what waits on the person', () => {
    const be = run(
      'be-run',
      'be',
      {
        groupRunId: 'g1',
        status: 'awaiting-confirmation',
        pendingConfirmation: {
          stepId: 'push-dev',
          what: 'x',
          branch: 'dev',
          sha: 'a'.repeat(40),
          commits: [],
        },
      },
      4,
    )
    const admin = run('admin-run', 'admin', { groupRunId: 'g1' })
    const view = page({ runs: [be, admin], groupRuns: [groupRun()] })
    expect(view.stacks.map((s) => [s.title, s.run.statusLabel])).toEqual([
      ['compass-be', 'Needs you'],
      ['compass-web-admin', 'Running'],
    ])
    expect(view.needsYou).toEqual([{ projectId: 'be', title: 'compass-be', step: 'Push dev' }])
    expect(view.stacks.map((s) => s.groupRunId)).toEqual(['g1', 'g1'])
    expect(view.picks.map((p) => [p.projectId, p.blocked])).toEqual([['games', 'No recipe']])
    expect(view.showStart).toBe(false)
  })

  it('lets a project outside the group deployment start while the others deploy', () => {
    const be = run('be-run', 'be', { groupRunId: 'g1' })
    const view = page({ runs: [be], groupRuns: [groupRun({ runIds: ['be-run'] })] })
    expect(view.showStart).toBe(true)
    expect(view.picks.map((p) => [p.projectId, p.picked, p.blocked])).toEqual([
      ['admin', true, undefined],
      ['games', false, 'No recipe'],
    ])
    expect(view.startLabel).toBe('Start 1 deployment')
    const busyAlone = run('admin-alone', 'admin')
    expect(
      page({ runs: [be, busyAlone], groupRuns: [groupRun({ runIds: ['be-run'] })] }).picks[0],
    ).toMatchObject({ projectId: 'admin', picked: false, blocked: 'One deployment at a time' })
    const everyone = page({
      projects: PROJECTS.slice(0, 1),
      runs: [be],
      groupRuns: [groupRun({ runIds: ['be-run'] })],
    })
    expect(everyone.showStart).toBe(false)
  })

  it('shows the projects the group deployment could not start, with why', () => {
    const notStarted = [{ projectId: 'admin', reason: 'Already deploying.' }]
    const be = run('be-run', 'be', { groupRunId: 'g1' })
    const fromRun = page({ runs: [be], groupRuns: [groupRun({ notStarted })] })
    expect(fromRun.notStarted).toEqual([
      { projectId: 'admin', reason: 'Already deploying.', title: 'compass-web-admin' },
    ])
    const fromStart = page({
      runs: [be],
      groupRuns: [groupRun()],
      notStarted: [{ projectId: 'x', reason: 'Gone.' }],
    })
    expect(fromStart.notStarted).toEqual([{ projectId: 'x', reason: 'Gone.', title: 'x' }])
    expect(page({ runs: [be], groupRuns: [groupRun()] }).notStarted).toEqual([])
  })

  it('keeps every member of a group deployment going on with its real status, stopped ones too', () => {
    const failed = runAt(1, 'failed', {
      id: 'be-run',
      projectId: 'be',
      groupRunId: 'g1',
      status: 'failed',
    })
    const done = run('admin-run', 'admin', { groupRunId: 'g1', status: 'succeeded' }, 8)
    expect(
      page({ runs: [failed, done], groupRuns: [groupRun()] }).stacks.map((s) => [
        s.projectId,
        s.run.statusLabel,
        s.restart?.label,
      ]),
    ).toEqual([
      ['be', 'Failed', 'Start again'],
      ['admin', 'Done', undefined],
    ])
    const stopped = run('be-run', 'be', { groupRunId: 'g1', status: 'stopped' }, 3)
    const going = run('admin-run', 'admin', { groupRunId: 'g1' })
    const view = page({ runs: [stopped, going], groupRuns: [groupRun()] })
    expect(view.stacks.map((s) => [s.projectId, s.run.statusLabel])).toEqual([
      ['be', 'Cancelled'],
      ['admin', 'Running'],
    ])
    expect(view.stacks[0]!.restart).toMatchObject({ runId: 'be-run', groupRunId: 'g1' })
    expect(view.stacks[1]!.restart).toBeUndefined()
    expect(
      page({ runs: [done, stopped], groupRuns: [groupRun()], watched: ['admin-run'] }).stacks,
    ).toHaveLength(2)
    const ended = page({ runs: [done], groupRuns: [groupRun()] })
    expect(ended.stacks).toEqual([])
    expect(ended.past.map((r) => r.id)).toEqual(['g1'])
    expect(ended.past[0]!.perProject).toEqual([
      { projectId: 'admin', title: 'compass-web-admin', state: 'done' },
    ])
  })

  it('puts a start again in its project’s place at once, and the run it replaced a press away', () => {
    const stopped = run('be-run', 'be', { groupRunId: 'g1', status: 'stopped' }, 3)
    const going = run('admin-run', 'admin', { groupRunId: 'g1' })
    const again = startingDeploymentRun({
      projectId: 'be',
      title: 'compass-be',
      recipe: OSC_RECIPE,
      skipStepIds: [],
      now: T0,
      seq: 1,
      groupRunId: 'g1',
    })
    const view = page({ runs: [again, stopped, going], groupRuns: [groupRun()] })
    expect(view.stacks.map((s) => [s.projectId, s.run.id])).toEqual([
      ['be', 'starting-be-1'],
      ['admin', 'admin-run'],
    ])
    expect(view.stacks[0]!.restart).toBeUndefined()
    const restarted = run('be-2', 'be', { groupRunId: 'g1', createdAt: T0 + MIN })
    const older = run('be-0', 'be', { groupRunId: 'g1', status: 'failed', createdAt: T0 - MIN }, 1)
    const replaced = page({
      runs: [restarted, stopped, going, older],
      groupRuns: [
        groupRun({ runIds: ['be-2', 'admin-run'], earlierRunIds: ['be-0', 'be-run', 'zz'] }),
      ],
    })
    expect(replaced.stacks.map((s) => [s.run.id, s.earlier.map((r) => r.id)])).toEqual([
      ['be-2', ['be-run', 'be-0']],
      ['admin-run', []],
    ])
    expect(replaced.past).toEqual([])
    const quiet = page({
      runs: [again],
      groupRuns: [groupRun({ runIds: ['be-run'] })],
    })
    expect(quiet.stacks).toEqual([])
  })

  it('shows every group deployment going on, not only the newest', () => {
    const be = run('be-run', 'be', { groupRunId: 'g1' })
    const admin = run('admin-run', 'admin', { groupRunId: 'g2' })
    const view = page({
      runs: [be, admin],
      groupRuns: [
        groupRun({ runIds: ['be-run'] }),
        groupRun({ id: 'g2', runIds: ['admin-run'], createdAt: T0 + MIN }),
      ],
    })
    expect(view.stacks.map((s) => [s.projectId, s.groupRunId])).toEqual([
      ['admin', 'g2'],
      ['be', 'g1'],
    ])
  })

  it('shows a group start or a start again waiting for a sign-in', () => {
    const need = { provider: 'aws', reason: 'Sign in to AWS to start.', neededUntil: T0 }
    expect(
      page({ signInAsk: { need, start: { kind: 'group', projects: [], agent: {} } } }).signInAsk,
    ).toMatchObject({ provider: 'aws', title: 'Sign in to AWS to start' })
    expect(
      page({
        signInAsk: {
          need,
          start: { kind: 'project', projectId: 'be', title: 'be', skipStepIds: [], agent: {} },
        },
      }).signInAsk,
    ).toMatchObject({ provider: 'aws' })
  })

  it('shows starts on their way before the backend answers', () => {
    const starting = startingDeploymentRun({
      projectId: 'be',
      title: 'compass-be',
      recipe: OSC_RECIPE,
      skipStepIds: [],
      now: T0,
      seq: 1,
    })
    const view = page({ runs: [starting] })
    expect(view.stacks.map((s) => s.run.id)).toEqual(['starting-be-1'])
  })

  it('lists past group deployments without the one on the page', () => {
    const be = run('be-run', 'be', { groupRunId: 'g1' })
    const oldBe = run(
      'old-be',
      'be',
      { groupRunId: 'g0', status: 'succeeded', createdAt: T0 - 60 * MIN },
      8,
    )
    const view = page({
      runs: [be, oldBe],
      groupRuns: [groupRun(), groupRun({ id: 'g0', runIds: ['old-be'], createdAt: T0 - 60 * MIN })],
    })
    expect(view.past.map((r) => r.id)).toEqual(['g0'])
  })

  it('names a project it does not know by its id', () => {
    const view = page({
      projects: [],
      runs: [run('be-run', 'be', { groupRunId: 'g1' })],
      groupRuns: [groupRun()],
    })
    expect(view.stacks[0]!.title).toBe('be')
  })
})

describe('deploymentGroupRunStacks', () => {
  it('shows one group deployment’s runs, newest first', () => {
    const stacks = deploymentGroupRunStacks({
      groupRun: { id: 'g', groupId: 'osc', runIds: ['a', 'b'], createdAt: T0 },
      runs: [
        run('a', 'be', { createdAt: T0 }),
        run('b', 'games', { createdAt: T0 + 1 }, 0),
        run('c', 'admin'),
      ],
      projects: PROJECTS,
      now: T0,
    })
    expect(stacks.map((s) => [s.title, s.run.id])).toEqual([
      ['WarGames', 'b'],
      ['compass-be', 'a'],
    ])
    const unknown = deploymentGroupRunStacks({
      groupRun: { id: 'g', groupId: 'osc', runIds: ['a'], createdAt: T0 },
      runs: [runAt(0, 'running', { id: 'a', projectId: 'zz' }, ONE_STEP_RECIPE)],
      projects: PROJECTS,
      now: T0,
    })
    expect(unknown[0]!.title).toBe('zz')
    expect(unknown[0]).toMatchObject({ groupRunId: 'g', earlier: [] })
  })
})

describe('the group picks', () => {
  it('ticks a project out and in', () => {
    const out = toggleDeploymentPick(NO_PICKS, 'be')
    expect(out.unpicked).toEqual(['be'])
    expect(toggleDeploymentPick(out, 'be').unpicked).toEqual([])
  })

  it('turns one project’s optional step off and on', () => {
    const off = toggleDeploymentPickSkip(NO_PICKS, 'be', 'slack-tests')
    expect(off.skips).toEqual({ be: ['slack-tests'] })
    expect(toggleDeploymentPickSkip(off, 'be', 'slack-tests').skips).toEqual({ be: [] })
  })
})
