import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ToolAskCardView } from '../../../headless/utils/toolAskCardTypes'
import ToolAskCard from './ToolAskCard'

afterEach(cleanup)

const VIEW: ToolAskCardView = {
  icon: 'run',
  tone: 'ask',
  ask: 'The agent wants to approve a gate',
  tag: 'Run',
  headline: 'Plan gate',
  consequence: 'Approve Plan gate: apply the plan.',
  verb: 'Approve',
  body: { kind: 'proposal' },
}

describe('ToolAskCard', () => {
  it('leads a supervisor’s ask with what was found, its full text closed behind Why', () => {
    render(
      <ToolAskCard
        view={{
          ...VIEW,
          finding: {
            kind: 'already-built' as const,
            source: 'plan' as const,
            lead: 'Already built',
            line: 'Shipped on dev in 4f2a1c0.',
            detail: 'The planner flagged it already built.',
            options: [],
            evidence: [],
          },
        }}
        busy={false}
        onApprove={vi.fn()}
        onDeny={vi.fn()}
      />,
    )
    const line = screen.getByText('Shipped on dev in 4f2a1c0.')
    expect(screen.getByText('Already built')).toBeTruthy()
    expect(
      line.compareDocumentPosition(screen.getByText('Plan gate')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(screen.queryByText('The planner flagged it already built.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Why' }))
    expect(screen.getByText('The planner flagged it already built.')).toBeTruthy()
  })

  it('shows no finding on any other ask', () => {
    render(<ToolAskCard view={VIEW} busy={false} onApprove={vi.fn()} onDeny={vi.fn()} />)
    expect(screen.queryByText('Already built')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Why' })).toBeNull()
  })
})
