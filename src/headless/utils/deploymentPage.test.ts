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
import { ONE_STEP_RECIPE, OSC_RECIPE, T0, runAt } from './testUtils/deploymentFakes'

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
  it('shows the recipe to start when nothing goes on, and every run as past', () => {
    const done = run('done', 'be', { status: 'succeeded', createdAt: T0 - 60 * MIN }, 8)
    const page = deploymentProjectPageView({
      recipe: OSC_RECIPE,
      runs: [done],
      watched: [],
      skips: ['slack-tests'],
      now: T0,
    })
    expect(page.hasRecipe).toBe(true)
    expect(page.current).toBeUndefined()
    expect(page.recipe).toMatchObject({ runCount: 7, canStart: true })
    expect(page.past.map((r) => r.id)).toEqual(['done'])
  })

  it('shows the run going on as current, apart from the past, with Start off', () => {
    const going = run('going', 'be', { createdAt: T0 })
    const old = run('old', 'be', { status: 'succeeded', createdAt: T0 - MIN }, 8)
    const page = deploymentProjectPageView({
      recipe: OSC_RECIPE,
      runs: [old, going],
      watched: [],
      skips: [],
      now: T0,
    })
    expect(page.current?.id).toBe('going')
    expect(page.past.map((r) => r.id)).toEqual(['old'])
    expect(page.recipe).toMatchObject({ canStart: false, blocked: 'One deployment at a time' })
  })

  it('has no recipe before one is saved', () => {
    const page = deploymentProjectPageView({
      recipe: null,
      runs: [],
      watched: [],
      skips: [],
      now: T0,
    })
    expect(page).toMatchObject({ hasRecipe: false, past: [] })
    expect(
      deploymentProjectPageView({
        recipe: { ...OSC_RECIPE, steps: [] },
        runs: [],
        watched: [],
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
    expect(view.showStart).toBe(false)
    expect(view.picks.map((p) => p.blocked)).toEqual([
      'One deployment at a time',
      'One deployment at a time',
      'No recipe',
    ])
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

  it('keeps a failed or watched project on the page, drops an ended unseen one to the past', () => {
    const failed = runAt(1, 'failed', {
      id: 'be-run',
      projectId: 'be',
      groupRunId: 'g1',
      status: 'failed',
    })
    const done = run('admin-run', 'admin', { groupRunId: 'g1', status: 'succeeded' }, 8)
    expect(
      page({ runs: [failed, done], groupRuns: [groupRun()] }).stacks.map((s) => s.projectId),
    ).toEqual(['be'])
    expect(
      page({ runs: [failed, done], groupRuns: [groupRun()], watched: ['admin-run'] }).stacks,
    ).toHaveLength(2)
    const ended = page({ runs: [done], groupRuns: [groupRun()] })
    expect(ended.stacks).toEqual([])
    expect(ended.past.map((r) => r.id)).toEqual(['g1'])
    expect(ended.past[0]!.perProject).toEqual([
      { projectId: 'admin', title: 'compass-web-admin', state: 'done' },
    ])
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
