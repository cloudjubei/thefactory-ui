import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { RemoteBrowserAgentMark } from '../../../headless/utils/remoteBrowserTypes'
import AgentOnPage from './AgentOnPage'

afterEach(cleanup)

const PICKING: RemoteBrowserAgentMark = {
  action: 'picking',
  box: { x: 40, y: 60, width: 100, height: 30 },
  pointer: { x: 90, y: 75 },
}

const pointerOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-agent-pointer]')

describe('AgentOnPage', () => {
  it('draws nothing before the agent does anything', () => {
    const view = render(<AgentOnPage mark={null} />)
    expect(pointerOf(view.container)).toBeNull()
    expect(view.container.querySelector('[data-agent-outline]')).toBeNull()
  })

  it('moves its labelled pointer to what the agent picks and outlines it', () => {
    const view = render(<AgentOnPage mark={PICKING} />)
    const pointer = pointerOf(view.container)!
    expect(pointer.style.left).toBe('90px')
    expect(pointer.style.top).toBe('75px')
    expect(pointer.style.transition).toContain('left 450ms')
    expect(pointer.textContent).toBe('Agent')
    const outline = view.container.querySelector<HTMLElement>('[data-agent-outline]')!
    expect(outline.style.left).toBe('36px')
    expect(outline.style.width).toBe('108px')
  })

  it('draws a marked area’s outline as it goes', () => {
    const view = render(<AgentOnPage mark={{ ...PICKING, action: 'marking' }} />)
    const drawn = view.container.querySelector('[data-agent-mark]')!
    expect(drawn.querySelector('animate')?.getAttribute('attributeName')).toBe('stroke-dashoffset')
    expect(view.container.querySelector('[data-agent-outline]')).toBeNull()
  })

  it('keeps its pointer where it was for a step on the whole page, and fades it once done', () => {
    const view = render(<AgentOnPage mark={PICKING} />)
    view.rerender(<AgentOnPage mark={{ action: 'scrolling', box: null, pointer: null }} />)
    const pointer = pointerOf(view.container)!
    expect(pointer.style.left).toBe('90px')
    expect(pointer.style.opacity).toBe('1')
    expect(view.container.querySelector('[data-agent-outline]')).toBeNull()
    view.rerender(<AgentOnPage mark={null} />)
    expect(pointerOf(view.container)!.style.opacity).toBe('0')
  })

  it('shows no pointer for a step on the whole page before it pointed anywhere', () => {
    const view = render(<AgentOnPage mark={{ action: 'reading', box: null, pointer: null }} />)
    expect(pointerOf(view.container)).toBeNull()
  })
})
