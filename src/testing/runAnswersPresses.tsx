import type { ComponentType } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import type { ProcessRunAnswersView } from '../headless'

const ANSWERS: ProcessRunAnswersView = {
  title: 'Answers',
  summary: '2 answers',
  rows: [
    {
      key: 'b',
      label: 'Approved',
      tone: 'done',
      step: 'Sign-off',
      decidedBy: 'by you · on web',
      at: Date.UTC(2026, 11, 23),
      note: 'Good now.\nKeep the dates.',
    },
    { key: 'a', label: 'Tried again', tone: 'empty', at: Date.UTC(2026, 11, 20) },
  ],
}

/** A run's answers folded in its details, on either platform. */
export function runAnswersPresses(
  Details: ComponentType<{ workAdded: string[]; answers?: ProcessRunAnswersView }>,
): void {
  it('keeps every answer of the run folded to a line, and shows all their words once opened', () => {
    render(<Details workAdded={[]} answers={ANSWERS} />)
    const line = screen.getByRole('button', { name: /Answers\s*2 answers/ })
    expect(screen.queryByText('Approved')).toBeNull()
    fireEvent.click(line)
    const said = document.body.textContent ?? ''
    for (const words of ['Approved', 'Sign-off', 'by you · on web', 'Good now.', 'Keep the dates.'])
      expect(said).toContain(words)
    expect(said.indexOf('Approved')).toBeLessThan(said.indexOf('Tried again'))
  })

  it('leaves out the time of an answer that has none', () => {
    const { at: _, ...timeless } = ANSWERS.rows[0]!
    render(<Details workAdded={[]} answers={{ ...ANSWERS, rows: [timeless] }} />)
    fireEvent.click(screen.getByRole('button', { name: /Answers/ }))
    const said = document.body.textContent ?? ''
    expect(said).toContain('by you · on web')
    expect(said).not.toMatch(/by you · on web ·|Invalid|NaN/)
  })

  it('shows nothing where nothing was answered, added or recorded', () => {
    const { container } = render(<Details workAdded={[]} />)
    expect(container.textContent).toBe('')
  })
}
