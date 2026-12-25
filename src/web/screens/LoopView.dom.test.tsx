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
import { LLMConfigsProvider } from '../../headless/contexts/LLMConfigsContext'
import LoopView from './LoopView'

const adapter = client.getConfig().adapter
let made: (string | undefined)[] = []
let refusal: { status: number; body: unknown } | undefined

beforeEach(() => {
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

async function open(scene: FakeGoalLoopSceneId) {
  const routes = fakeBackendRoutes(new FakeBackendSocket(), { goalLoopScene: scene })
  client.setConfig({
    adapter: fakeBackendAdapter(routes, ({ route }) => {
      made.push(route)
      return route?.includes('/goal-loops') ? refusal : undefined
    }),
  })
  render(
    <LLMConfigsProvider storage={{ get: () => null, set: () => {}, keys: () => [] }}>
      <LoopView projectId={FAKE_PROJECT_ID} />
    </LLMConfigsProvider>,
  )
  await settled()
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
})
