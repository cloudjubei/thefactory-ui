import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  STOP_DRAFT_COPY,
  STORY_PLAN_REJECT_CONFIRM,
  STORY_PLAN_REVIEW_COPY,
  STORY_PLAN_REVIEW_STAGES,
  STORY_PLAN_REVIEW_TARGET_ATTR,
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

vi.mock('../../../../headless/hooks/useProcessRun', () => ({
  useProcessRun: () => ({ run: undefined, actionError: null, resume: async () => true }),
}))
vi.mock('../../../../headless/hooks/useStoryPlan', () => ({
  useStoryPlan: () => ({ reading: undefined, answering: {}, error: null }),
}))
vi.mock('../../process/ParkNoteComposer', () => ({
  default: ({
    copy,
    initialDraft,
    onDraftChange,
    onSend,
    onCancel,
  }: {
    copy: { submitLabel: string }
    initialDraft?: string
    onDraftChange?: (draft: string) => void
    onSend: (note: string) => void
    onCancel: () => void
  }) => (
    <div>
      <span data-testid="note-draft">{initialDraft}</span>
      <button type="button" onClick={() => onDraftChange?.('Keep the rework, drop the rest')}>
        Type note
      </button>
      <button type="button" onClick={() => onSend('Keep the rework')}>
        {copy.submitLabel}
      </button>
      <button type="button" onClick={onCancel}>
        Cancel note
      </button>
    </div>
  ),
}))

afterEach(cleanup)

describe('StoryPlanStrip — the plan waits', () => {
  it('reads Review the plan, the questions left, the run link and the three answers in order', () => {
    const onOpenRun = vi.fn()
    render(<StoryPlanStrip review={storyPlanReviewOf()} onOpenRun={onOpenRun} />)
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.title)).toBeTruthy()
    expect(screen.getByRole('button', { name: '2 of 2 questions to answer' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.openRun }))
    expect(onOpenRun).toHaveBeenCalledWith('plan-run')
    const labels = screen
      .getAllByRole('button')
      .map((b) => b.textContent)
      .filter((t) => ['Reject', 'Request changes', 'Approve plan'].includes(t ?? ''))
    expect(labels).toEqual(['Reject', 'Request changes', 'Approve plan'])
  })

  it('jumps to the first question left from the questions line', () => {
    const jump = vi.fn()
    render(<StoryPlanStrip review={storyPlanReviewOf(undefined, { jump })} onOpenRun={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: '2 of 2 questions to answer' }))
    expect(jump).toHaveBeenCalledWith('question:q-retry')
  })

  it('counts what the plan does as coloured text, each jumping to its first item', () => {
    const jump = vi.fn()
    render(<StoryPlanStrip review={storyPlanReviewOf(undefined, { jump })} onOpenRun={vi.fn()} />)
    const added = screen.getByRole('button', { name: '1 new feature' })
    expect(added.style.color).toBe('var(--status-review-soft-fg)')
    expect(screen.getByRole('button', { name: '1 changed' }).style.color).toBe(
      'var(--status-on_hold-soft-fg)',
    )
    expect(screen.getByRole('button', { name: '1 dropped' }).style.color).toBe(
      'var(--status-stuck-soft-fg)',
    )
    fireEvent.click(added)
    expect(jump).toHaveBeenLastCalledWith('feature:retry')
    fireEvent.click(screen.getByRole('button', { name: 'Story plan written' }))
    expect(jump).toHaveBeenLastCalledWith('overview')
    const kept = screen.getByText('1 unchanged')
    expect(kept.tagName).toBe('SPAN')
    expect(kept.style.color).toBe('var(--text-muted)')
  })

  it('switches Only what the plan changes, on to start', () => {
    const setOnly = vi.fn()
    render(
      <StoryPlanStrip review={storyPlanReviewOf(undefined, { setOnly })} onOpenRun={vi.fn()} />,
    )
    const toggle = screen.getByRole('switch', { name: STORY_PLAN_REVIEW_COPY.only })
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(toggle)
    expect(setOnly).toHaveBeenCalledWith(false)
  })

  it('approves at once, and opens the note for Request changes', () => {
    const decide = vi.fn()
    const setNoteOpen = vi.fn()
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { decide, setNoteOpen })}
        onOpenRun={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Approve plan' }))
    expect(decide).toHaveBeenCalledWith('approve')
    fireEvent.click(screen.getByRole('button', { name: 'Request changes' }))
    expect(setNoteOpen).toHaveBeenCalledWith(true)
  })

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

  it('asks before rejecting, and can keep the plan', () => {
    const decide = vi.fn()
    render(<StoryPlanStrip review={storyPlanReviewOf(undefined, { decide })} onOpenRun={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    expect(screen.getByText(STORY_PLAN_REJECT_CONFIRM.question)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: STORY_PLAN_REJECT_CONFIRM.cancel }))
    expect(decide).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    fireEvent.click(screen.getByRole('button', { name: STORY_PLAN_REJECT_CONFIRM.confirm }))
    expect(decide).toHaveBeenCalledWith('reject')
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
    fireEvent.click(screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.noteSend }))
    expect(decide).toHaveBeenCalledWith('request-changes', 'Keep the rework')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel note' }))
    expect(setNoteOpen).toHaveBeenCalledWith(false)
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
    fireEvent.click(screen.getByRole('button', { name: 'Type note' }))
    expect(setNote).toHaveBeenCalledWith('Keep the rework, drop the rest')
  })

  it('holds every answer while one is on its way', () => {
    const review = storyPlanReviewOf(undefined, {
      buttons: storyPlanReviewButtons(storyPlanDecisions('ready', 'approve')),
    })
    render(<StoryPlanStrip review={review} onOpenRun={vi.fn()} />)
    for (const name of ['Reject', 'Request changes', 'Approve plan']) {
      const button = screen.getByRole('button', { name: new RegExp(name) }) as HTMLButtonElement
      expect(button.disabled).toBe(true)
    }
    expect(screen.getByRole('button', { name: /Approve plan/ }).getAttribute('aria-busy')).toBe(
      'true',
    )
  })

  it('says questions are answered, and nothing about questions when there are none', () => {
    const base = storyPlanReviewOf()
    const answered = { ...base.view!, questionsLine: STORY_PLAN_REVIEW_COPY.questionsAnswered }
    const { rerender } = render(
      <StoryPlanStrip review={{ ...base, view: answered }} onOpenRun={vi.fn()} />,
    )
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.questionsAnswered)).toBeTruthy()
    const { questionsLine: _none, ...none } = answered
    rerender(<StoryPlanStrip review={{ ...base, view: none }} onOpenRun={vi.fn()} />)
    expect(screen.queryByText(STORY_PLAN_REVIEW_COPY.questionsAnswered)).toBeNull()
  })

  it('says why a decision or the plan did not go through', () => {
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { error: 'Refused' })}
        onOpenRun={vi.fn()}
      />,
    )
    expect(screen.getByText('Refused')).toBeTruthy()
  })

  it('scrolls a jump’s target into view', () => {
    const target = document.createElement('div')
    target.setAttribute(STORY_PLAN_REVIEW_TARGET_ATTR, 'feature:retry')
    const scrollIntoView = vi.fn()
    target.scrollIntoView = scrollIntoView
    document.body.appendChild(target)
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0)
      return 1
    })
    render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { flash: { target: 'feature:retry', key: 1 } })}
        onOpenRun={vi.fn()}
      />,
    )
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' })
    raf.mockRestore()
    target.remove()
  })
})

describe('StoryPlanStrip — once decided', () => {
  it.each(['approved', 'rejected', 'revising', 'planning', 'stopped'] as const)(
    'is one quiet line when %s',
    (stage) => {
      const { title, line } = STORY_PLAN_REVIEW_STAGES[stage]
      render(
        <StoryPlanStrip
          review={storyPlanReviewOf(undefined, {
            stage,
            waiting: false,
            view: undefined,
            title,
            ...(line ? { line } : {}),
          })}
          onOpenRun={vi.fn()}
        />,
      )
      expect(screen.getByText(title)).toBeTruthy()
      expect(screen.getByText(line!)).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Approve plan' })).toBeNull()
      expect(screen.queryByRole('switch')).toBeNull()
      expect(screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.openRun })).toBeTruthy()
    },
  )

  it('is nothing without a planning run', () => {
    const { container } = render(
      <StoryPlanStrip
        review={storyPlanReviewOf(undefined, { stage: undefined, runId: undefined })}
        onOpenRun={vi.fn()}
      />,
    )
    expect(container.innerHTML).toBe('')
  })
})

describe('StoryPlanStrip — already built', () => {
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
