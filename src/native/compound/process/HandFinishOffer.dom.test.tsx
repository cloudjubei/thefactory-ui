import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/Button', async () => ({
  Button: (await import('../stories/storyPlan/nativeStoryPlanMocks')).nativePrimitivesMock.Button,
}))
vi.mock('../../primitives/Textarea', async () => ({
  Textarea: (await import('../stories/storyPlan/nativeStoryPlanMocks')).nativePrimitivesMock
    .Textarea,
}))
vi.mock('../../primitives/Input', () => ({
  Input: ({ value }: { value: string }) => <input readOnly value={value} />,
}))
vi.mock('../../primitives/Field', () => ({
  default: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}))
vi.mock('../../primitives/Modal', () => ({
  Modal: ({ children }: { children?: ReactNode }) => <div role="dialog">{children}</div>,
}))
vi.mock('./NoteLimit', () => ({ default: () => null }))
vi.mock('../../primitives/Select', () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value: string
    onValueChange: (value: string) => void
    children?: ReactNode
  }) => (
    <select value={value} onChange={(event) => onValueChange(event.target.value)}>
      {children}
    </select>
  ),
  SelectContent: ({ children }: { children?: ReactNode }) => children,
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectGroup: ({ label, children }: { label: string; children?: ReactNode }) => (
    <optgroup label={label}>{children}</optgroup>
  ),
  SelectItem: ({ value, children }: { value: string; children?: ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}))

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

describe('native HandFinishOffer at a feature’s stop on its story', () => {
  it('lists the feature’s later steps under its name, then the whole run’s', () => {
    render(<HandFinishOffer view={view} onSend={vi.fn(async () => true)} start="form" />)
    expect(groups()).toEqual([
      ['Add the fonts', ['Checks', 'Report']],
      [PROCESS_HAND_FINISH_COPY.wholeRun, ['Use them in the theme', 'Checks']],
    ])
  })

  it('sends a whole-run pick with the whole run’s stop', () => {
    const onSend = vi.fn(async () => true)
    render(<HandFinishOffer view={view} onSend={onSend} parkedAt={4} start="form" />)
    const list = document.querySelector('select')!
    const wholeChecks = [...list.querySelectorAll('optgroup')][1]!.querySelectorAll('option')[1]!
    fireEvent.change(list, { target: { value: wholeChecks.value } })
    fireEvent.click(screen.getByRole('button', { name: PROCESS_HAND_FINISH_COPY.send }))
    fireEvent.click(screen.getByRole('button', { name: PROCESS_HAND_FINISH_COPY.confirmLabel }))
    expect(onSend).toHaveBeenLastCalledWith({ commit: TIP, toStepId: 'checks', whole: true }, 9)
  })

  it('keeps one flat list for a stop on no larger run', () => {
    const { whole: _whole, ...own } = view
    render(<HandFinishOffer view={own} onSend={vi.fn(async () => true)} start="form" />)
    expect(groups()).toEqual([])
    expect([...document.querySelectorAll('option')].map((o) => o.textContent)).toEqual([
      'Checks',
      'Report',
    ])
  })
})
