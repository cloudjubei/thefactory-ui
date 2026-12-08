import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { storyReadinessView } from '../../../headless/utils/storyReadinessView'
import { STORY_READINESS_COPY } from '../../../headless/utils/storyReadinessViewConstants'
import StoryReadinessBadge from './StoryReadinessBadge'

afterEach(cleanup)

const STORY = {
  status: 'pending',
  description: 'Spec',
  plan: '',
  features: [{ id: 'f1', title: 'Queue panel', status: 'pending', plan: '1.', context: ['src'] }],
}
const LACKING = storyReadinessView(STORY as never)
const READY = storyReadinessView({
  ...STORY,
  plan: 'The plan.',
  features: [{ ...STORY.features[0], acceptance: 'Shows.' }],
} as never)

const chip = () => screen.getByRole('button', { name: /Not ready · 2/ })
const pin = () => fireEvent.click(chip())

describe('StoryReadinessBadge', () => {
  it('reads Ready and explains it on hover', async () => {
    render(<StoryReadinessBadge view={READY} />)
    fireEvent.mouseEnter(screen.getByText('Ready'))
    expect(await screen.findByText(STORY_READINESS_COPY.readyHint)).toBeTruthy()
  })

  it('explains Not ready on hover, over the list of what it lacks', async () => {
    render(<StoryReadinessBadge view={LACKING} />)
    expect(screen.queryByText('The story has no plan.')).toBeNull()
    fireEvent.mouseEnter(chip())
    expect(await screen.findByText(STORY_READINESS_COPY.notReadyHint)).toBeTruthy()
    expect(screen.getByText('The story has no plan.')).toBeTruthy()
  })

  it('floats the list outside the badge’s own place, so the layout never moves', () => {
    const { container } = render(<StoryReadinessBadge view={LACKING} />)
    pin()
    const panel = screen.getByRole('dialog', { name: STORY_READINESS_COPY.heading })
    expect(container.contains(panel)).toBe(false)
  })

  it('stays open once clicked, when the pointer leaves', async () => {
    render(<StoryReadinessBadge view={LACKING} />)
    pin()
    fireEvent.mouseLeave(chip())
    await new Promise((resolve) => setTimeout(resolve, 250))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('closes from its close button, a click outside, or Escape', () => {
    render(<StoryReadinessBadge view={LACKING} />)
    pin()
    fireEvent.click(screen.getByRole('button', { name: STORY_READINESS_COPY.close }))
    expect(screen.queryByRole('dialog')).toBeNull()
    pin()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('dialog')).toBeNull()
    pin()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens the feature a problem names, staying open', () => {
    const onOpenFeature = vi.fn()
    render(<StoryReadinessBadge view={LACKING} onOpenFeature={onOpenFeature} />)
    pin()
    fireEvent.mouseDown(screen.getByText(/Queue panel/))
    fireEvent.click(screen.getByText(/Queue panel/))
    expect(onOpenFeature).toHaveBeenCalledWith('f1')
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('offers Fix these only when it can, closing as the chat starts', () => {
    const onFix = vi.fn()
    const { rerender } = render(<StoryReadinessBadge view={LACKING} />)
    pin()
    expect(screen.queryByRole('button', { name: STORY_READINESS_COPY.fix })).toBeNull()
    rerender(<StoryReadinessBadge view={LACKING} onFix={onFix} />)
    fireEvent.click(screen.getByRole('button', { name: STORY_READINESS_COPY.fix }))
    expect(onFix).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows nothing on a story that is done or deferred', () => {
    const { container, rerender } = render(
      <StoryReadinessBadge view={storyReadinessView({ ...STORY, status: 'deferred' } as never)} />,
    )
    expect(container.textContent).toBe('')
    rerender(
      <StoryReadinessBadge view={storyReadinessView({ ...STORY, status: 'done' } as never)} />,
    )
    expect(container.textContent).toBe('')
  })
})
