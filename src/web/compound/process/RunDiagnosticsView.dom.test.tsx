import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { RUN_DETAILS_COPY, type RunDiagnosticsEvent } from '../../../headless'
import RunDiagnosticsView from './RunDiagnosticsView'

const events: RunDiagnosticsEvent[] = [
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
  it.each([
    ['Started', 'queued'],
    ['Two changed files', 'on_hold'],
    ['Checks failed', 'blocked'],
  ])(
    'marks “%s” in the colour of its level that shows on the page, light and dark',
    (text, tone) => {
      render(<RunDiagnosticsView runId="r1" enabled />)
      fireEvent.click(screen.getByRole('button', { name: RUN_DETAILS_COPY.debug }))
      const dot = screen.getByText(text).closest('li')?.querySelector<HTMLElement>('.rounded-full')
      expect(dot?.style.background).toBe(`var(--status-${tone}-soft-fg)`)
    },
  )
})
