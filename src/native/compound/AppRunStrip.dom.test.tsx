import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UseAppRunStrip } from '../../headless/hooks/useAppRunStrip'
import { appRunStripView } from '../../headless/utils/appRunStrip'
import { stripRunAt, type StripMoment } from '../../testing/appRunStripRuns'
import AppRunStrip from './AppRunStrip'

vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  ScrollView: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  ActivityIndicator: () => null,
  TextInput: ({
    value,
    onChangeText,
    accessibilityLabel,
  }: {
    value: string
    onChangeText: (value: string) => void
    accessibilityLabel: string
  }) => (
    <input
      aria-label={accessibilityLabel}
      value={value}
      onChange={(event) => onChangeText(event.target.value)}
    />
  ),
  Pressable: ({
    children,
    onPress,
    disabled,
  }: {
    children?: ReactNode
    onPress?: () => void
    disabled?: boolean
  }) => (
    <button onClick={onPress} disabled={disabled}>
      {children}
    </button>
  ),
}))
vi.mock('../icons', () => ({ IconCheck: () => null }))
vi.mock('../primitives/Modal', () => ({
  Modal: ({ children }: { children?: ReactNode }) => <div role="dialog">{children}</div>,
}))

const strip = vi.hoisted(() => ({ now: undefined as unknown }))
vi.mock('../../headless/hooks/useAppRunStrip', () => ({ useAppRunStrip: () => strip.now }))

const storage = { get: () => null, set: () => {}, keys: () => [] }
const onOpenRun = vi.fn()
let calls: Pick<UseAppRunStrip, 'press' | 'reply' | 'stop' | 'dismiss' | 'setOpen'>

function show(moment: StripMoment | undefined, over: Partial<UseAppRunStrip> = {}) {
  strip.now = {
    view: moment && appRunStripView({ run: stripRunAt(moment) }),
    open: false,
    error: undefined,
    ...calls,
    ...over,
  }
  return render(<AppRunStrip projectId="corner-bakery" onOpenRun={onOpenRun} storage={storage} />)
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  onOpenRun.mockClear()
  calls = { press: vi.fn(), reply: vi.fn(), stop: vi.fn(), dismiss: vi.fn(), setOpen: vi.fn() }
})
afterEach(cleanup)

describe('native AppRunStrip', () => {
  it('shows nothing without a one-shot run', () => {
    expect(show(undefined).container.textContent).toBe('')
  })

  it('answers a permission only from a press, once', () => {
    show('needs-you')
    expect(screen.getByText(/example\.org/)).toBeTruthy()
    expect(calls.press).not.toHaveBeenCalled()
    press('Allow')
    expect(calls.press).toHaveBeenCalledTimes(1)
    expect(calls.press).toHaveBeenCalledWith(
      expect.objectContaining({ action: { kind: 'resume', choice: 'allow' } }),
    )
  })

  it('stops only after asking', () => {
    show('writing')
    press('Stop')
    expect(calls.stop).not.toHaveBeenCalled()
    press('Yes, stop')
    expect(calls.stop).toHaveBeenCalledTimes(1)
  })

  it('sends the person’s own words, and opens the full run', () => {
    show('question', { open: true })
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'Both' } })
    press('Send')
    expect(calls.reply).toHaveBeenCalledWith('Both')
    press('Technical details')
    expect(onOpenRun).toHaveBeenCalledWith('run-corner-bakery')
  })

  it('puts a finished run away, and says when a press was refused', () => {
    show('finished', { error: 'It could not be stopped. Please try again.' })
    expect(screen.getByText('It could not be stopped. Please try again.')).toBeTruthy()
    press('Dismiss')
    expect(calls.dismiss).toHaveBeenCalledTimes(1)
  })
})
