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
vi.mock('../../primitives/BottomSheet', () => ({
  default: ({
    isOpen,
    onClose,
    title,
    footer,
    children,
  }: {
    isOpen: boolean
    onClose: () => void
    title?: string
    footer?: ReactNode
    children: ReactNode
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <button onClick={onClose}>Close sheet</button>
        {children}
        {footer}
      </div>
    ) : null,
}))
vi.mock('../../primitives/Button', () => ({
  Button: ({ children, onPress }: { children: ReactNode; onPress: () => void }) => (
    <button onClick={onPress}>{children}</button>
  ),
}))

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

describe('StoryReadinessBadge (native)', () => {
  it('reads Ready, its sheet’s top line saying what that means, with nothing to fix', () => {
    render(<StoryReadinessBadge view={READY} onFix={vi.fn()} />)
    const badge = screen.getByRole('button', { name: 'Ready' })
    expect(badge.getAttribute('title')).toBe(STORY_READINESS_COPY.readyHint)
    fireEvent.click(badge)
    expect(screen.getByText(STORY_READINESS_COPY.readyHint)).toBeTruthy()
    expect(screen.queryByText(STORY_READINESS_COPY.fix)).toBeNull()
  })

  it('opens a sheet saying what Not ready means and what the story lacks, until closed', () => {
    render(<StoryReadinessBadge view={LACKING} />)
    expect(screen.queryByText('The story has no plan.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Not ready · 2' }))
    expect(screen.getByText(STORY_READINESS_COPY.notReadyHint)).toBeTruthy()
    expect(screen.getByText('The story has no plan.')).toBeTruthy()
    expect(screen.queryByText(STORY_READINESS_COPY.fix)).toBeNull()
    fireEvent.click(screen.getByText('Close sheet'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens the feature a problem names', () => {
    const onOpenFeature = vi.fn()
    render(<StoryReadinessBadge view={LACKING} onOpenFeature={onOpenFeature} />)
    fireEvent.click(screen.getByRole('button', { name: 'Not ready · 2' }))
    fireEvent.click(screen.getByRole('button', { name: /Queue panel/ }))
    expect(onOpenFeature).toHaveBeenCalledWith('f1')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('starts the fix from Fix these, closing the sheet', () => {
    const onFix = vi.fn()
    render(<StoryReadinessBadge view={LACKING} onFix={onFix} />)
    fireEvent.click(screen.getByRole('button', { name: 'Not ready · 2' }))
    fireEvent.click(screen.getByText(STORY_READINESS_COPY.fix))
    expect(onFix).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows nothing on a story that is done or deferred', () => {
    const { container } = render(
      <StoryReadinessBadge view={storyReadinessView({ ...STORY, status: 'deferred' } as never)} />,
    )
    expect(container.textContent).toBe('')
  })
})
