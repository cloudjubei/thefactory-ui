import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { PLAN_GATE_CHANGES_COPY, planGateFieldView } from '../../../headless'
import PlanGateFieldDetail from './PlanGateFieldDetail'

afterEach(cleanup)

describe('PlanGateFieldDetail', () => {
  it('shows a text as what it was, struck through, and what it is now', () => {
    render(
      <PlanGateFieldDetail
        field={planGateFieldView({ field: 'plan', before: '1. Look', after: '1. Group failures' })}
        isNew={false}
      />,
    )
    expect(screen.getByText(PLAN_GATE_CHANGES_COPY.was)).toBeTruthy()
    expect(screen.getByText('1. Look').className).toContain('line-through')
    expect(screen.getByText(PLAN_GATE_CHANGES_COPY.now)).toBeTruthy()
  })

  it('shows a new feature’s text alone, and opens a long one with Show more', () => {
    const long = Array.from({ length: 6 }, (_, i) => `Line ${i}`).join('\n')
    render(
      <PlanGateFieldDetail field={planGateFieldView({ field: 'plan', after: long }, true)} isNew />,
    )
    expect(screen.queryByText(PLAN_GATE_CHANGES_COPY.was)).toBeNull()
    expect(screen.queryByText(PLAN_GATE_CHANGES_COPY.now)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: PLAN_GATE_CHANGES_COPY.more }))
    expect(screen.getByRole('button', { name: PLAN_GATE_CHANGES_COPY.less })).toBeTruthy()
  })

  it('marks each list item added or removed', () => {
    render(
      <PlanGateFieldDetail
        field={planGateFieldView({ field: 'context', before: ['src/a.ts'], after: ['src/b.ts'] })}
        isNew={false}
      />,
    )
    expect(screen.getByText('src/b.ts')).toBeTruthy()
    expect(screen.getByText('src/a.ts').parentElement?.className).toContain('line-through')
  })

  it('shows a proof plan as its kinds and notes', () => {
    render(
      <PlanGateFieldDetail
        field={planGateFieldView({
          field: 'proofPlan',
          before: { kinds: ['unit-tests'], notes: 'Old notes' },
          after: { kinds: ['unit-tests', 'screenshot'], notes: 'New notes' },
        })}
        isNew={false}
      />,
    )
    expect(screen.getByText('Old notes').className).toContain('line-through')
    expect(screen.getByText('New notes')).toBeTruthy()
    expect(screen.getAllByText(/\+/).length).toBeGreaterThan(0)
  })
})
