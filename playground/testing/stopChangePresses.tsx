import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PROCESS_NOTE_MAX_CHARS } from 'thefactory-tools/constants'
import type { ProcessRun } from 'thefactory-tools/types'
import {
  PROCESS_CLOSE_UNMERGED_CONFIRM_COPY,
  FEATURE_SPLIT_NOTE_PLACEHOLDER,
  FEATURE_SPLIT_SEND_LABEL,
  FEATURE_SPLIT_TITLE_PLACEHOLDER,
  FilesProvider,
  PARK_ANSWERS_COPY,
  PARK_NOTE_COPY,
  PARK_NOTE_TOO_LONG,
  PROOF_CHANGE_NOTE_PLACEHOLDER,
  PROOF_CHANGE_SEND_LABEL,
  processStopRef,
  STOP_DRAFT_COPY,
  StopDrafts,
  STORY_PLAN_REJECT_CONFIRM,
  storyPlanDecisions,
  groupPlanLegRows,
  inlineReviewDecisionActions,
  groupPlanStopKey,
  type GroupPlanActionView,
  type GroupPlanView,
} from 'thefactory-ui/headless'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import {
  ALREADY_BUILT,
  BLOCKED,
  offering,
  OUT_OF_TURNS,
  OVER_SPEND,
} from '../../src/testing/parkCardPressesConstants'
import { SPLIT_FEATURE_RUN } from '../scenes/featureSplitFixtures'
import { HOLD_WAITING } from '../scenes/groupPlanHoldFixtures'
import { FixtureRefusal, OnFixtures } from '../scenes/onFixtures'
import type { StopChangeParts } from './stopChangePressesTypes'

const WORDS = 'Only for this one.'
const press = (name: string | RegExp, at = 0) =>
  fireEvent.click(screen.getAllByRole('button', { name })[at]!)
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } })
const page = () => document.body.textContent ?? ''
const switches = () => screen.getAllByRole('switch').map((one) => one.getAttribute('aria-checked'))

/** An answer on its way, until it is told how it ended. */
const answer = () => {
  let end = (_: boolean) => {}
  const sending = new Promise<boolean>((resolve) => (end = resolve))
  return { sending, settle: (ok: boolean) => act(async () => end(ok)) }
}

/** What a form needs before it can be sent: a point to move and its title, or another kind of proof. */
const fillIn = (choice: string) => {
  fireEvent.click(screen.getAllByRole('switch').find((one) => !isDisabled(one))!)
  if (choice === 'split-follow-up') {
    type(screen.getByLabelText(FEATURE_SPLIT_TITLE_PLACEHOLDER), 'The rest')
  }
}
const isDisabled = (one: HTMLElement) =>
  one.hasAttribute('disabled') || one.getAttribute('aria-disabled') === 'true'

const later = (run: ProcessRun): ProcessRun => ({
  ...run,
  park: { ...run.park!, parkedAt: run.park!.parkedAt + 60_000 },
})

const asking = (site: string): ProcessRun =>
  ({
    ...offering(BLOCKED, ['allow-site', 'more-info']),
    offered: [
      { choice: 'allow-site', label: `Always allow ${site}`, detail: 'It goes.' },
      { choice: 'more-info', label: 'Tell it more', detail: 'It goes.' },
    ],
    park: {
      ...BLOCKED.park,
      ask: {
        kind: 'permission',
        agent: 'developer',
        title: `Open ${site}`,
        detail: `May I open ${site}?`,
        request: { actionId: `ask-${site}`, actionKind: 'network-unlock', host: site },
      },
    },
  }) as unknown as ProcessRun

/** What is open at a stop never answers the next one: the same on web and native. */
export function stopChangePresses({
  ParkBlock,
  UnsentStopWords,
  PlanGateDecisions,
  GroupPlanActions,
  GroupPlanGate,
  GroupPlanGatePanel,
  ColleagueReviewDecisionCard,
}: StopChangeParts): void {
  const card = (run: ProcessRun) => {
    const onChoose = vi.fn()
    const other = vi.fn<() => Promise<boolean> | void>()
    const at = (shown: ProcessRun) => (
      <OnFixtures>
        <FilesProvider>
          <MemoryRouter>
            <StopDrafts stop={processStopRef(shown)?.key}>
              <UnsentStopWords />
              <ParkBlock
                run={shown}
                managerLine={undefined}
                onChoose={onChoose}
                onChangeProof={other}
                onSplitFollowUp={other}
                onAnswerRequest={other}
                onDelegate={async () => true}
                onDrill={other}
              />
            </StopDrafts>
          </MemoryRouter>
        </FilesProvider>
      </OnFixtures>
    )
    const { rerender } = render(at(run))
    return { onChoose, other, show: (next: ProcessRun) => rerender(at(next)) }
  }

  describe('a stop’s card', () => {
    it('closes an added note, keeps its words in view and answers the new stop with none of them', () => {
      const { onChoose, show } = card(offering(OUT_OF_TURNS, ['continue']))
      press(PARK_ANSWERS_COPY.addNote)
      type(screen.getByRole('textbox'), WORDS)
      show(later(offering(OUT_OF_TURNS, ['continue'])))
      expect(screen.queryByRole('textbox')).toBeNull()
      expect(screen.queryByRole('button', { name: PARK_NOTE_COPY.submitLabel })).toBeNull()
      expect(page()).toContain(STOP_DRAFT_COPY.changed)
      expect(page()).toContain(WORDS)
      expect(onChoose).not.toHaveBeenCalled()
      press('Do continue now')
      expect(onChoose.mock.calls[0]!.slice(0, 2)).toEqual(['continue', undefined])
    })

    it('starts the next note with the words that were not sent, once the person opens it', () => {
      const { onChoose, show } = card(offering(OUT_OF_TURNS, ['continue']))
      press(PARK_ANSWERS_COPY.addNote)
      type(screen.getByRole('textbox'), WORDS)
      show(later(offering(OUT_OF_TURNS, ['continue'])))
      press(PARK_ANSWERS_COPY.addNote)
      expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(WORDS)
      expect(page()).not.toContain(STOP_DRAFT_COPY.changed)
      press('Do continue now')
      expect(onChoose.mock.calls[0]!.slice(0, 2)).toEqual(['continue', WORDS])
    })

    it('never grants one site from a note opened on another', () => {
      const { onChoose, show } = card(asking('a.test'))
      press(PARK_ANSWERS_COPY.addNote)
      type(screen.getByRole('textbox'), WORDS)
      show(asking('b.test'))
      expect(screen.queryByRole('textbox')).toBeNull()
      expect(screen.queryByRole('button', { name: 'Always allow a.test' })).toBeNull()
      expect(page()).toContain(WORDS)
      press('Always allow b.test')
      expect(onChoose.mock.calls[0]!.slice(0, 2)).toEqual(['allow-site', undefined])
    })

    it('closes an answer in the person’s own words', () => {
      const { onChoose, show } = card(asking('a.test'))
      press('Tell it more')
      type(screen.getByRole('textbox'), WORDS)
      show(asking('b.test'))
      expect(screen.queryByRole('textbox')).toBeNull()
      expect(page()).toContain(WORDS)
      expect(onChoose).not.toHaveBeenCalled()
    })

    it.each([
      ['stopping the run', 'abandon', 'Stop the run'],
      ['closing it unmerged', 'close-unmerged', PROCESS_CLOSE_UNMERGED_CONFIRM_COPY.confirm],
    ] as const)('closes the question before %s', (_, choice, confirm) => {
      const { onChoose, show } = card(offering(OUT_OF_TURNS, ['continue', choice]))
      press(`Do ${choice} now`)
      expect(screen.getAllByRole('button', { name: confirm }).length).toBeGreaterThan(0)
      show(later(offering(OUT_OF_TURNS, ['continue', choice])))
      expect(screen.queryByRole('button', { name: confirm })).toBeNull()
      expect(page()).toContain(STOP_DRAFT_COPY.nothingSent)
      expect(onChoose).not.toHaveBeenCalled()
    })

    it('takes back what was picked for a new try: its spend and its turn limit', () => {
      const { onChoose, show } = card(OVER_SPEND)
      const spend = () => screen.getByLabelText('Spend for this attempt') as HTMLInputElement
      const offered = spend().value
      type(spend(), '9')
      show(later(OVER_SPEND))
      expect(spend().value).toBe(offered)
      expect(page()).toContain(STOP_DRAFT_COPY.nothingSent)
      expect(onChoose).not.toHaveBeenCalled()
    })

    it.each([
      ['the proof', 'change-proof', PROOF_CHANGE_NOTE_PLACEHOLDER],
      ['what moves to a follow-up', 'split-follow-up', FEATURE_SPLIT_NOTE_PLACEHOLDER],
    ])('closes a change of %s, and keeps its words', (_, choice, field) => {
      const { other, show } = card(SPLIT_FEATURE_RUN)
      const label = document.querySelector(
        `[data-answer="${choice}"] button,[data-testid="park-answer-${choice}"] [role="button"]`,
      )!
      fireEvent.click(label)
      type(screen.getByLabelText(field), WORDS)
      show(later(SPLIT_FEATURE_RUN))
      expect(screen.queryByLabelText(field)).toBeNull()
      expect(page()).toContain(WORDS)
      expect(other).not.toHaveBeenCalled()
    })

    it.each([
      ['the proof', 'change-proof', PROOF_CHANGE_NOTE_PLACEHOLDER, PROOF_CHANGE_SEND_LABEL],
      [
        'what moves to a follow-up',
        'split-follow-up',
        FEATURE_SPLIT_NOTE_PLACEHOLDER,
        FEATURE_SPLIT_SEND_LABEL,
      ],
    ])(
      'keeps a refused change of %s, and opens it again as it was',
      async (_, choice, field, send) => {
        const { other } = card(SPLIT_FEATURE_RUN)
        const { sending, settle } = answer()
        other.mockReturnValue(sending)
        const openForm = () =>
          fireEvent.click(
            document.querySelector(
              `[data-answer="${choice}"] button,[data-testid="park-answer-${choice}"] [role="button"]`,
            )!,
          )
        openForm()
        fillIn(choice)
        type(screen.getByLabelText(field), WORDS)
        const picked = switches()
        press(send)
        expect(other).toHaveBeenCalledTimes(1)
        expect(page()).not.toContain(WORDS)
        await settle(false)
        expect(page()).toContain(STOP_DRAFT_COPY.refused)
        expect(page()).toContain(WORDS)
        openForm()
        expect((screen.getByLabelText(field) as HTMLTextAreaElement).value).toBe(WORDS)
        expect(switches()).toEqual(picked)
        expect(page()).not.toContain(STOP_DRAFT_COPY.refused)
      },
    )

    it('says a note was not sent when the host refused it for an earlier stop', async () => {
      const { onChoose, show } = card(offering(OUT_OF_TURNS, ['continue']))
      const { sending, settle } = answer()
      onChoose.mockReturnValue(sending)
      press(PARK_ANSWERS_COPY.addNote)
      type(screen.getByRole('textbox'), WORDS)
      press('Do continue now')
      show(later(offering(OUT_OF_TURNS, ['continue'])))
      expect(page()).not.toContain(WORDS)
      await settle(false)
      expect(page()).toContain(STOP_DRAFT_COPY.refused)
      expect(page()).toContain(WORDS)
    })

    it('says nothing when nothing was open, and keeps what is open while the same stop is read again', () => {
      const run = offering(OUT_OF_TURNS, ['continue'])
      const { show } = card(run)
      show(later(run))
      expect(page()).not.toContain('The stop changed')
      press(PARK_ANSWERS_COPY.addNote)
      type(screen.getByRole('textbox'), WORDS)
      show({ ...later(run), updatedAt: 99 } as ProcessRun)
      expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(WORDS)
    })

    it('names the stop an answer was given at', () => {
      const { onChoose, show } = card(offering(ALREADY_BUILT, ['continue']))
      show(later(offering(ALREADY_BUILT, ['continue'])))
      press('Do continue now')
      expect(onChoose.mock.calls[0]![7]).toEqual({ pressed: 'continue', parkedAt: 60_005 })
    })
  })

  it('keeps a reply edited on a review’s decision when the run comes back with another', () => {
    const onChoose = vi.fn()
    const at = (stop: string) => (
      <StopDrafts stop={stop}>
        <UnsentStopWords />
        <ColleagueReviewDecisionCard
          key={stop}
          draft="Looks fine."
          actions={inlineReviewDecisionActions()}
          prs={[]}
          onChoose={onChoose}
        />
      </StopDrafts>
    )
    const { rerender } = render(at('first'))
    type(screen.getAllByRole('textbox')[0]!, WORDS)
    rerender(at('second'))
    expect((screen.getAllByRole('textbox')[0] as HTMLTextAreaElement).value).toBe('Looks fine.')
    expect(page()).toContain(WORDS)
    expect(onChoose).not.toHaveBeenCalled()
  })

  describe('a plan’s answers', () => {
    const plan = () => {
      const onDecide = vi.fn()
      const at = (stop: string) => (
        <OnFixtures>
          <FilesProvider>
            <MemoryRouter>
              <StopDrafts stop={stop}>
                <UnsentStopWords />
                <PlanGateDecisions
                  key={stop}
                  decisions={storyPlanDecisions('ready', undefined)}
                  onDecide={onDecide}
                />
              </StopDrafts>
            </MemoryRouter>
          </FilesProvider>
        </OnFixtures>
      )
      const { rerender } = render(at('first'))
      return { onDecide, change: () => rerender(at('second')) }
    }

    it('closes the note for the planner once the plan is another, and keeps it in view', () => {
      const { onDecide, change } = plan()
      press('Request changes')
      type(screen.getByRole('textbox'), WORDS)
      change()
      expect(screen.queryByRole('textbox')).toBeNull()
      expect(page()).toContain(WORDS)
      expect(onDecide).not.toHaveBeenCalled()
    })

    it('gives a refused note for the planner back, and says nothing once one went through', async () => {
      const { onDecide } = plan()
      const refused = answer()
      onDecide.mockReturnValue(refused.sending)
      press('Request changes')
      type(screen.getByRole('textbox'), WORDS)
      press(PARK_NOTE_COPY.submitLabel)
      await refused.settle(false)
      expect(page()).toContain(STOP_DRAFT_COPY.refused)
      press('Request changes')
      expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(WORDS)
      expect(page()).not.toContain(STOP_DRAFT_COPY.refused)
      const sent = answer()
      onDecide.mockReturnValue(sent.sending)
      press(PARK_NOTE_COPY.submitLabel)
      await sent.settle(true)
      expect(page()).not.toContain(WORDS)
    })

    it('closes the question before rejecting it', () => {
      const { change } = plan()
      press('Reject')
      change()
      expect(page()).not.toContain(STORY_PLAN_REJECT_CONFIRM.question)
      expect(page()).toContain(STOP_DRAFT_COPY.nothingSent)
    })

    it('closes a story’s question once what it says is no longer so', () => {
      const onAction = vi.fn()
      const remove = (names: string[]) =>
        [
          {
            action: 'remove',
            label: 'Remove',
            pending: false,
            disabled: false,
            confirm: {
              question: 'Remove it?',
              lists: [{ label: 'Also removed', names }],
              confirm: 'Yes, remove',
              cancel: 'Keep it',
            },
          },
        ] as unknown as GroupPlanActionView[]
      const { rerender } = render(<GroupPlanActions actions={remove([])} onAction={onAction} />)
      press('Remove')
      rerender(<GroupPlanActions actions={remove([])} onAction={onAction} />)
      expect(screen.getAllByRole('button', { name: 'Yes, remove' })).toHaveLength(1)
      rerender(<GroupPlanActions actions={remove(['The guide'])} onAction={onAction} />)
      expect(screen.queryByRole('button', { name: 'Yes, remove' })).toBeNull()
      rerender(<GroupPlanActions actions={remove([])} onAction={onAction} />)
      expect(screen.queryByRole('button', { name: 'Yes, remove' })).toBeNull()
    })

    const planned = (requests: number, standing: GroupPlanView['legs'][number]['standing']) => {
      const [first, ...rest] = HOLD_WAITING.legs
      const changeRequests = Array.from({ length: requests }, () => ({
        note: 'Smaller steps.',
        at: '2026-12-12T10:00:00.000Z',
      }))
      return {
        ...HOLD_WAITING,
        legs: [{ ...first!, standing, plan: { ...first!.plan!, changeRequests } }, ...rest],
      }
    }
    const group = () => {
      const onDecide = vi.fn()
      const onAction = vi.fn()
      const at = (view: GroupPlanView) => (
        <OnFixtures>
          <FilesProvider>
            <MemoryRouter>
              <GroupPlanGatePanel
                stop={groupPlanStopKey(view)}
                phase="ready"
                rows={groupPlanLegRows(view, {})}
                decisions={storyPlanDecisions('ready', undefined)}
                onDecide={onDecide}
                onAnswer={vi.fn()}
                onOpenRun={vi.fn()}
                onAction={onAction}
              />
            </MemoryRouter>
          </FilesProvider>
        </OnFixtures>
      )
      const { rerender } = render(at(planned(0, 'waiting')))
      return { onDecide, onAction, show: (view: GroupPlanView) => rerender(at(view)) }
    }

    const late = () => {
      const sent = vi.fn()
      const at = (parkedAt: number): GroupPlanView => ({
        ...HOLD_WAITING,
        legs: HOLD_WAITING.legs.map((leg) =>
          leg.park ? { ...leg, park: { ...leg.park, parkedAt } } : leg,
        ),
      })
      const seen = Object.fromEntries(
        HOLD_WAITING.legs.flatMap((leg) => (leg.park ? [[leg.legId, 5]] : [])),
      )
      let shown = at(5)
      render(
        <OnFixtures
          routes={{
            '/api/v1/process-group-runs/{groupRunId}/plan': () => shown,
            'POST /api/v1/process-group-runs/{groupRunId}/plan': (_, __, body) => {
              sent(body)
              shown = at(9)
              throw new FixtureRefusal(409, { error: 'The plans moved on.', code: 'stop-moved-on' })
            },
          }}
        >
          <FilesProvider>
            <MemoryRouter>
              <GroupPlanGate groupRunId={HOLD_WAITING.groupRunId} />
            </MemoryRouter>
          </FilesProvider>
        </OnFixtures>,
      )
      return { sent, seen }
    }

    it('holds a note for a group’s planners back past what the host takes, and says why', () => {
      const { onDecide } = group()
      const send = () => screen.getByRole('button', { name: PARK_NOTE_COPY.submitLabel })
      fireEvent.click(screen.getAllByRole('button', { name: 'Request changes' })[0]!)
      type(screen.getByRole('textbox'), 'x'.repeat(PROCESS_NOTE_MAX_CHARS + 1))
      expect(page()).toContain(PARK_NOTE_TOO_LONG)
      fireEvent.click(send())
      expect(onDecide).not.toHaveBeenCalled()
      const most = 'x'.repeat(PROCESS_NOTE_MAX_CHARS)
      type(screen.getByRole('textbox'), ` ${most} `)
      expect(page()).not.toContain(PARK_NOTE_TOO_LONG)
      fireEvent.click(send())
      expect(onDecide).toHaveBeenCalledWith('request-changes', most)
    })

    it('sends a group’s decision on the plans the person saw, and shows the plans as they are when it came too late', async () => {
      const { sent, seen } = late()
      const ask = async () =>
        fireEvent.click((await screen.findAllByRole('button', { name: 'Request changes' }))[0]!)
      await ask()
      type(screen.getByRole('textbox'), WORDS)
      press(PARK_NOTE_COPY.submitLabel)
      await waitFor(() => expect(page()).toContain(STOP_DRAFT_COPY.refused))
      expect(sent.mock.calls[0]![0]).toMatchObject({ choice: 'request-changes', stops: seen })
      expect(page()).toContain(WORDS)
      expect(page()).toContain('The plans moved on.')
      await ask()
      press(PARK_NOTE_COPY.submitLabel)
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(2))
      const later = Object.fromEntries(Object.keys(seen).map((id) => [id, 9]))
      expect(sent.mock.calls[1]![0]).toMatchObject({ note: WORDS, stops: later })
    })

    it('rejects one story’s plan as the person saw it', async () => {
      const { sent, seen } = late()
      fireEvent.click((await screen.findAllByRole('button', { name: 'Reject' }))[0]!)
      press('Reject')
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(1))
      expect(sent.mock.calls[0]![0]).toMatchObject({ choice: 'reject', stops: seen })
    })

    it('closes a group’s note for the planner once one of its plans is another', () => {
      const { onDecide, show } = group()
      press('Request changes')
      type(screen.getByRole('textbox'), WORDS)
      show(planned(1, 'waiting'))
      expect(screen.queryByRole('textbox')).toBeNull()
      expect(page()).toContain(WORDS)
      expect(onDecide).not.toHaveBeenCalled()
    })

    it('closes the question about one story’s plan once that plan was written anew', () => {
      const { onAction, show } = group()
      const asked = () => screen.queryAllByRole('button', { name: 'Keep it' })
      press('Reject')
      expect(asked()).toHaveLength(1)
      show(planned(1, 'waiting'))
      expect(asked()).toHaveLength(0)
      expect(onAction).not.toHaveBeenCalled()
    })
  })
}
