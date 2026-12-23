import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const scroll = vi.hoisted(() => ({
  toEnd: vi.fn(),
  props: {} as {
    onContentSizeChange?: () => void
    onScroll?: (event: unknown) => void
  },
}))

vi.mock('react-native', async () => {
  const { forwardRef: forward, useImperativeHandle: handle } = await import('react')
  return {
    View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
    Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
    Pressable: ({
      children,
      onPress,
      accessibilityLabel,
      accessibilityState,
    }: {
      children?: ReactNode
      onPress?: () => void
      accessibilityLabel?: string
      accessibilityState?: { selected?: boolean }
    }) => (
      <button
        type="button"
        aria-label={accessibilityLabel}
        aria-pressed={accessibilityState?.selected}
        onClick={onPress}
      >
        {children}
      </button>
    ),
    ScrollView: forward(function ScrollView(
      props: { children?: ReactNode; onContentSizeChange?: () => void; onScroll?: () => void },
      ref,
    ) {
      handle(ref, () => ({ scrollToEnd: scroll.toEnd }))
      scroll.props = props
      return <div>{props.children}</div>
    }),
  }
})
vi.mock('../hooks/useNativeTheme', async () => {
  const tokens = await import('../../tokens/native')
  return { useNativeTheme: () => ({ theme: tokens.nativeLightTheme }) }
})
vi.mock('../icons', () => ({
  IconArrowDownToLine: () => null,
  IconChevronDown: () => null,
  IconChevronRight: () => null,
}))

import { TERMINAL_FOLLOW_LABEL } from '../../headless/utils/terminalOutputConstants'
import { TerminalOutput } from './TerminalOutput'

const scrolledTo = (offset: number) => ({
  nativeEvent: {
    contentOffset: { y: offset },
    layoutMeasurement: { height: 240 },
    contentSize: { height: 1000 },
  },
})

afterEach(() => {
  cleanup()
  scroll.toEnd.mockReset()
  scroll.props = {}
})

describe('native TerminalOutput following', () => {
  it('follows live output to its last line as it grows, until the person scrolls up', () => {
    render(<TerminalOutput text="one" follow />)
    const button = screen.getByLabelText(TERMINAL_FOLLOW_LABEL)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    act(() => scroll.props.onContentSizeChange?.())
    expect(scroll.toEnd).toHaveBeenCalledTimes(1)

    act(() => scroll.props.onScroll?.(scrolledTo(300)))
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(scroll.props.onContentSizeChange).toBeUndefined()

    act(() => scroll.props.onScroll?.(scrolledTo(760)))
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('stops following on a press and jumps to the last line when it starts again', () => {
    render(<TerminalOutput text="one" follow />)
    const button = screen.getByLabelText(TERMINAL_FOLLOW_LABEL)
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(scroll.toEnd).not.toHaveBeenCalled()
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(scroll.toEnd).toHaveBeenCalledTimes(1)
  })

  it('offers no follow button for output that has finished', () => {
    render(<TerminalOutput text="done" />)
    expect(screen.queryByLabelText(TERMINAL_FOLLOW_LABEL)).toBeNull()
    expect(scroll.props.onScroll).toBeUndefined()
  })
})
