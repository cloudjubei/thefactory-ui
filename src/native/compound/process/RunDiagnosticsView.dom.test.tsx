import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({ default: 'svg', Polyline: 'polyline' }))

import { RUN_DETAILS_COPY, type RunDiagnosticsEvent } from '../../../headless'
import { shownColor } from '../../../testing/shownColor'
import { nativeLightStatus } from '../../../tokens/native'
import RunDiagnosticsView from './RunDiagnosticsView'

const events = [
  { at: 1, level: 'info', phase: 'launch', message: 'Started' },
  { at: 2, level: 'warn', phase: 'preflight', message: 'Two changed files' },
  { at: 3, level: 'error', phase: 'step', message: 'Checks failed' },
] as RunDiagnosticsEvent[]

vi.mock('../../../headless/hooks/useRunDiagnostics', () => ({
  useRunDiagnostics: () => ({
    diagnostics: { runId: 'r1', events },
    isLoaded: true,
    loadError: null,
    refresh: async () => {},
  }),
}))

afterEach(cleanup)

describe('RunDiagnosticsView', () => {
  it('marks each event in the colour of its level that shows on the page', () => {
    render(<RunDiagnosticsView runId="r1" enabled />)
    fireEvent.click(screen.getByText(RUN_DETAILS_COPY.debug))
    const { queued, on_hold, blocked } = nativeLightStatus
    expect(
      screen.getAllByTestId('level-dot').map((dot) => getComputedStyle(dot).backgroundColor),
    ).toEqual([queued, on_hold, blocked].map((tone) => shownColor(tone.softFg)))
  })
})
