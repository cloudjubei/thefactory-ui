// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-markdown-display', () => vi.importActual('./stubs/markdown.tsx'))
vi.mock('react-native-gesture-handler', () => vi.importActual('./stubs/gestureHandler.tsx'))
vi.mock('react-native-reanimated', () => vi.importActual('./stubs/reanimated.tsx'))
vi.mock('react-native-webview', () => vi.importActual('./stubs/webview.tsx'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
  G: 'g',
  Line: 'line',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
  Text: 'text',
}))

import { DESIGN_PLAYGROUND_BUSY_ATTRIBUTE } from 'thefactory-tools/constants'
import type { ProcessRun } from 'thefactory-tools/types'
import { PROCESS_TURN_LIMIT_EDIT_LABEL, processRunManagerView } from 'thefactory-ui/headless'
import { FAKE_GOAL_LOOP_NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import ProcessPipeline from '../../src/native/compound/process/ProcessPipeline'
import { GOAL_LOOP_SCENES } from '../scenes/goalLoop'
import { AGY } from '../scenes/goalAgentFixtures'
import { GOAL_ROUND_RUN } from '../scenes/goalRoundFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import { GOAL_LOOP_NATIVE_STATES, GOAL_LOOP_VIEWS } from './goalLoopViews'

const PHONE = 366
const managerLabel = (run: ProcessRun) => processRunManagerView(run, FAKE_GOAL_LOOP_NOW).label

class MeasuringObserver {
  private readonly _onResize: ResizeObserverCallback
  constructor(onResize: ResizeObserverCallback) {
    this._onResize = onResize
  }
  observe(target: Element) {
    const contentRect = { width: PHONE, height: 200 } as DOMRectReadOnly
    const entry = { target, contentRect } as ResizeObserverEntry
    this._onResize([entry], this)
  }
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', MeasuringObserver)
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }))
  for (const size of ['clientWidth', 'offsetWidth'] as const) {
    vi.spyOn(HTMLElement.prototype, size, 'get').mockReturnValue(PHONE)
  }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    ...{ x: 0, y: 0, top: 0, left: 0, right: PHONE, bottom: 200 },
    ...{ width: PHONE, height: 200, toJSON: () => ({}) },
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** What the web page hides at a phone's width, and the app's own model chooser, which each client brings. */
const NOT_COMPARED = '[class*="@max-[521px]:hidden"], [data-testid="app-model-chip"]'

/** Every word on the screen, in an order of its own: the web page moves "Needs you" up by its styles. */
function wordsShown(): string[] {
  const page = document.body.cloneNode(true) as HTMLElement
  for (const hidden of page.querySelectorAll(NOT_COMPARED)) hidden.remove()
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT)
  const words: string[] = []
  while (walker.nextNode()) words.push(...(walker.currentNode.textContent ?? '').split(/\s+/))
  return words.filter(Boolean).sort()
}

async function settled(): Promise<string> {
  let last = ''
  let same = 0
  await waitFor(
    () => {
      expect(document.documentElement.hasAttribute(DESIGN_PLAYGROUND_BUSY_ATTRIBUTE)).toBe(false)
      const now = wordsShown().join(' ')
      same = now && now === last ? same + 1 : 0
      last = now
      expect(same).toBeGreaterThan(3)
    },
    { timeout: 10000, interval: 40 },
  )
  return last
}

/**
 * The words of a scene once it stands still. react-native-web hears a press only
 * after the effects of the render that turned the button on, and jsdom is slow
 * enough for the scene's own press on Approve to come before them: it is made again.
 */
async function wordsOf(
  scene: ReactNode,
  { again, closeChooser }: { again?: string; closeChooser?: () => void } = {},
): Promise<string[]> {
  render(<>{scene}</>)
  let words = await settled()
  const missed = again && screen.queryByRole('button', { name: again })
  if (missed) {
    fireEvent.click(missed)
    words = await settled()
  }
  if (closeChooser) {
    closeChooser()
    words = await settled()
  }
  cleanup()
  return words.split(' ')
}

/** The states that stand with the app's chooser open, which each client brings: it is closed before the words are read. */
const WITH_CHOOSER = ['chooser', 'ended']
const closeWebChooser = () => fireEvent.keyDown(document.body, { key: 'Escape' })
const closeSheet = () => fireEvent.click(screen.getAllByLabelText('Dismiss sheet').at(-1)!)

/** A menu comes as a sheet on a phone, with the agent as its title. */
const SHEET_TITLES: Readonly<Record<string, string>> = { menu: AGY }

describe('the Loop tab on a phone', () => {
  it.each(GOAL_LOOP_SCENES.map((scene) => [scene.id, scene] as const))(
    'has every state of the web scene %s',
    (id, scene) => {
      expect(Object.keys(GOAL_LOOP_NATIVE_STATES[id] ?? {})).toEqual(scene.states.map((s) => s.id))
    },
  )

  it.each(
    GOAL_LOOP_SCENES.flatMap((scene) =>
      scene.states.map((state) => [scene.id, state.id, state] as const),
    ),
  )(
    'says word for word what the web page says: %s, %s',
    async (id, stateId, state) => {
      const view = GOAL_LOOP_VIEWS.find((v) => v.id === id)!
      const isAgents = id === 'goal-loop-agents'
      const hasChooser = isAgents && WITH_CHOOSER.includes(stateId)
      const web = await wordsOf(state.render(), hasChooser ? { closeChooser: closeWebChooser } : {})
      const title = isAgents ? (SHEET_TITLES[stateId]?.split(' ') ?? []) : []
      const native = await wordsOf(view.render(new URLSearchParams({ state: stateId })), {
        ...(stateId.startsWith('approv') ? { again: 'Approve' } : {}),
        ...(hasChooser ? { closeChooser: closeSheet } : {}),
      })
      expect(native.length).toBeGreaterThan(5)
      expect(native).toEqual([...web, ...title].sort())
    },
    30000,
  )

  it('opens the chooser of one agent of the list with the logins of its CLI and from when a pick counts', async () => {
    const view = GOAL_LOOP_VIEWS.find((v) => v.id === 'goal-loop-agents')!
    render(<>{view.render(new URLSearchParams({ state: 'chooser' }))}</>)
    await settled()
    expect(screen.getByText('Select model')).toBeTruthy()
    expect(screen.getByText('Login')).toBeTruthy()
    expect(screen.getAllByText('Counts from round 17 on.', { exact: false })).not.toHaveLength(0)
  }, 30000)

  it('marks the run of a round in the list of runs with its loop’s own line, and leads back to the loop from its page', async () => {
    const view = GOAL_LOOP_VIEWS.find((v) => v.id === 'goal-round-run')!
    render(<>{view.render(new URLSearchParams({ state: 'list' }))}</>)
    await settled()
    expect(screen.getAllByText('Loop')).toHaveLength(1)
    expect(screen.getByText('Round 16: Build, turn 18')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Back to the loop' })).toBeNull()
    cleanup()

    render(<>{view.render(new URLSearchParams({ state: 'page' }))}</>)
    await settled()
    expect(screen.getByRole('button', { name: 'Back to the loop' })).toBeTruthy()
  }, 30000)

  it('leaves stopping a round and its turns to its loop, and an ordinary run’s to its page', async () => {
    const offered = async (run: ProcessRun) => {
      const routes = { [`/api/v1/process-runs/${run.id}`]: () => run }
      render(
        <OnFixtures routes={routes}>
          <ProcessPipeline runId={run.id} />
        </OnFixtures>,
      )
      await settled()
      const names = ['Stop the run', PROCESS_TURN_LIMIT_EDIT_LABEL, managerLabel(run)]
      const found = names.map((name) => screen.queryByRole('button', { name }) !== null)
      cleanup()
      return found
    }
    const { goalRound: _goalRound, ...ordinary } = GOAL_ROUND_RUN
    expect(await offered(ordinary)).toEqual([true, true, true])
    expect(await offered(GOAL_ROUND_RUN)).toEqual([false, false, false])
  }, 30000)
})
