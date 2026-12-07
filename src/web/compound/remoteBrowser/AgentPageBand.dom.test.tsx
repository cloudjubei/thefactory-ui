import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RemoteBrowserSession } from '../../../headless/utils/remoteBrowserTypes'
import AgentPageBand from './AgentPageBand'

afterEach(cleanup)

const PAGE: RemoteBrowserSession = {
  sessionId: 'agent',
  url: 'https://acme.dev/pricing?plan=team',
  title: 'Pricing',
  holder: { kind: 'agent', runId: 'r1' },
  createdAt: 1,
}

describe('AgentPageBand', () => {
  it('says the agent is using a page, where, and offers to watch it', () => {
    const watch = vi.fn()
    const view = render(<AgentPageBand page={PAGE} onWatch={watch} />)
    const band = view.getByRole('region', { name: 'Agent is using a page' })
    expect(band.textContent).toContain('acme.dev/pricing?plan=team')
    fireEvent.click(view.getByRole('button', { name: 'Watch the agent’s page beside the chat' }))
    expect(watch).toHaveBeenCalledOnce()
  })

  it('says what the agent is doing on the page', () => {
    const view = render(
      <AgentPageBand
        page={PAGE}
        activity={{
          sessionId: 'agent',
          action: 'picking',
          phase: 'start',
          label: '“Start trial” button',
        }}
      />,
    )
    expect(view.getByText('Picking “Start trial” button')).toBeTruthy()
  })

  it('has no Watch while the page already shows, and no caption for another page', () => {
    const view = render(
      <AgentPageBand
        page={PAGE}
        activity={{ sessionId: 'other', action: 'reading', phase: 'start' }}
      />,
    )
    expect(view.queryByRole('button')).toBeNull()
    expect(view.queryByText('Reading the page')).toBeNull()
  })
  it('keeps no empty caption line while the agent does nothing on the page', () => {
    const view = render(<AgentPageBand page={PAGE} activity={null} onWatch={() => undefined} />)
    expect(view.container.querySelector('[data-agent-caption]')).toBeNull()
    expect(view.getByText(/Agent is using a page/)).toBeTruthy()
  })
})
