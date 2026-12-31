// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import type { ProcessRunSummary } from 'thefactory-tools/types'
import { beforeEach, expect, it, vi } from 'vitest'

import { DEFAULT_APP_SETTINGS } from '../types/settings'

const state = vi.hoisted(() => ({ runs: [] as unknown[], projects: [] as unknown[] }))
const steady = vi.hoisted(() => ({
  chats: { chats: [] },
  asks: new Map<string, number>(),
  api: { ws: { on: () => () => {} } },
}))

vi.mock('../api/ApiContext', () => ({ useApi: () => steady.api }))
vi.mock('../contexts/AppSettingsContext', () => ({
  useAppSettings: () => ({ settings: DEFAULT_APP_SETTINGS }),
  useOptionalAppSettings: () => null,
}))
vi.mock('../contexts/createChatsContext', () => ({ useChats: () => steady.chats }))
vi.mock('../contexts/ProjectsContext', () => ({
  useProjectsOptional: () => ({ allProjects: state.projects }),
}))
vi.mock('./usePendingAsksByChat', () => ({ usePendingAsksByChat: () => steady.asks }))
vi.mock('./useProcessRuns', () => ({
  useProcessRuns: () => ({ runs: state.runs, isLoaded: true }),
}))
vi.mock('./useProcessStopClock', () => ({ useProcessStopClock: () => 1_000 }))

import { useChatNewsNotifier } from './useChatNewsNotifier'

const run = (over: Partial<ProcessRunSummary> = {}) => ({
  id: 'r1',
  projectId: 'my-recipes',
  scope: { kind: 'project', projectId: 'my-recipes' },
  title: 'Collect recipes',
  status: 'running',
  loopCounts: {},
  ledger: [],
  startedAt: 0,
  updatedAt: 0,
  plan: {
    name: 'Collect',
    steps: [{ id: 'gate', name: 'Gate', kind: 'gate' }],
    loops: [],
  },
  ...over,
})
const parked = () =>
  run({
    status: 'parked',
    park: { reason: 'gate', stepId: 'gate', message: '', parkedAt: 10 },
  } as Partial<ProcessRunSummary>)

function told(metadata: object, next: object) {
  state.projects = [{ id: 'my-recipes', title: 'My recipes', metadata }]
  state.runs = [run()]
  const notify = vi.fn()
  const { rerender } = renderHook(() => useChatNewsNotifier(notify))
  expect(notify).not.toHaveBeenCalled()
  state.runs = [next]
  rerender()
  return notify.mock.calls.map(([notification]) => notification)
}

const MADE = { templateProvenance: { templateId: 'recipe-box', commit: 'c' } }
const OPENS_APP = { open: { projectId: 'my-recipes', tab: 'app' } }

beforeEach(() => {
  state.runs = []
})

it('tells a run of a project in the Template view about the project, opening its App', () => {
  expect(told(MADE, parked())).toEqual([
    expect.objectContaining({
      title: 'Needs you',
      body: 'My recipes needs an answer. Opens the app.',
      ...OPENS_APP,
    }),
  ])
  expect(told(MADE, run({ status: 'succeeded', endedAt: 20 }))).toEqual([
    expect.objectContaining({ title: 'Finished', ...OPENS_APP }),
  ])
})

it('tells it as a run in Dev, and says nothing when it finishes', () => {
  const [stop] = told({ isTemplate: true }, parked())
  expect(stop).toMatchObject({ title: 'A run needs you', run: { runId: 'r1' } })
  expect(stop).not.toHaveProperty('open')
  expect(told({ isTemplate: true }, run({ status: 'succeeded', endedAt: 20 }))).toEqual([])
})
