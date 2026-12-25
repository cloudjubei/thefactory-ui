import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ProcessRun } from 'thefactory-tools/types'
import { expect, it, vi } from 'vitest'

import {
  ANSWER_NOTE_COPY,
  PARK_ANSWERS_COPY,
  processWaitingView,
  RETRY_NOTE_COPY,
} from '../headless'
import {
  ALREADY_BUILT,
  BLOCKED,
  NOT_BROUGHT_IN,
  NOTED,
  NOTED_ASK_CHOICES,
  NOTED_CHOICES,
  offering,
  OUT_OF_TURNS,
  OVER_SPEND,
  manager,
  RAISE,
} from './parkCardPressesConstants'
import type { ParkCardProps, ParkCards } from './parkCardPressesTypes'

const buttons = (name: string | RegExp) => screen.getAllByRole('button', { name })

/** What a stop card hands on for each press, from the card to its host: the same on web and native. */
export function parkCardPresses({ ParkBlock, WaitingCard }: ParkCards): void {
  const block = (
    stopped: ProcessRun,
    over: Partial<ParkCardProps> = {},
  ): { onChoose: ReturnType<typeof vi.fn>; onDelegate: ReturnType<typeof vi.fn> } => {
    const onChoose = vi.fn()
    const onDelegate = vi.fn(() => new Promise<boolean>(() => {}))
    render(
      <ParkBlock
        run={stopped}
        managerLine={undefined}
        onChoose={onChoose}
        onChangeProof={vi.fn()}
        onAnswerRequest={vi.fn()}
        onDelegate={onDelegate}
        onDrill={vi.fn()}
        {...over}
      />,
    )
    return { onChoose, onDelegate }
  }
  const sent = (onChoose: ReturnType<typeof vi.fn>) => {
    expect(onChoose).toHaveBeenCalledTimes(1)
    const [choice, note, , , retry, , recovery, from] = onChoose.mock.calls[0]!
    return { choice, note, turns: retry?.turnLimit?.maxTurns, recovery, pressed: from?.pressed }
  }

  it('sends an answer other than the manager’s pick on one press', () => {
    const { onChoose } = block(OUT_OF_TURNS, { manager: NOTED })
    fireEvent.click(buttons('Leave the menu as it is')[0]!)
    expect(sent(onChoose)).toMatchObject({
      choice: 'continue',
      note: undefined,
      pressed: 'continue:1',
    })
  })

  it('sends the manager’s raise with its words and its limit, and the stop’s own with neither', () => {
    const { onChoose } = block(OUT_OF_TURNS, { manager: NOTED })
    fireEvent.click(buttons(RAISE)[0]!)
    expect(onChoose).not.toHaveBeenCalled()
    fireEvent.click(buttons(PARK_ANSWERS_COPY.send)[0]!)
    expect(sent(onChoose)).toMatchObject({
      choice: 'retry',
      note: 'Print one page first.',
      turns: 80,
      pressed: 'retry:0',
    })
    onChoose.mockClear()
    fireEvent.click(buttons(RAISE)[1]!)
    expect(sent(onChoose)).toMatchObject({ choice: 'retry', note: undefined, pressed: 'retry' })
    expect(sent(onChoose).turns).not.toBe(80)
  })

  it('sends a note added to the stop’s own retry as that answer', () => {
    const { onChoose } = block(OUT_OF_TURNS, { manager: NOTED })
    fireEvent.click(buttons(PARK_ANSWERS_COPY.addNote)[1]!)
    fireEvent.change(screen.getByLabelText(RETRY_NOTE_COPY.prompt), {
      target: { value: 'Both sides.' },
    })
    fireEvent.click(buttons(RETRY_NOTE_COPY.submitLabel)[0]!)
    expect(sent(onChoose)).toMatchObject({ choice: 'retry', note: 'Both sides.', pressed: 'retry' })
  })

  it('never sends a note with a spend raise that cannot be used', () => {
    const { onChoose } = block(OVER_SPEND)
    fireEvent.change(screen.getByLabelText('Spend for this attempt'), { target: { value: '1' } })
    fireEvent.click(buttons(PARK_ANSWERS_COPY.addNote)[0]!)
    expect(document.body.textContent).toContain('Enter an amount above')
    fireEvent.change(screen.getByLabelText(RETRY_NOTE_COPY.prompt), {
      target: { value: 'Go on.' },
    })
    fireEvent.click(buttons(RETRY_NOTE_COPY.submitLabel)[0]!)
    expect(onChoose).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Spend for this attempt'), { target: { value: '9' } })
    fireEvent.click(buttons(RETRY_NOTE_COPY.submitLabel)[0]!)
    expect(onChoose.mock.calls[0]![4]).toMatchObject({ spendUsd: 9 })
  })

  it('shows the answer that was pressed on its way, whatever words went with it', () => {
    block(OUT_OF_TURNS, { manager: NOTED, answering: { choice: 'retry', pressed: 'retry:0' } })
    const spinning = buttons(new RegExp(RAISE)).map(
      (b) => !!b.querySelector('[role="status"],[role="progressbar"]'),
    )
    expect(spinning).toEqual([true, false])
  })

  it('asks before it stops the run', () => {
    const { onChoose } = block(OUT_OF_TURNS)
    fireEvent.click(buttons('Stop here')[0]!)
    expect(onChoose).not.toHaveBeenCalled()
    fireEvent.click(buttons('Stop the run')[0]!)
    expect(sent(onChoose)).toMatchObject({ choice: 'abandon' })
  })

  it('answers a waiting agent: its own card’s press is what is sent, words asked for where they are the answer', () => {
    const { onChoose } = block(BLOCKED)
    const view = processWaitingView(BLOCKED)!
    const label = (choice: string) => view.choices.find((c) => c.choice === choice)!.label
    fireEvent.click(buttons(label('resolved'))[0]!)
    expect(sent(onChoose)).toMatchObject({ choice: 'resolved', pressed: 'resolved' })
    onChoose.mockClear()
    fireEvent.click(buttons(label('more-info'))[0]!)
    expect(onChoose).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('What should the agent know?'), {
      target: { value: 'Paper is in the drawer.' },
    })
    fireEvent.click(buttons('Send and continue')[0]!)
    expect(sent(onChoose)).toMatchObject({
      choice: 'more-info',
      note: 'Paper is in the drawer.',
      pressed: 'more-info',
    })
  })

  it('hands the ask to another agent once, however often it is pressed, and takes answers again after', async () => {
    let settle = (_went: boolean) => {}
    const onChoose = vi.fn()
    const onDelegate = vi.fn(() => new Promise<boolean>((resolve) => (settle = resolve)))
    const view = processWaitingView(BLOCKED)!
    render(
      <WaitingCard
        view={view}
        managerLine={undefined}
        onChoose={onChoose}
        onChangeProof={vi.fn()}
        onAnswerRequest={vi.fn()}
        onDelegate={onDelegate}
      />,
    )
    const name = view.choices.find((c) => c.choice === 'delegate')!.label
    fireEvent.click(buttons(name)[0]!)
    const again = buttons(new RegExp(name))[0]!
    expect(again.querySelector('[role="status"],[role="progressbar"]')).not.toBeNull()
    fireEvent.click(again)
    expect(onDelegate).toHaveBeenCalledTimes(1)
    await act(async () => settle(true))
    const resolved = view.choices.find((c) => c.choice === 'resolved')!.label
    fireEvent.click(buttons(resolved)[0]!)
    expect(onChoose).toHaveBeenCalledTimes(1)
  })

  it('can hand the ask over again when the hand-over was refused', async () => {
    let settle = (_went: boolean) => {}
    const onDelegate = vi.fn(() => new Promise<boolean>((resolve) => (settle = resolve)))
    block(BLOCKED, { onDelegate })
    const name = processWaitingView(BLOCKED)!.choices.find((c) => c.choice === 'delegate')!.label
    fireEvent.click(buttons(name)[0]!)
    await act(async () => settle(false))
    fireEvent.click(buttons(name)[0]!)
    expect(onDelegate).toHaveBeenCalledTimes(2)
  })

  const addNote = (words: string) => {
    fireEvent.click(screen.getByRole('button', { name: PARK_ANSWERS_COPY.addNote }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: words } })
  }

  it.each([
    ...NOTED_CHOICES.map((choice) => ({ choice, stop: OUT_OF_TURNS, at: 'a stopped step' })),
    ...(['resolved', 'continue'] as const).map((choice) => ({
      choice,
      stop: ALREADY_BUILT,
      at: 'a feature already built',
    })),
    ...(['retry', 'retry-when-clean'] as const).map((choice) => ({
      choice,
      stop: NOT_BROUGHT_IN,
      at: 'work that could not be brought in',
    })),
    ...NOTED_ASK_CHOICES.filter((choice) => choice !== 'delegate').map((choice) => ({
      choice,
      stop: BLOCKED,
      at: 'a waiting agent',
    })),
  ])('sends a note added to $choice with that answer, at $at', ({ choice, stop }) => {
    const { onChoose } = block(offering(stop, [choice]))
    addNote('Both sides.')
    expect(onChoose).not.toHaveBeenCalled()
    const submit = screen
      .getAllByRole('button')
      .find((b) =>
        [`Do ${choice} now`, ...(choice === 'retry' ? ['Try again'] : [])].includes(
          b.textContent ?? '',
        ),
      )!
    fireEvent.click(submit)
    expect(sent(onChoose)).toMatchObject({ choice, note: 'Both sides.', pressed: choice })
  })

  it('sends each of them at once, with no note, on one press', () => {
    for (const choice of NOTED_CHOICES) {
      const { onChoose } = block(offering(OUT_OF_TURNS, [choice]))
      fireEvent.click(screen.getByRole('button', { name: `Do ${choice} now` }))
      expect(sent(onChoose)).toMatchObject({ choice, note: undefined, pressed: choice })
      cleanup()
    }
  })

  it('hands an ask on with the brief added beside it', () => {
    const { onDelegate } = block(offering(BLOCKED, ['delegate']))
    addNote('The drawer is stuck.')
    fireEvent.click(screen.getByRole('button', { name: 'Do delegate now' }))
    expect(onDelegate).toHaveBeenCalledTimes(1)
    expect(onDelegate).toHaveBeenCalledWith('The drawer is stuck.', BLOCKED.park!.parkedAt)
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('keeps what a new try may spend above its own note, never above another answer’s', () => {
    const spend = () => screen.queryByLabelText('Spend for this attempt')
    block(OVER_SPEND)
    fireEvent.click(buttons(PARK_ANSWERS_COPY.addNote)[0]!)
    expect(spend()).not.toBeNull()
    cleanup()
    block(OVER_SPEND)
    fireEvent.click(buttons(PARK_ANSWERS_COPY.addNote).at(-1)!)
    expect(spend()).toBeNull()
  })

  it('keeps a manager’s raise with the note added to its answer', () => {
    const raised = manager([
      {
        choice: 'retry',
        label: 'Give it more room',
        turnLimit: { limitTurns: true, maxTurns: 80 },
      },
    ])
    const { onChoose } = block(OUT_OF_TURNS, { manager: raised })
    fireEvent.click(buttons(PARK_ANSWERS_COPY.addNote)[0]!)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Both sides.' } })
    fireEvent.click(buttons(RETRY_NOTE_COPY.submitLabel)[0]!)
    expect(sent(onChoose)).toMatchObject({
      choice: 'retry',
      note: 'Both sides.',
      turns: 80,
      pressed: 'retry:0',
    })
  })

  it('says a kept note is kept, and sends the answer without one when it is left blank', () => {
    const { onChoose } = block(offering(OUT_OF_TURNS, ['continue']))
    fireEvent.click(screen.getByRole('button', { name: PARK_ANSWERS_COPY.addNote }))
    expect(screen.getByLabelText(ANSWER_NOTE_COPY.record)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Do continue now' }))
    expect(sent(onChoose)).toMatchObject({ choice: 'continue', note: undefined })
  })

  it('has no button to add a note where the answer has words of its own, or ends the run', () => {
    for (const stop of [
      offering(OUT_OF_TURNS, ['abandon', 'accept-dropped-change', 'send-to-developer']),
      offering(BLOCKED, ['more-info', 'decline', 'defer']),
    ]) {
      block(stop)
      expect(screen.queryByRole('button', { name: PARK_ANSWERS_COPY.addNote })).toBeNull()
      cleanup()
    }
  })
}
