import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ProcessParkChoice } from 'thefactory-tools/types'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { processParkAnswersView } from '../../../headless'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('react-native-svg', () => ({ default: 'svg', Polyline: 'polyline' }))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

vi.mock('../files/ReferenceTextarea', () => import('../../../testing/plainReferenceField'))

import ParkAnswers from './ParkAnswers'

const CHOICES: ProcessParkChoice[] = [
  { choice: 'recapture', label: 'Capture the proof again', detail: 'Captures it.', primary: true },
  { choice: 'retry', label: 'Try again', detail: 'Run it again.' },
  { choice: 'continue', label: 'Accept without filing the follow-ups', detail: 'Go on.' },
  { choice: 'accept-with-follow-ups', label: 'Accept with follow-ups filed', detail: 'File them.' },
  { choice: 'abandon', label: 'Stop here', detail: 'End it.' },
]
const MANAGER = {
  recommendedChoice: 'continue' as const,
  answers: [
    { choice: 'continue' as const, label: 'Go on with the chart still unshown', why: 'Same gap.' },
    { choice: 'recapture' as const, label: 'Capture it with sample orders' },
    { choice: 'accept-with-follow-ups' as const, label: 'Go on and list the loose ends' },
  ],
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })

afterEach(cleanup)

describe('ParkAnswers', () => {
  it('sends the answer pressed, on one press, whichever the manager picked', () => {
    const onSend = vi.fn()
    render(<ParkAnswers view={processParkAnswersView(CHOICES, MANAGER)} onSend={onSend} />)
    for (const [name, choice] of [
      ['Go on and list the loose ends', 'accept-with-follow-ups'],
      ['Capture it with sample orders', 'recapture'],
      ['Try again', 'retry'],
      ['Go on with the chart still unshown', 'continue'],
    ] as const) {
      onSend.mockClear()
      fireEvent.click(button(name))
      expect(onSend).toHaveBeenCalledTimes(1)
      expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ choice }), undefined)
    }
  })

  it('shows what the stop calls each reworded answer, what it does and why', () => {
    render(<ParkAnswers view={processParkAnswersView(CHOICES, MANAGER)} onSend={vi.fn()} />)
    for (const text of [
      'Accept without filing the follow-ups',
      'Accept with follow-ups filed',
      'Capture the proof again',
      'Go on.',
      'Same gap.',
      'File them.',
    ]) {
      expect(screen.getAllByText(text)).toHaveLength(1)
    }
  })

  it('shows both what the stop calls an answer and that it goes without the note', () => {
    const named = { choice: 'retry' as const, label: 'Print it slower' }
    const view = processParkAnswersView(CHOICES, {
      answers: [{ ...named, note: 'One page first.' }, named],
    })
    render(<ParkAnswers view={view} onSend={vi.fn()} />)
    expect(screen.getAllByText('Try again')).toHaveLength(2)
    expect(screen.getAllByText('Without the note')).toHaveLength(1)
  })

  it('opens an answer that carries words in place, and sends them as they are or edited', () => {
    const onSend = vi.fn()
    const view = processParkAnswersView(CHOICES, {
      answers: [{ choice: 'retry', note: 'Open the orders page first.' }],
    })
    render(<ParkAnswers view={view} onSend={onSend} />)
    expect(screen.queryByText('Open the orders page first.')).toBeNull()
    expect(screen.getAllByText('Without the note')).toHaveLength(1)
    fireEvent.click(screen.getAllByRole('button', { name: 'Try again' })[0]!)
    expect(onSend).not.toHaveBeenCalled()
    screen.getByText('Open the orders page first.')
    fireEvent.click(button('Send'))
    expect(onSend).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'retry:0' }),
      'Open the orders page first.',
    )
    fireEvent.click(button('Edit first'))
    fireEvent.change(screen.getByLabelText('Note for the agent'), {
      target: { value: 'Open the menu first.' },
    })
    fireEvent.click(button('Send'))
    expect(onSend).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'retry:0' }),
      'Open the menu first.',
    )
  })

  it('has an arrow on the answer that opens its words, turned once they are open, and none on one that sends at once', () => {
    const view = processParkAnswersView(CHOICES, {
      answers: [{ choice: 'retry', label: 'Print it slower', note: 'One page first.' }],
    })
    render(<ParkAnswers view={view} onSend={vi.fn()} />)
    const arrowOf = (name: string) => button(name).querySelector('[data-testid="opens-words"]')
    expect(
      screen.getAllByRole('button').filter((b) => b.querySelector('[data-testid="opens-words"]')),
    ).toEqual([button('Print it slower')])
    const closed = arrowOf('Print it slower')?.outerHTML
    fireEvent.click(button('Print it slower'))
    expect(arrowOf('Print it slower')?.outerHTML).not.toBe(closed)
    fireEvent.click(button('Print it slower'))
    expect(arrowOf('Print it slower')?.outerHTML).toBe(closed)
  })

  it('has Add a note beside an answer that can carry one, which asks for the note and sends nothing', () => {
    const onSend = vi.fn()
    const onAddNote = vi.fn()
    render(
      <ParkAnswers
        view={processParkAnswersView(CHOICES, MANAGER, {}, ({ choice }) =>
          choice === 'retry' ? 'agent' : undefined,
        )}
        onSend={onSend}
        onAddNote={onAddNote}
      />,
    )
    fireEvent.click(button('Add a note'))
    expect(onAddNote).toHaveBeenCalledWith(expect.objectContaining({ choice: 'retry' }))
    expect(onSend).not.toHaveBeenCalled()
  })

  it('adds a note in place to a way on that takes one', () => {
    const onSend = vi.fn()
    const here = { id: 'here', label: 'Resolve it here', detail: 'Again.' }
    const view = processParkAnswersView([
      { choice: 'recover', label: here.label, detail: here.detail, recovery: here },
    ])
    render(<ParkAnswers view={view} onSend={onSend} />)
    fireEvent.click(button('Add a note'))
    fireEvent.change(screen.getByLabelText('Note for the agent'), {
      target: { value: 'Keep both.' },
    })
    fireEvent.click(button('Resolve it here'))
    expect(onSend).toHaveBeenCalledWith(
      expect.objectContaining({ choice: 'recover' }),
      'Keep both.',
    )
  })

  it('keeps a note being added when the manager’s answers arrive for the same stop', () => {
    const here = { id: 'here', label: 'Resolve it here', detail: 'Again.' }
    const offered: ProcessParkChoice[] = [
      { choice: 'recover', label: here.label, detail: here.detail, recovery: here },
    ]
    const { rerender } = render(
      <ParkAnswers view={processParkAnswersView(offered)} onSend={vi.fn()} />,
    )
    fireEvent.click(button('Add a note'))
    fireEvent.change(screen.getByLabelText('Note for the agent'), {
      target: { value: 'Keep both.' },
    })
    const answers = [{ choice: 'recover' as const, recovery: 'here', label: 'Do it here' }]
    rerender(<ParkAnswers view={processParkAnswersView(offered, { answers })} onSend={vi.fn()} />)
    expect((screen.getByLabelText('Note for the agent') as HTMLTextAreaElement).value).toBe(
      'Keep both.',
    )
  })

  it('asks before an answer that stops the run', () => {
    const onSend = vi.fn()
    render(<ParkAnswers view={processParkAnswersView(CHOICES, MANAGER)} onSend={onSend} />)
    fireEvent.click(button('Stop here'))
    expect(onSend).not.toHaveBeenCalled()
    fireEvent.click(button('Stop the run'))
    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ choice: 'abandon' }), undefined)
  })

  it('keeps a held answer disabled, with its reason', () => {
    const onSend = vi.fn()
    const view = processParkAnswersView(CHOICES, MANAGER, { continue: 'Held: a check fails.' })
    render(<ParkAnswers view={view} onSend={onSend} />)
    screen.getByText('Held: a check fails.')
    fireEvent.click(button('Go on with the chart still unshown'))
    expect(onSend).not.toHaveBeenCalled()
  })

  it('shows the answer on its way on its own button, and takes no other press', () => {
    const onSend = vi.fn()
    render(
      <ParkAnswers
        view={processParkAnswersView(CHOICES, MANAGER)}
        onSend={onSend}
        busy
        pendingKey="accept-with-follow-ups:2"
      />,
    )
    screen.getByText('Go on and list the loose ends')
    expect(screen.getAllByRole('status')).toHaveLength(1)
    fireEvent.click(button('Try again'))
    fireEvent.click(button('Stop here'))
    expect(onSend).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Stop the run' })).toBeNull()
  })

  it('draws what an answer needs beside it on that answer only', () => {
    render(
      <ParkAnswers
        view={processParkAnswersView(CHOICES, MANAGER)}
        onSend={vi.fn()}
        extra={(answer) => (answer.choice === 'retry' ? <span>how it starts</span> : null)}
      />,
    )
    expect(screen.getAllByText('how it starts')).toHaveLength(1)
  })
})
