import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => {
  const { reactNativeMock } = await import('../supervisor/nativeTestMocks')
  return { ...reactNativeMock, ActivityIndicator: () => null }
})
vi.mock('../../icons', () => ({
  IconCheck: () => null,
  IconRevert: () => null,
  IconRobot: () => null,
  IconWarningTriangle: () => null,
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

import RunManagerBar from './RunManagerBar'

const LOOKING = { state: 'looking' as const, text: 'The manager is looking into this stop.' }

function shown(headline: string) {
  return render(<RunManagerBar status={LOOKING} headline={headline} />)
}

afterEach(cleanup)

describe('Manager stop line park headline (native)', () => {
  it('drops only the slot parenthetical from a queued run', () => {
    shown('Waiting for a free run slot (7 of 10 runs working, number 2 in line) and a review')
    expect(screen.getByText('Waiting for a free run slot and a review')).toBeTruthy()
    expect(screen.queryByText(/runs working/)).toBeNull()
    expect(screen.queryByText(/in line/)).toBeNull()
  })

  it('drops a planning-slot parenthetical and keeps another blocker', () => {
    shown(
      'Waiting for a person (the reviewer) and a free planning slot (1 of 2 planners at work on this machine, number 1 in line)',
    )
    expect(
      screen.getByText('Waiting for a person (the reviewer) and a free planning slot'),
    ).toBeTruthy()
    expect(screen.queryByText(/planners at work/)).toBeNull()
  })

  it('leaves a headline that is not a slot parenthetical unchanged', () => {
    const headline = 'Implement ran out of turns (100) before it finished.'
    shown(headline)
    expect(screen.getByText(headline)).toBeTruthy()
  })
})
