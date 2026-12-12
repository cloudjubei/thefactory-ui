import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../icons', async () => (await import('../supervisor/nativeTestIcons')).nativeIconsMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

import RunNeedsYouCard from './RunNeedsYouCard'

afterEach(cleanup)

const FINDING = {
  kind: 'already-built' as const,
  source: 'plan' as const,
  lead: 'Already built',
  line: 'On main since 9c1e2a4.',
  detail: 'main 9c1e2a4 adds LargeFileStore.',
  options: [],
  evidence: [],
}

describe('RunNeedsYouCard (native)', () => {
  it('leads with what was found on the stop, its full text a press away', () => {
    render(
      <RunNeedsYouCard where={<span>Implement</span>} tone="on_hold" finding={FINDING}>
        <span>The answers</span>
      </RunNeedsYouCard>,
    )
    expect(screen.getByText('Already built')).toBeTruthy()
    expect(screen.getByText('On main since 9c1e2a4.')).toBeTruthy()
    expect(screen.queryByText('main 9c1e2a4 adds LargeFileStore.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Why' }))
    expect(screen.getByText('main 9c1e2a4 adds LargeFileStore.')).toBeTruthy()
  })

  it('shows no finding when nothing was found', () => {
    render(
      <RunNeedsYouCard where={<span>Implement</span>} tone="on_hold">
        <span>The answers</span>
      </RunNeedsYouCard>,
    )
    expect(screen.queryByText('Already built')).toBeNull()
  })
})
