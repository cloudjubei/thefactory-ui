import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PROCESS_HAND_FINISH_COPY, type ProcessHandFinishView } from '../../../headless'
import { HandFinishOffer } from './HandFinishOffer'

const TIP = '4f2a9c81d03b'

const view: ProcessHandFinishView = {
  stepName: 'Implement',
  targets: [
    { stepId: 'checks', label: 'Checks' },
    { stepId: 'report', label: 'Report' },
  ],
  commit: TIP,
  toStepId: 'checks',
  whole: {
    stepName: 'Add the fonts',
    targets: [
      { stepId: 'features:f2', label: 'Use them in the theme' },
      { stepId: 'checks', label: 'Checks' },
    ],
    parkedAt: 9,
  },
}

afterEach(cleanup)

const groups = () =>
  [...document.querySelectorAll('optgroup')].map((g) => [
    g.label,
    [...g.querySelectorAll('option')].map((o) => o.textContent),
  ])

const confirm = () => {
  fireEvent.click(screen.getByRole('button', { name: PROCESS_HAND_FINISH_COPY.send }))
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: PROCESS_HAND_FINISH_COPY.confirmLabel,
    }),
  )
}

describe('HandFinishOffer at a feature’s stop on its story', () => {
  it('lists the feature’s later steps under its name, then the whole run’s', () => {
    render(<HandFinishOffer view={view} onSend={vi.fn(async () => true)} start="form" />)
    expect(groups()).toEqual([
      ['Add the fonts', ['Checks', 'Report']],
      [PROCESS_HAND_FINISH_COPY.wholeRun, ['Use them in the theme', 'Checks']],
    ])
  })

  it('sends a whole-run pick with the whole run’s stop, and its own with the feature’s', () => {
    const onSend = vi.fn(async () => true)
    render(<HandFinishOffer view={view} onSend={onSend} parkedAt={4} start="form" />)
    const list = screen.getByRole('combobox')
    const wholeChecks = [...list.querySelectorAll('optgroup')][1]!.querySelectorAll('option')[1]!
    fireEvent.change(list, { target: { value: wholeChecks.value } })
    confirm()
    expect(onSend).toHaveBeenLastCalledWith({ commit: TIP, toStepId: 'checks', whole: true }, 9)
  })

  it('sends the feature’s own step with the feature’s stop', () => {
    const onSend = vi.fn(async () => true)
    render(<HandFinishOffer view={view} onSend={onSend} parkedAt={4} start="form" />)
    confirm()
    expect(onSend).toHaveBeenLastCalledWith({ commit: TIP, toStepId: 'checks' }, 4)
  })

  it('offers the whole run’s steps alone once the feature has none left', () => {
    render(
      <HandFinishOffer
        view={{ ...view, targets: [], toStepId: 'features:f2' }}
        onSend={vi.fn(async () => true)}
        start="form"
      />,
    )
    expect(groups()).toEqual([
      [PROCESS_HAND_FINISH_COPY.wholeRun, ['Use them in the theme', 'Checks']],
    ])
  })

  it('keeps one flat list for a stop on no larger run', () => {
    const { whole: _whole, ...own } = view
    render(<HandFinishOffer view={own} onSend={vi.fn(async () => true)} start="form" />)
    expect(groups()).toEqual([])
    expect(
      [...screen.getByRole('combobox').querySelectorAll('option')].map((o) => o.textContent),
    ).toEqual(['Checks', 'Report'])
  })
})
