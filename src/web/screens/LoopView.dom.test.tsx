import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  ws: { on: () => () => {}, onReconnect: () => () => {} },
  client: 'web',
}))
vi.mock('../../headless/api/ApiContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../headless/api/ApiContext')>()),
  useApi: () => api,
}))
vi.mock('../../headless/api/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../headless/api/AuthContext')>()),
  useAuth: () => ({ token: 't' }),
}))

import { fakeBackendRoutes } from '../../fakeBackend/fakeBackendRoutes'
import { FakeBackendSocket } from '../../fakeBackend/FakeBackendSocket'
import type { FakeGoalLoopSceneId } from '../../fakeBackend/fixtures/goalLoops'
import { FAKE_PROJECT_ID } from '../../fakeBackend/fixtures/projects'
import { fakeBackendAdapter } from '../../fakeBackend/testUtils/fakeBackendAdapter'
import { client } from '../../headless/api/generated/client.gen'
import { CliConfigsProvider } from '../../headless/contexts/CliConfigsContext'
import { LLMConfigsProvider } from '../../headless/contexts/LLMConfigsContext'
import LoopView from './LoopView'

const adapter = client.getConfig().adapter
let made: (string | undefined)[] = []
let refusal: { status: number; body: unknown } | undefined

beforeEach(() => {
  api.ws = { ...api.ws }
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  made = []
  refusal = undefined
})
afterEach(() => {
  cleanup()
  client.setConfig({ adapter })
  vi.unstubAllGlobals()
})

const settled = () => act(async () => void (await new Promise((done) => setTimeout(done, 20))))

async function open(scene: FakeGoalLoopSceneId, onOpenRun?: (runId: string) => void) {
  const routes = fakeBackendRoutes(new FakeBackendSocket(), { goalLoopScene: scene })
  client.setConfig({
    adapter: fakeBackendAdapter(routes, ({ route }) => {
      made.push(route)
      return route?.includes('/goal-loops') ? refusal : undefined
    }),
  })
  render(
    <LLMConfigsProvider storage={{ get: () => null, set: () => {}, keys: () => [] }}>
      <CliConfigsProvider>
        <LoopView projectId={FAKE_PROJECT_ID} {...(onOpenRun ? { onOpenRun } : {})} />
      </CliConfigsProvider>
    </LLMConfigsProvider>,
  )
  await settled()
}

/** The card “Working now”, each step as its mark, name, time and bar. */
function workingNow() {
  const card = within(screen.getByRole('region', { name: 'Working now' }))
  const steps = card.getAllByRole('listitem').map((step) => ({
    mark: within(step).getByRole('img').getAttribute('aria-label'),
    text: step.textContent ?? '',
    bar: within(step).queryByRole('meter')?.getAttribute('aria-valuenow'),
  }))
  return { card, steps }
}

async function press(name: string) {
  const asked = screen.queryByRole('alertdialog')
  fireEvent.click((asked ? within(asked) : screen).getByRole('button', { name }))
  await settled()
}

async function typeBudget(text: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Budget (required)' }), {
    target: { value: text },
  })
  await settled()
}

/** Each way the person acts on a loop: where it stands, what they press, the route it takes. */
const ACTS: readonly [FakeGoalLoopSceneId, readonly string[], string][] = [
  ['working', ['Stop the loop', 'Stop'], '/{loopId}/stop'],
  ['stopped', ['Start again'], '/{loopId}/revive'],
  ['ended', ['Start again'], '/{loopId}/revive'],
  ['host-fault', ['Go on'], '/{loopId}/go-on'],
  ['not-confirmed', ['Go on'], '/{loopId}/go-on'],
  ['budget', ['Add $250'], '/{loopId}/budget'],
  ['needs', ['Review', 'Approve'], '/{loopId}/sign-off'],
  ['needs', ['Review', 'Reject', 'Wrong direction'], '/{loopId}/sign-off'],
  ['none', ['$250', 'Start loop'], ''],
  ['reached', ['New loop', '$250', 'Start loop'], ''],
  ['stopped', ['New loop', '$250', 'Start loop'], ''],
  ['ended', ['New loop', '$250', 'Start loop'], ''],
]

async function carryOut(steps: readonly string[]) {
  for (const step of steps) await (step.startsWith('$') ? typeBudget(step) : press(step))
}

const sent = () => made.filter((route) => route?.startsWith('POST /api/v1/goal-loops'))

describe('LoopView', () => {
  it.each(ACTS)('%s: %j goes to its route', async (scene, steps, route) => {
    await open(scene)
    await carryOut(steps)
    expect(sent()).toEqual([`POST /api/v1/goal-loops${route}`])
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it.each(ACTS)('%s: %j says why it was refused', async (scene, steps) => {
    await open(scene)
    const why = 'The agents of the loop “What breaks?” are still ending.'
    refusal = { status: 409, body: { error: why } }
    await carryOut(steps)
    expect(sent()).toHaveLength(1)
    expect(screen.getByRole('alert').textContent).toContain(why)
  })

  it('says there is no loop yet only where there is none', async () => {
    await open('reached')
    await press('New loop')
    expect(screen.getByRole('heading', { name: 'New loop' })).toBeTruthy()
    expect(screen.queryByText('No loop yet')).toBeNull()
    cleanup()

    await open('none')
    expect(screen.getByRole('heading', { name: 'No loop yet' })).toBeTruthy()
  })

  it.each(['stopped', 'ended'] as const)(
    '%s: Back from a new loop leads to the loop as it was, sending nothing',
    async (scene) => {
      await open(scene)
      await press('New loop')
      expect(screen.queryByRole('button', { name: 'Start again' })).toBeNull()
      await press('Back')
      expect(screen.getByRole('button', { name: 'Start again' })).toBeTruthy()
      expect(sent()).toEqual([])
    },
  )

  it.each(['working', 'needs', 'budget', 'host-fault'] as const)(
    '%s: offers no new loop beside one that is not over',
    async (scene) => {
      await open(scene)
      expect(screen.queryByRole('button', { name: 'New loop' })).toBeNull()
    },
  )

  it('draws the steps of a round with the one at work open, and leads to its process', async () => {
    const onOpenRun = vi.fn()
    await open('working', onOpenRun)
    const { card, steps } = workingNow()
    expect(steps.map(({ mark }) => mark)).toEqual([
      'Done',
      'Done',
      'Done',
      'Running',
      'Not started',
    ])
    expect(steps.map(({ bar }) => bar !== undefined)).toEqual([false, false, false, true, false])
    expect(steps[3]!.text).toContain('run 2 of 3 or 4')
    expect(card.getByText('After 1 more kept round, or 4 more in all')).toBeTruthy()
    fireEvent.click(card.getByRole('button', { name: 'Open process' }))
    expect(onOpenRun).toHaveBeenCalledWith('fake-goal-round-16')
  })

  it('says which round the one at work repairs', async () => {
    await open('repairing')
    expect(workingNow().card.getByText('repairs round 16')).toBeTruthy()
    cleanup()
    await open('working')
    expect(workingNow().card.queryByText(/repairs/)).toBeNull()
  })

  it('leads from a round to the one it repairs', async () => {
    await open('repaired')
    fireEvent.click(screen.getByRole('button', { name: /Round 17 · repairs round 16/ }))
    await settled()
    const note = 'Taken off again. Round 17 goes on from its work.'
    expect(screen.queryByText(note)).toBeNull()
    await press('round 16')
    expect(screen.getByText(note)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'round 16' })).toBeNull()
  })

  it('shows the agent at work in its own words, and no bar for it', async () => {
    await open('building')
    const [build] = workingNow().steps
    expect(build!.text).toContain('The agent says')
    expect(build!.text).toContain('Reads callDependencies.ts')
    expect(build!.bar).toBeUndefined()
    const says = screen.getByText(/^Callbacks stored in a class field/)
    expect(says.getAttribute('title')).toBe(says.textContent)
    expect(screen.getByTitle('src/graph/callDependencies.ts')).toBeTruthy()
  })

  it.each([
    ['installing', 'Installing the container', ['Running', 'Not started', 'Not started']],
    ['limit', /^Agent’s limit reached, goes on at/, ['Paused', 'Not started', 'Not started']],
    ['machine', 'Round 16: Checks, waits its turn', ['Done', 'Waiting', 'Not started']],
    ['needs', 'Your sign-off, 3 kept changes', ['Done', 'Done', 'Needs you', 'Not started']],
    ['stopped', 'Stopped by you', ['Stopped']],
  ] as const)(
    '%s: says the same line in the header, over its steps',
    async (scene, line, marks) => {
      await open(scene)
      const header = within(screen.getByRole('banner'))
      expect(header.getByText(line)).toBeTruthy()
      expect(
        workingNow()
          .steps.map(({ mark }) => mark)
          .slice(0, marks.length),
      ).toEqual(marks)
    },
  )

  it('says why the chart and the rounds are empty before the first reading', async () => {
    await open('reading')
    expect(screen.getByText('The line begins with the starting point.')).toBeTruthy()
    expect(screen.getByText(/^None yet\. Round 1 starts by itself/)).toBeTruthy()
  })

  it('asks nothing at a limit that ends by itself, and offers Go on where none does', async () => {
    await open('limit')
    expect(screen.queryByRole('button', { name: 'Go on' })).toBeNull()
    cleanup()
    await open('no-agent')
    await press('Go on')
    expect(sent()).toEqual(['POST /api/v1/goal-loops/{loopId}/go-on'])
    expect(workingNow().steps[0]!.text).toContain('Build')
  })
})
