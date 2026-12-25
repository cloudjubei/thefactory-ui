import type { ComponentType } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ProcessRun } from 'thefactory-tools/types'
import { expect, it } from 'vitest'

import { STOP_DRAFT_COPY, useStopDraft, type UseTicketReviewRun } from '../headless'

/** What a review's decision card stands in as: a reply being edited, and Send. */
export function StandInDecisionCard({ onAnswer }: { onAnswer: (answer: never) => unknown }) {
  useStopDraft({ open: true, words: 'My own reply.' })
  return <button onClick={() => onAnswer({ choice: 'approve' } as never)}>Send it</button>
}

type ScreenProps = {
  groupId: string
  ticketKey: string
  onOpenStory: () => void
  onOpenPartStory: () => void
  onOpenRun: () => void
  onOpenChat: () => void
}

const run = (parkedAt: number): ProcessRun =>
  ({ id: 'review', park: { reason: 'gate', stepId: 'decide', parkedAt } }) as unknown as ProcessRun

const text = () => document.body.textContent ?? ''

/** A reply edited on a ticket's page outlives the review's decision going away: the same on web and native. */
export function ticketReviewPresses(
  Screen: ComponentType<ScreenProps>,
  show: (reviewRun: UseTicketReviewRun) => void,
): void {
  const open = () => {
    let end = (_: boolean) => {}
    const at = (parkedAt: number | undefined) => {
      show({
        run: parkedAt === undefined ? undefined : run(parkedAt),
        kind: parkedAt === undefined ? undefined : 'decision',
        working: undefined,
        merge: undefined,
        answerGate: () => new Promise<boolean>((resolve) => (end = resolve)),
        carryOn: async () => true,
      })
      return (ticketKey = 'MENU-1') => (
        <Screen
          groupId="shop"
          ticketKey={ticketKey}
          onOpenStory={() => {}}
          onOpenPartStory={() => {}}
          onOpenRun={() => {}}
          onOpenChat={() => {}}
        />
      )
    }
    const { rerender } = render(at(1)())
    return {
      show: (parkedAt: number | undefined, ticketKey?: string) => rerender(at(parkedAt)(ticketKey)),
      end: (ok: boolean) => act(async () => end(ok)),
    }
  }

  it('keeps the reply when the review was answered elsewhere, on that ticket alone', () => {
    const page = open()
    page.show(undefined)
    expect(text()).toContain(STOP_DRAFT_COPY.changed)
    expect(text()).toContain('My own reply.')
    page.show(undefined, 'MENU-2')
    expect(text()).not.toContain('My own reply.')
  })

  it('says a reply was not sent when it was refused for an earlier decision, and nothing once it went', async () => {
    const page = open()
    fireEvent.click(screen.getByRole('button', { name: 'Send it' }))
    page.show(undefined)
    expect(text()).not.toContain('My own reply.')
    await page.end(false)
    expect(text()).toContain(STOP_DRAFT_COPY.refused)
    page.show(2)
    fireEvent.click(screen.getByRole('button', { name: 'Send it' }))
    page.show(undefined)
    await page.end(true)
    expect(text()).not.toContain('My own reply.')
  })
}
