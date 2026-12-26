import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { ProcessStopCauseView } from '../../../headless/utils/processStopCauseTypes'
import RunStopCauseCard from './RunStopCauseCard'

afterEach(cleanup)

describe('RunStopCauseCard', () => {
  it.each([
    ['waiting', 'on_hold'],
    ['delivered', 'done'],
  ] as const)('has a dot while %s that shows on its own card, light and dark', (state, tone) => {
    const view = {
      state,
      heading: 'Waiting on Recipes API',
      request: { title: 'Return the amounts' },
      detail: 'Goes on by itself.',
    } as ProcessStopCauseView
    render(<RunStopCauseCard view={view} />)
    const dot = screen.getByRole('status').querySelector<HTMLElement>('.rounded-full')
    expect(dot?.style.background).toBe(`var(--status-${tone}-soft-fg)`)
  })
})
