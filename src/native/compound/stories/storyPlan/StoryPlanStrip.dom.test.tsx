import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock(
  'react-native',
  async () => (await import('../../supervisor/nativeTestMocks')).reactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../primitives/Button', async () => ({
  Button: (await import('./nativeStoryPlanMocks')).nativePrimitivesMock.Button,
}))
vi.mock('../../../primitives/Textarea', async () => ({
  Textarea: (await import('./nativeStoryPlanMocks')).nativePrimitivesMock.Textarea,
}))
vi.mock('../../../primitives/Alert', () => ({
  default: ({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) => (
    <div>
      {children}
      <button aria-label="Dismiss" onClick={onDismiss} />
    </div>
  ),
}))
vi.mock('../../../../headless/hooks/useProcessRun', () => ({
  useProcessRun: () => ({ run: undefined, actionError: null, resume: async () => true }),
}))
vi.mock('../../../../headless/hooks/useStoryPlan', () => ({
  useStoryPlan: () => ({ reading: undefined, answering: {}, error: null }),
}))
vi.mock('../../process/ParkNoteComposer', () => ({
  default: ({
    initialDraft,
    onDraftChange,
    onSend,
    onCancel,
  }: {
    initialDraft?: string
    onDraftChange?: (draft: string) => void
    onSend: (note: string) => void
    onCancel: () => void
  }) => (
    <div>
      <span data-testid="note-draft">{initialDraft}</span>
      <button onClick={() => onDraftChange?.('Keep the rework, drop the rest')}>Type note</button>
      <button onClick={() => onSend('Keep the rework')}>Send note</button>
      <button onClick={onCancel}>Cancel note</button>
    </div>
  ),
}))

import {
  STOP_DRAFT_COPY,
  STORY_PLAN_REJECT_CONFIRM,
  STORY_PLAN_REVIEW_COPY,
  STORY_PLAN_REVIEW_STAGES,
  storyPlanDecisions,
  storyPlanReviewButtons,
  type StoryPlanReview,
  useStoryPlanReview,
} from '../../../../headless'
import {
  STORY_PLAN_REVIEW_READING,
  storyPlanReviewOf,
  storyPlanRunAt,
} from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanStrip from './StoryPlanStrip'

afterEach(cleanup)

describe('native StoryPlanStrip — the plan waits', () => {
  it('keeps a note for an earlier plan in view until it is put away, and closes what was asked of it', () => {
    const setNote = vi.fn()
    const strip = (over: Partial<StoryPlanReview>) => (
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { setNote, ...over })}
        onOpenRun={vi.fn()}
      />
    )
    const { rerender } = render(strip({ stop: 'first' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    expect(screen.queryByText(STORY_PLAN_REJECT_CONFIRM.question)).not.toBeNull()
    rerender(strip({ stop: 'second', noteUnsent: true, note: 'Smaller steps.' }))
    expect(screen.queryByText(STORY_PLAN_REJECT_CONFIRM.question)).toBeNull()
    expect(document.body.textContent).toContain(STOP_DRAFT_COPY.changed)
    expect(document.body.textContent).toContain('Smaller steps.')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(setNote).toHaveBeenCalledWith('')
  })

  it('reads Review the plan, the questions left, the counts and the three answers', () => {
    const jump = vi.fn()
    const onOpenRun = vi.fn()
    render(<StoryPlanStrip review={storyPlanReviewOf(undefined, { jump })} onOpenRun={onOpenRun} />)
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.title)).toBeTruthy()
    fireEvent.click(screen.getByText('2 of 2 questions to answer'))
    expect(jump).toHaveBeenCalledWith('question:q-retry')
    fireEvent.click(screen.getByText('1 changed'))
    expect(jump).toHaveBeenLastCalledWith('feature:tests')
    expect(screen.getByText('1 unchanged')).toBeTruthy()
    fireEvent.click(screen.getByText(STORY_PLAN_REVIEW_COPY.openRun))
    expect(onOpenRun).toHaveBeenCalledWith('plan-run')
    expect(screen.getByText('Reject')).toBeTruthy()
    expect(screen.getByText('Request changes')).toBeTruthy()
    expect(screen.getByText('Approve plan')).toBeTruthy()
  })

  it('switches Only what the plan changes', () => {
    const setOnly = vi.fn()
    render(
      <StoryPlanStrip review={storyPlanReviewOf(undefined, { setOnly })} onOpenRun={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole('switch', { name: STORY_PLAN_REVIEW_COPY.only }))
    expect(setOnly).toHaveBeenCalledWith(false)
  })

  it('approves, opens the note, and asks before rejecting', () => {
    const decide = vi.fn()
    const setNoteOpen = vi.fn()
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { decide, setNoteOpen })}
        onOpenRun={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByText('Approve plan'))
    expect(decide).toHaveBeenCalledWith('approve')
    fireEvent.click(screen.getByText('Request changes'))
    expect(setNoteOpen).toHaveBeenCalledWith(true)
    fireEvent.click(screen.getByText('Reject'))
    fireEvent.click(screen.getByText(STORY_PLAN_REJECT_CONFIRM.cancel))
    expect(decide).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('Reject'))
    fireEvent.click(screen.getByText(STORY_PLAN_REJECT_CONFIRM.confirm))
    expect(decide).toHaveBeenLastCalledWith('reject')
  })

  it('never calls a note the person cancelled not sent, after a note on another story', () => {
    const Page = ({ story, at }: { story: string; at: number }) => (
      <StoryPlanStrip review={useStoryPlanReview(storyPlanRunAt(story, at))} onOpenRun={vi.fn()} />
    )
    const { rerender } = render(<Page story="s1" at={1} />)
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    fireEvent.click(screen.getByText('Type note'))
    fireEvent.click(screen.getByText('Cancel note'))
    rerender(<Page story="s2" at={1} />)
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    rerender(<Page story="s1" at={2} />)
    expect(document.body.textContent).not.toContain(STOP_DRAFT_COPY.changed)
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    rerender(<Page story="s1" at={3} />)
    expect(document.body.textContent).toContain(STOP_DRAFT_COPY.changed)
  })

  it('starts the note from the words already typed, keeping every edit in the review', () => {
    const setNote = vi.fn()
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, {
          noteOpen: true,
          note: 'Keep the rework',
          setNote,
        })}
        onOpenRun={vi.fn()}
      />,
    )
    expect(screen.getByTestId('note-draft').textContent).toBe('Keep the rework')
    fireEvent.click(screen.getByText('Type note'))
    expect(setNote).toHaveBeenCalledWith('Keep the rework, drop the rest')
  })

  it('sends the note to the planner, or puts it away', () => {
    const decide = vi.fn()
    const setNoteOpen = vi.fn()
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { decide, setNoteOpen, noteOpen: true })}
        onOpenRun={vi.fn()}
      />,
    )
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.notePrompt)).toBeTruthy()
    fireEvent.click(screen.getByText('Send note'))
    expect(decide).toHaveBeenCalledWith('request-changes', 'Keep the rework')
    fireEvent.click(screen.getByText('Cancel note'))
    expect(setNoteOpen).toHaveBeenCalledWith(false)
  })

  it('holds every answer while one is on its way, and says why one failed', () => {
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, {
          buttons: storyPlanReviewButtons(storyPlanDecisions('ready', 'approve')),
          error: 'Refused',
        })}
        onOpenRun={vi.fn()}
      />,
    )
    for (const label of ['Reject', 'Request changes', 'Approve plan']) {
      expect((screen.getByText(label) as HTMLButtonElement).disabled).toBe(true)
    }
    expect(screen.getByText('Refused')).toBeTruthy()
  })
})

describe('native StoryPlanStrip — once decided', () => {
  it.each(['approved', 'rejected', 'revising'] as const)('is one quiet line when %s', (stage) => {
    const { title, line } = STORY_PLAN_REVIEW_STAGES[stage]
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, {
          stage,
          waiting: false,
          view: undefined,
          title,
          line: line!,
        })}
        onOpenRun={vi.fn()}
      />,
    )
    expect(screen.getByText(title)).toBeTruthy()
    expect(screen.getByText(line!)).toBeTruthy()
    expect(screen.queryByText('Approve plan')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
  })

  it('is nothing without a planning run', () => {
    const { container } = render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { stage: undefined })}
        onOpenRun={vi.fn()}
      />,
    )
    expect(container.innerHTML).toBe('')
  })
})

describe('StoryPlanStrip (native) — already built', () => {
  const built = () =>
    storyPlanReviewOf({
      ...STORY_PLAN_REVIEW_READING,
      view: {
        ...STORY_PLAN_REVIEW_READING.view,
        built: [
          { featureId: 'docs', evidence: 'On dev in 4f2a.', at: 'T' },
          { evidence: 'All of it ships on dev.', at: 'T' },
        ],
      },
    })

  it('counts what the planner found already built and says where each is', () => {
    const jump = vi.fn()
    render(<StoryPlanStrip review={{ ...built(), jump }} onOpenRun={vi.fn()} />)
    fireEvent.click(screen.getByText('2 already built'))
    expect(jump).toHaveBeenCalledWith('feature:docs')
    expect(screen.getByText('Docs')).toBeTruthy()
    expect(screen.getByText('— On dev in 4f2a.')).toBeTruthy()
    expect(screen.getByText('The story')).toBeTruthy()
  })

  it('says nothing about it when nothing is flagged', () => {
    render(<StoryPlanStrip review={storyPlanReviewOf()} onOpenRun={vi.fn()} />)
    expect(screen.queryByText(/already built/)).toBeNull()
  })
})
