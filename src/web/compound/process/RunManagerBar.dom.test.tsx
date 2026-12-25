import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import RunManagerBar from './RunManagerBar'

afterEach(cleanup)

describe('RunManagerBar', () => {
  it.each([
    ['waiting', 'on_hold'],
    ['looking', 'working'],
  ] as const)('draws its dot while %s in the colour made for its own background', (state, tone) => {
    render(<RunManagerBar status={{ state, text: 'Manager has this.' }} />)
    const bar = screen.getByRole('status')
    expect(bar.getAttribute('style')).toContain(`--status-${tone}-soft-bg`)
    expect(bar.querySelector('[aria-hidden]')?.getAttribute('style')).toContain(
      `var(--status-${tone}-soft-fg)`,
    )
  })
})
