import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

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

describe('RunNeedsYouCard', () => {
  it('leads with what was found on the stop, its full text a press away', () => {
    render(
      <RunNeedsYouCard where={<span>Implement</span>} tone="on_hold" finding={FINDING}>
        <p>The answers</p>
      </RunNeedsYouCard>,
    )
    const line = screen.getByText('On main since 9c1e2a4.')
    expect(screen.getByText('Already built')).toBeTruthy()
    expect(
      line.compareDocumentPosition(screen.getByText('The answers')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(screen.queryByText('main 9c1e2a4 adds LargeFileStore.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Why' }))
    expect(screen.getByText('main 9c1e2a4 adds LargeFileStore.')).toBeTruthy()
  })

  it('shows no finding when nothing was found', () => {
    render(
      <RunNeedsYouCard where={<span>Implement</span>} tone="on_hold">
        <p>The answers</p>
      </RunNeedsYouCard>,
    )
    expect(screen.queryByText('Already built')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Why' })).toBeNull()
  })
})
