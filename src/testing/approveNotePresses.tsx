import { useState, type ComponentType, type ReactElement } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import {
  PARK_ANSWERS_COPY,
  PARK_NOTE_COPY,
  processVariantReport,
  STOP_DRAFT_COPY,
  StopDrafts,
} from '../headless'
import {
  APPROVE,
  CHOOSER_CANCEL_LABEL,
  DECISION,
  EDITED,
  MERGE_LABEL,
  NOTE,
  RUN,
} from './approveNotePressesConstants'
import type { ApproveNoteDecision, ApproveNoteReviews } from './approveNotePressesTypes'

const press = (name: string | RegExp) =>
  fireEvent.click(screen.getAllByRole('button', { name })[0]!)
const field = () => screen.getByLabelText('Note for the agent') as HTMLTextAreaElement

/** A sign-off whose answer shows on its way, then ends as told while the run stands at `next`. */
function answered(
  review: (props: ApproveNoteDecision) => ReactElement,
  Unsent: ComponentType,
  ok: boolean,
  next: number,
): { settle: () => Promise<void> } {
  let end = () => {}
  function Page() {
    const [parkedAt, setParkedAt] = useState(5)
    const [answering, setAnswering] = useState<{ choice: 'request-changes' }>()
    const onChoose = () => {
      setAnswering({ choice: 'request-changes' })
      return new Promise<boolean>((resolve) => {
        end = () => {
          setParkedAt(next)
          setAnswering(undefined)
          resolve(ok)
        }
      })
    }
    const stop = { key: `stop-${parkedAt}`, parkedAt }
    return (
      <StopDrafts stop={stop.key}>
        <Unsent />
        {review({ ...DECISION, onChoose, stop, ...(answering ? { answering } : {}) })}
      </StopDrafts>
    )
  }
  render(<Page />)
  return { settle: () => act(async () => end()) }
}

/** An approval with words, from the press to how the work comes in and what is sent: the same on web and native. */
export function approveNotePresses({
  RunReportDecision,
  StorySignoffReview,
  UnsentStopWords,
}: ApproveNoteReviews): void {
  const reviews = {
    'a run with no story': (props: ApproveNoteDecision) => (
      <RunReportDecision
        {...props}
        run={RUN}
        now={10}
        view={processVariantReport(RUN, [], 10)}
        onOpenVariant={vi.fn()}
      />
    ),
    'a story': (props: ApproveNoteDecision) => (
      <StorySignoffReview {...props} projectId="demo" storyId="s1" storyRunId="r1" />
    ),
  }

  describe.each(Object.entries(reviews))('of %s', (_, review) => {
    const shown = (over: Partial<ApproveNoteDecision> = {}) => {
      const onChoose = vi.fn(() => new Promise<boolean>(() => {}))
      render(review({ ...DECISION, onChoose, ...over }))
      return onChoose
    }
    const sentWith = (onChoose: ReturnType<typeof vi.fn>, note: string) => {
      expect(onChoose).toHaveBeenCalledTimes(1)
      expect(onChoose.mock.calls[0]!.slice(0, 3)).toEqual(['approve', note, { mode: 'merge' }])
    }

    it('sends the words with how the work comes in', () => {
      const onChoose = shown()
      press(APPROVE)
      press(PARK_ANSWERS_COPY.send)
      expect(onChoose).not.toHaveBeenCalled()
      press(MERGE_LABEL)
      sentWith(onChoose, NOTE)
    })

    it('keeps the edited words when the chooser is cancelled', () => {
      const onChoose = shown()
      press(APPROVE)
      press(PARK_ANSWERS_COPY.editFirst)
      fireEvent.change(field(), { target: { value: EDITED } })
      press(PARK_ANSWERS_COPY.send)
      press(CHOOSER_CANCEL_LABEL)
      expect(field().value).toBe(EDITED)
      press(PARK_ANSWERS_COPY.send)
      press(MERGE_LABEL)
      sentWith(onChoose, EDITED)
    })

    const moving = () => {
      const onChoose = vi.fn(() => new Promise<boolean>(() => {}))
      const at = (parkedAt: number) => (
        <StopDrafts stop={`stop-${parkedAt}`}>
          <UnsentStopWords />
          {review({ ...DECISION, onChoose, stop: { key: `stop-${parkedAt}`, parkedAt } })}
        </StopDrafts>
      )
      const { rerender } = render(at(5))
      return { onChoose, comeBack: () => rerender(at(9)) }
    }

    it('closes how the work comes in once it is another sign-off, and keeps the person’s words', () => {
      const { onChoose, comeBack } = moving()
      press(APPROVE)
      press(PARK_ANSWERS_COPY.editFirst)
      fireEvent.change(field(), { target: { value: EDITED } })
      press(PARK_ANSWERS_COPY.send)
      comeBack()
      expect(screen.queryByRole('button', { name: MERGE_LABEL })).toBeNull()
      expect(document.body.textContent).toContain(STOP_DRAFT_COPY.changed)
      expect(document.body.textContent).toContain(EDITED)
      expect(onChoose).not.toHaveBeenCalled()
    })

    it('closes a request for changes and an edited answer the same way', () => {
      const first = moving()
      press('Request changes')
      fireEvent.change(screen.getByLabelText(PARK_NOTE_COPY.prompt), { target: { value: EDITED } })
      first.comeBack()
      expect(screen.queryByLabelText(PARK_NOTE_COPY.prompt)).toBeNull()
      expect(document.body.textContent).toContain(EDITED)
      cleanup()
      const second = moving()
      press(APPROVE)
      press(PARK_ANSWERS_COPY.editFirst)
      fireEvent.change(field(), { target: { value: EDITED } })
      second.comeBack()
      expect(screen.queryByLabelText('Note for the agent')).toBeNull()
      expect(document.body.textContent).toContain(EDITED)
      expect(second.onChoose).not.toHaveBeenCalled()
    })

    it('never calls the manager’s own words unsent', () => {
      const { comeBack } = moving()
      press(APPROVE)
      press(PARK_ANSWERS_COPY.send)
      comeBack()
      expect(document.body.textContent).toContain(STOP_DRAFT_COPY.nothingSent)
    })

    it.each([
      ['refused', 5],
      ['refused as the run is at another sign-off', 9],
    ])('keeps a request for changes when it is %s', async (_, next) => {
      const { settle } = answered(review, UnsentStopWords, false, next)
      press('Request changes')
      fireEvent.change(screen.getByLabelText(PARK_NOTE_COPY.prompt), { target: { value: EDITED } })
      press(PARK_NOTE_COPY.submitLabel)
      expect(screen.queryByLabelText(PARK_NOTE_COPY.prompt)).toBeNull()
      await settle()
      if (next === 5) {
        expect((screen.getByLabelText(PARK_NOTE_COPY.prompt) as HTMLTextAreaElement).value).toBe(
          EDITED,
        )
        expect(document.body.textContent).not.toContain(STOP_DRAFT_COPY.refused)
      } else {
        expect(screen.queryByLabelText(PARK_NOTE_COPY.prompt)).toBeNull()
        expect(document.body.textContent).toContain(STOP_DRAFT_COPY.refused)
        expect(document.body.textContent).toContain(EDITED)
      }
    })

    it('says nothing once a request for changes went through and the run is back at a sign-off', async () => {
      const { settle } = answered(review, UnsentStopWords, true, 9)
      press('Request changes')
      fireEvent.change(screen.getByLabelText(PARK_NOTE_COPY.prompt), { target: { value: EDITED } })
      press(PARK_NOTE_COPY.submitLabel)
      await settle()
      expect(document.body.textContent).not.toContain(EDITED)
      expect(document.body.textContent).not.toContain('not sent')
    })

    it('names the sign-off a decision was given at', () => {
      const { onChoose, comeBack } = moving()
      comeBack()
      press(APPROVE)
      press(PARK_ANSWERS_COPY.send)
      press(MERGE_LABEL)
      expect((onChoose.mock.calls as unknown[][])[0]![4]).toBe(9)
    })

    it('shows an answer another open card sent on its way, and takes no other', () => {
      shown({ answering: { choice: 'request-changes' } })
      expect(document.body.textContent).toContain('Sending it back…')
      expect(screen.queryByRole('button', { name: APPROVE })).toBeNull()
      cleanup()
      shown()
      expect(document.body.textContent).not.toContain('Sending it back…')
    })
  })
}
