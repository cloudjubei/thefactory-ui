import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { scheme } = vi.hoisted(() => ({ scheme: { colorScheme: 'light' } }))
vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-svg', async () => (await import('./goalLoopTestMocks')).svgMock)
vi.mock('nativewind', () => ({ useColorScheme: () => scheme }))

import type { GoalLoopDiffState } from '../../../headless'
import { nativeDarkStatus, nativeLightStatus, nativePalette } from '../../../tokens/native'
import GoalLoopDiff from './GoalLoopDiff'
import { colourOnPage } from './goalLoopTestMocks'

afterEach(() => {
  cleanup()
  scheme.colorScheme = 'light'
})

const TOO_LARGE: GoalLoopDiffState = {
  state: 'read',
  diff: {
    baseRef: 'a',
    headRef: 'b',
    insertions: 9000,
    deletions: 3,
    files: [
      {
        path: 'docs/languages.json',
        status: 'M',
        additions: 9000,
        deletions: 3,
        patchSuppressed: 'size',
      },
    ],
  },
}

describe('GoalLoopDiff (native)', () => {
  it('says why a file has no lines', () => {
    render(<GoalLoopDiff state={TOO_LARGE} open onReadAgain={vi.fn()} />)
    expect(screen.getByText('docs/languages.json')).toBeTruthy()
    expect(screen.getByText('Diff was suppressed because of file size.')).toBeTruthy()
  })

  it('reads a change that failed again, and only when asked', () => {
    const onReadAgain = vi.fn()
    render(<GoalLoopDiff state={{ state: 'failed', error: 'No.' }} onReadAgain={onReadAgain} />)
    expect(screen.getByText('No.')).toBeTruthy()
    expect(onReadAgain).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onReadAgain).toHaveBeenCalledTimes(1)
  })

  it('counts removed lines in a red of their own on dark, where the status red is too dim', () => {
    const removed = () => getComputedStyle(screen.getByText('−3')).color
    render(<GoalLoopDiff state={TOO_LARGE} onReadAgain={vi.fn()} />)
    expect(removed()).toBe(colourOnPage(nativeLightStatus.stuck.softFg))
    cleanup()
    scheme.colorScheme = 'dark'
    render(<GoalLoopDiff state={TOO_LARGE} onReadAgain={vi.fn()} />)
    expect(removed()).toBe(colourOnPage(nativePalette.red[300]))
    expect(removed()).not.toBe(colourOnPage(nativeDarkStatus.stuck.softFg))
  })
})
