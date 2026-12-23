import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { TERMINAL_FOLLOW_LABEL } from '../../headless/utils/terminalOutputConstants'
import { TerminalOutput } from './TerminalOutput'

type Box = { scrollTop: number; clientHeight: number; scrollHeight: number }

function measure(element: HTMLElement, box: Box) {
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    get: () => box.clientHeight,
  })
  Object.defineProperty(element, 'scrollHeight', {
    configurable: true,
    get: () => box.scrollHeight,
  })
  element.scrollTop = box.scrollTop
}

function block(container: HTMLElement) {
  return container.querySelector('pre') as HTMLPreElement
}

afterEach(cleanup)

describe('TerminalOutput following', () => {
  it('follows live output to its last line by default, and keeps following as lines come', () => {
    const { container, rerender } = render(<TerminalOutput text="one" follow />)
    const pre = block(container)
    const box = { scrollTop: 0, clientHeight: 240, scrollHeight: 400 }
    measure(pre, box)
    rerender(<TerminalOutput text={'one\ntwo'} follow />)
    expect(pre.scrollTop).toBe(400)
    expect(screen.getByLabelText(TERMINAL_FOLLOW_LABEL).getAttribute('aria-pressed')).toBe('true')
    box.scrollHeight = 900
    rerender(<TerminalOutput text={'one\ntwo\nthree'} follow />)
    expect(pre.scrollTop).toBe(900)
  })

  it('stops following on a press or when the person scrolls up, and starts again on a press', () => {
    const { container, rerender } = render(<TerminalOutput text="one" follow />)
    const pre = block(container)
    const box = { scrollTop: 0, clientHeight: 240, scrollHeight: 1000 }
    measure(pre, box)
    const button = screen.getByLabelText(TERMINAL_FOLLOW_LABEL)

    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('false')
    pre.scrollTop = 100
    rerender(<TerminalOutput text={'one\ntwo'} follow />)
    expect(pre.scrollTop).toBe(100)

    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(pre.scrollTop).toBe(1000)

    pre.scrollTop = 300
    fireEvent.scroll(pre)
    expect(button.getAttribute('aria-pressed')).toBe('false')
    pre.scrollTop = 760
    fireEvent.scroll(pre)
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('offers no follow button for output that has finished', () => {
    render(<TerminalOutput text="done" />)
    expect(screen.queryByLabelText(TERMINAL_FOLLOW_LABEL)).toBeNull()
  })
})
