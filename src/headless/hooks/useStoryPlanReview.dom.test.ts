import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoryPlanReading } from 'thefactory-tools/types'

import {
  STORY_PLAN_OVERVIEW_TARGET,
  STORY_PLAN_REVIEW_FLASH_MS,
  STORY_PLAN_REVIEW_STAGES,
} from '../utils/storyPlanReviewConstants'
import type { StoryPlanReviewRun } from '../utils/storyPlanReviewTypes'
import { useStoryPlanReview } from './useStoryPlanReview'

const mocks = vi.hoisted(() => ({
  run: {
    run: undefined as unknown,
    answering: undefined as { choice: string } | undefined,
    actionError: null as string | null,
    resume: vi.fn(async () => true),
  },
  plan: {
    reading: undefined as unknown,
    answering: {} as Record<string, string>,
    error: null as string | null,
    answer: vi.fn(async () => true),
  },
  planArgs: [] as unknown[],
}))

vi.mock('./useProcessRun', () => ({ useProcessRun: () => mocks.run }))
vi.mock('./useStoryPlan', () => ({
  useStoryPlan: (...args: unknown[]) => {
    mocks.planArgs = args
    return mocks.plan
  },
}))

const T = '2026-12-01T00:00:00.000Z'

const RUN: StoryPlanReviewRun = {
  id: 'plan-run',
  projectId: 'p1',
  storyId: 's1',
  status: 'parked',
  park: { reason: 'gate', stepId: 'plan-gate', message: 'Decide', parkedAt: 1 },
  ledger: [],
  updatedAt: T,
} as unknown as StoryPlanReviewRun

const READING: StoryPlanReading = {
  draft: {
    storyId: 's1',
    runId: 'plan-run',
    story: {},
    features: [],
    questions: [],
    changeRequests: [],
    createdAt: T,
    updatedAt: T,
  },
  view: {
    storyId: 's1',
    runId: 'plan-run',
    spec: [{ field: 'plan', after: 'A plan' }],
    features: [
      { id: 'kept', title: 'Kept', mark: 'unchanged', changed: [] },
      { id: 'tests', title: 'Tests', mark: 'changed', changed: ['plan'] },
      { id: 'gone', title: 'Gone', mark: 'dropped', changed: [] },
    ],
    questions: [{ id: 'q1', question: 'Q?', answers: ['A', 'B'], featureId: 'tests' }],
    changeRequests: [],
    notReady: [],
  },
  planned: {
    id: 's1',
    title: 'S',
    description: '',
    status: 'pending',
    features: [],
    createdAt: T,
    updatedAt: T,
  },
  featureChanges: [],
}

beforeEach(() => {
  vi.useFakeTimers()
  mocks.run.run = undefined
  mocks.run.answering = undefined
  mocks.run.actionError = null
  mocks.plan.reading = READING
  mocks.plan.answering = {}
  mocks.plan.error = null
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
})

const review = (run: StoryPlanReviewRun | undefined = RUN) =>
  renderHook(() => useStoryPlanReview(run))

describe('useStoryPlanReview — while the plan waits', () => {
  it('reviews the plan read for the run’s story, with only what it changes shown', () => {
    const { result } = review()
    expect(mocks.planArgs).toEqual(['p1', 's1', T])
    expect(result.current.stage).toBe('waiting')
    expect(result.current.waiting).toBe(true)
    expect(result.current.title).toBe(STORY_PLAN_REVIEW_STAGES.waiting.title)
    expect(result.current).not.toHaveProperty('line')
    expect(result.current.view?.questionsLine).toBe('1 of 1 question to answer')
    expect(result.current.only).toBe(true)
    expect(result.current.hiddenLine).toBe('1 unchanged feature hidden · show all')
    expect(result.current.shows('kept', true)).toBe(false)
    expect(result.current.shows('gone', false)).toBe(true)
    expect(result.current.buttons.map((b) => b.label)).toEqual([
      'Reject',
      'Request changes',
      'Approve plan',
    ])
  })

  it('shows every feature again with the switch off', () => {
    const { result } = review()
    act(() => result.current.setOnly(false))
    expect(result.current).not.toHaveProperty('hiddenLine')
    expect(result.current.shows('kept', true)).toBe(true)
  })

  it('opens and closes what the person opens', () => {
    const { result } = review()
    act(() => result.current.toggleOpen('tests'))
    expect(result.current.isOpen('tests')).toBe(true)
    act(() => result.current.toggleOpen('tests'))
    expect(result.current.isOpen('tests')).toBe(false)
    act(() => result.current.toggleOverview())
    expect(result.current.overviewOpen).toBe(true)
    act(() => result.current.setOwnOpen('q1', true))
    expect(result.current.isOwnOpen('q1')).toBe(true)
    act(() => result.current.setOwnOpen('q1', false))
    expect(result.current.isOwnOpen('q1')).toBe(false)
    act(() => result.current.setNoteOpen(true))
    expect(result.current.noteOpen).toBe(true)
  })

  it('sends an answer to the plan', () => {
    const { result } = review()
    result.current.answer('q1', 'In my own words')
    expect(mocks.plan.answer).toHaveBeenCalledWith('q1', 'In my own words')
  })

  it('sends a decision to the run’s gate with its note, closing and clearing the note once it goes through', async () => {
    const { result } = review()
    act(() => result.current.setNoteOpen(true))
    act(() => result.current.setNote('Keep the rework'))
    expect(result.current.note).toBe('Keep the rework')
    await act(async () => result.current.decide('request-changes', 'Keep the rework'))
    expect(mocks.run.resume).toHaveBeenCalledWith(
      'request-changes',
      'Keep the rework',
      ...Array.from({ length: 5 }, () => undefined),
      { parkedAt: 1 },
    )
    expect(result.current.noteOpen).toBe(false)
    expect(result.current.note).toBe('')
  })

  it('keeps the note open with its words when the decision is refused', async () => {
    mocks.run.resume.mockResolvedValueOnce(false)
    const { result } = review()
    act(() => result.current.setNoteOpen(true))
    act(() => result.current.setNote('Keep the rework'))
    await act(async () => result.current.decide('request-changes', 'Keep the rework'))
    expect(result.current.noteOpen).toBe(true)
    expect(result.current.note).toBe('Keep the rework')
  })

  it('keeps the note open while the decision is on its way', () => {
    let settle: (ok: boolean) => void = () => undefined
    mocks.run.resume.mockImplementationOnce(
      () => new Promise<boolean>((resolve) => (settle = resolve)),
    )
    const { result, rerender } = review()
    act(() => result.current.setNoteOpen(true))
    act(() => result.current.setNote('Keep the rework'))
    act(() => result.current.decide('request-changes', 'Keep the rework'))
    mocks.run.answering = { choice: 'request-changes' }
    rerender()
    expect(result.current.noteOpen).toBe(false)
    mocks.run.answering = undefined
    rerender()
    expect(result.current.noteOpen).toBe(true)
    expect(result.current.note).toBe('Keep the rework')
    settle(false)
  })

  it('counts in the hidden line only the unchanged features it hides, not one a question is about', () => {
    mocks.plan.reading = {
      ...READING,
      view: {
        ...READING.view,
        features: [
          ...READING.view.features,
          { id: 'asked', title: 'Asked', mark: 'unchanged', changed: [] },
        ],
        questions: [
          ...READING.view.questions,
          { id: 'q2', question: 'Keep it?', answers: ['Yes'], featureId: 'asked' },
        ],
      },
    }
    const { result } = review()
    expect(result.current.view?.unchanged).toBe(2)
    expect(result.current.hiddenLine).toBe('1 unchanged feature hidden · show all')
    expect(result.current.shows('asked', false)).toBe(true)
  })

  it('has no hidden line when a question is about the only unchanged feature', () => {
    mocks.plan.reading = {
      ...READING,
      view: {
        ...READING.view,
        questions: [{ id: 'q1', question: 'Q?', answers: ['A'], featureId: 'kept' }],
      },
    }
    const { result } = review()
    expect(result.current).not.toHaveProperty('hiddenLine')
  })

  it('says why the plan or a decision did not go through', () => {
    mocks.run.actionError = 'Refused'
    expect(review().result.current.error).toBe('Refused')
    mocks.plan.error = 'Could not read'
    expect(review().result.current.error).toBe('Could not read')
  })
})

describe('useStoryPlanReview — jumps', () => {
  it('outlines what a jump lands on, showing only what the plan changes, until the outline fades', () => {
    const { result } = review()
    act(() => result.current.setOnly(false))
    act(() => result.current.jump('feature:gone'))
    expect(result.current.only).toBe(true)
    expect(result.current.flash).toEqual({ target: 'feature:gone', key: 1 })
    expect(result.current.isOpen('gone')).toBe(false)
    act(() => vi.advanceTimersByTime(STORY_PLAN_REVIEW_FLASH_MS))
    expect(result.current.flash).toBeUndefined()
  })

  it('opens a changed feature it jumps to, and the Overview', () => {
    const { result } = review()
    act(() => result.current.jump('feature:tests'))
    expect(result.current.isOpen('tests')).toBe(true)
    act(() => result.current.jump(STORY_PLAN_OVERVIEW_TARGET))
    expect(result.current.overviewOpen).toBe(true)
    expect(result.current.flash).toEqual({ target: STORY_PLAN_OVERVIEW_TARGET, key: 2 })
  })
})

describe('useStoryPlanReview — once decided', () => {
  it.each([
    ['approve', 'approved'],
    ['reject', 'rejected'],
    ['request-changes', 'revising'],
  ] as const)(
    'shows %s as decided the moment it is sent, the plan no longer reviewed',
    (choice, stage) => {
      mocks.run.answering = { choice }
      const { result } = review()
      expect(result.current.stage).toBe(stage)
      expect(result.current.waiting).toBe(false)
      expect(result.current.view).toBeUndefined()
      expect(result.current.line).toBe(STORY_PLAN_REVIEW_STAGES[stage].line)
      expect(result.current.shows('kept', true)).toBe(true)
      expect(result.current).not.toHaveProperty('hiddenLine')
      expect(result.current.buttons.every((b) => b.disabled)).toBe(true)
    },
  )

  it('follows the run as it moves on, and keeps no note open', () => {
    mocks.run.run = { ...RUN, status: 'running', park: undefined }
    const { result } = review()
    act(() => result.current.setNoteOpen(true))
    expect(result.current.stage).toBe('planning')
    expect(result.current.noteOpen).toBe(false)
    expect(result.current.buttons).toEqual([])
  })
})

describe('useStoryPlanReview — no planning run', () => {
  it('reviews nothing', () => {
    mocks.plan.reading = undefined
    const { result } = renderHook(() => useStoryPlanReview(undefined))
    expect(mocks.planArgs).toEqual([undefined, undefined, undefined])
    expect(result.current.stage).toBeUndefined()
    expect(result.current.runId).toBeUndefined()
    expect(result.current.title).toBe('')
    expect(result.current.buttons).toEqual([])
    expect(result.current.view).toBeUndefined()
  })

  it('says nothing of a note the person closed themselves once it is another plan', () => {
    mocks.run.run = RUN
    const { result, rerender } = review()
    act(() => result.current.setNoteOpen(true))
    act(() => result.current.setNote('Smaller steps.'))
    act(() => result.current.setNoteOpen(false))
    mocks.run.run = { ...RUN, park: { ...RUN.park!, parkedAt: 2 } }
    rerender()
    expect(result.current.noteUnsent).toBeUndefined()
    expect(result.current.note).toBe('Smaller steps.')
  })

  it('leaves the note being written on another story when a decision goes through after the switch', async () => {
    let settle: (ok: boolean) => void = () => undefined
    mocks.run.resume.mockImplementationOnce(
      () => new Promise<boolean>((resolve) => (settle = resolve)),
    )
    const { result, rerender } = renderHook(({ run }) => useStoryPlanReview(run), {
      initialProps: { run: RUN },
    })
    act(() => {
      result.current.setNoteOpen(true)
      result.current.setNote('Smaller steps.')
    })
    act(() => result.current.decide('request-changes', 'Smaller steps.'))
    rerender({ run: { ...RUN, id: 'other-run', storyId: 's2' } })
    act(() => {
      result.current.setNoteOpen(true)
      result.current.setNote('Print it too.')
    })
    await act(async () => settle(true))
    expect(result.current.noteOpen).toBe(true)
    expect(result.current.note).toBe('Print it too.')
    expect(result.current.noteUnsent).toBeUndefined()
  })

  it.each([
    ['opened', true],
    ['cancelled', false],
  ])('leaves a story’s note as it was when a note is %s on another story', (_, open) => {
    const { result, rerender } = renderHook(({ run }) => useStoryPlanReview(run), {
      initialProps: { run: RUN },
    })
    const other = { ...RUN, id: 'other-run', storyId: 's2' }
    const again = { ...RUN, park: { ...RUN.park!, parkedAt: 2 } } as StoryPlanReviewRun
    act(() => result.current.setNoteOpen(true))
    act(() => result.current.setNote('Smaller steps.'))
    if (open) act(() => result.current.setNoteOpen(false))
    rerender({ run: other })
    act(() => result.current.setNoteOpen(open))
    rerender({ run: again })
    expect(result.current.note).toBe('Smaller steps.')
    expect(result.current.noteUnsent).toBe(open ? undefined : true)
  })

  it('never shows one story’s note on another', () => {
    const { result, rerender } = renderHook(({ run }) => useStoryPlanReview(run), {
      initialProps: { run: RUN },
    })
    act(() => result.current.setNoteOpen(true))
    act(() => result.current.setNote('Smaller steps.'))
    rerender({ run: { ...RUN, id: 'other-run', storyId: 's2' } })
    expect(result.current.note).toBe('')
    expect(result.current.noteUnsent).toBeUndefined()
    rerender({ run: { ...RUN, id: 'plan-run-2' } })
    expect(result.current.note).toBe('Smaller steps.')
    expect(result.current.noteUnsent).toBe(true)
  })

  it('closes the note once it is another plan, says it was not sent, and starts the next with it', () => {
    const { result, rerender } = renderHook(({ run }) => useStoryPlanReview(run), {
      initialProps: { run: RUN },
    })
    act(() => {
      result.current.setNoteOpen(true)
      result.current.setNote('Smaller steps.')
    })
    expect(result.current.noteUnsent).toBeUndefined()
    const before = result.current.stop
    const again = { ...RUN, park: { ...RUN.park!, parkedAt: 2 } } as StoryPlanReviewRun
    rerender({ run: again })
    expect(result.current).toMatchObject({
      noteOpen: false,
      noteUnsent: true,
      note: 'Smaller steps.',
    })
    expect(result.current.stop).not.toBe(before)
    act(() => result.current.decide('approve'))
    expect(mocks.run.resume.mock.calls.at(-1)).toEqual([
      'approve',
      ...Array.from({ length: 6 }, () => undefined),
      { parkedAt: 2 },
    ])
    act(() => result.current.setNoteOpen(true))
    expect(result.current.noteUnsent).toBeUndefined()
  })
})
