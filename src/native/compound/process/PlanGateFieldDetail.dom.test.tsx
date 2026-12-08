import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

import { PLAN_GATE_CHANGES_COPY, planGateFieldView } from '../../../headless'
import PlanGateFieldDetail from './PlanGateFieldDetail'

afterEach(cleanup)

describe('native PlanGateFieldDetail', () => {
  it('shows a text as what it was and what it is now', () => {
    render(
      <PlanGateFieldDetail
        field={planGateFieldView({ field: 'plan', before: '1. Look', after: '1. Group failures' })}
        isNew={false}
      />,
    )
    expect(screen.getByText(PLAN_GATE_CHANGES_COPY.was)).toBeTruthy()
    expect(screen.getByText('1. Look')).toBeTruthy()
    expect(screen.getByText('1. Group failures')).toBeTruthy()
  })

  it('shows a new feature’s long text alone, opening with Show more', () => {
    const long = Array.from({ length: 6 }, (_, i) => `Line ${i}`).join('\n')
    render(
      <PlanGateFieldDetail field={planGateFieldView({ field: 'plan', after: long }, true)} isNew />,
    )
    expect(screen.queryByText(PLAN_GATE_CHANGES_COPY.was)).toBeNull()
    fireEvent.click(screen.getByText(PLAN_GATE_CHANGES_COPY.more))
    expect(screen.getByText(PLAN_GATE_CHANGES_COPY.less)).toBeTruthy()
  })

  it('lists items added and removed, and a proof plan’s kinds and notes', () => {
    const { rerender } = render(
      <PlanGateFieldDetail
        field={planGateFieldView({ field: 'context', before: ['src/a.ts'], after: ['src/b.ts'] })}
        isNew={false}
      />,
    )
    expect(screen.getByText('src/a.ts')).toBeTruthy()
    expect(screen.getByText('src/b.ts')).toBeTruthy()
    rerender(
      <PlanGateFieldDetail
        field={planGateFieldView({
          field: 'proofPlan',
          before: { kinds: ['unit-tests'], notes: 'Old notes' },
          after: { kinds: ['unit-tests'], notes: 'New notes' },
        })}
        isNew={false}
      />,
    )
    expect(screen.getByText('Old notes')).toBeTruthy()
    expect(screen.getByText('New notes')).toBeTruthy()
  })
})
