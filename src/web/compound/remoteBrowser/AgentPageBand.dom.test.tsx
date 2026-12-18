import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RemoteBrowserSession } from '../../../headless/utils/remoteBrowserTypes'
import AgentPageBand from './AgentPageBand'

afterEach(cleanup)

const PAGE: RemoteBrowserSession = {
  sessionId: 'agent',
  scope: 'p1',
  url: 'https://acme.dev/pricing?plan=team',
  title: 'Pricing',
  holder: { kind: 'agent', runId: 'r1' },
  createdAt: 1,
}

describe('AgentPageBand', () => {
  it('says the agent is using a page, where, and offers to watch it', () => {
    const watch = vi.fn()
    const view = render(<AgentPageBand working page={PAGE} onWatch={watch} />)
    const band = view.getByRole('region', { name: 'Agent is using a page' })
    expect(band.textContent).toContain('acme.dev/pricing?plan=team')
    fireEvent.click(view.getByRole('button', { name: 'Watch the agent’s page beside the chat' }))
    expect(watch).toHaveBeenCalledOnce()
  })

  it('says what the agent is doing on the page', () => {
    const view = render(
      <AgentPageBand
        working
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
        working
        page={PAGE}
        activity={{ sessionId: 'other', action: 'reading', phase: 'start' }}
      />,
    )
    expect(view.queryByRole('button')).toBeNull()
    expect(view.queryByText('Reading the page')).toBeNull()
  })
  it('keeps no empty caption line while the agent does nothing on the page', () => {
    const view = render(
      <AgentPageBand working page={PAGE} activity={null} onWatch={() => undefined} />,
    )
    expect(view.container.querySelector('[data-agent-caption]')).toBeNull()
    expect(view.getByText(/Agent is using a page/)).toBeTruthy()
  })

  it('once the agent is done but its page is open: a quiet band with Watch and Close, no caption', () => {
    const watch = vi.fn()
    const close = vi.fn()
    const view = render(
      <AgentPageBand
        working={false}
        page={PAGE}
        activity={{ sessionId: 'agent', action: 'reading', phase: 'start' }}
        onWatch={watch}
        onClose={close}
      />,
    )
    const band = view.getByRole('region', { name: 'The agent’s page is open' })
    expect(band.textContent).toContain('acme.dev/pricing?plan=team')
    expect(view.queryByText('Agent is using a page')).toBeNull()
    expect(view.queryByText('Reading the page')).toBeNull()
    expect(view.container.querySelector('[data-agent-caption]')).toBeNull()
    expect(view.container.querySelector('.animate-pulse')).toBeNull()
    fireEvent.click(view.getByRole('button', { name: 'Watch the agent’s page beside the chat' }))
    expect(watch).toHaveBeenCalledOnce()
    fireEvent.click(view.getByRole('button', { name: 'Close the agent’s page' }))
    expect(close).toHaveBeenCalledOnce()
  })

  it('offers no Close while the agent works on its page', () => {
    const view = render(<AgentPageBand working page={PAGE} onClose={vi.fn()} />)
    expect(view.queryByRole('button', { name: 'Close the agent’s page' })).toBeNull()
    expect(view.container.querySelector('.animate-pulse')).toBeTruthy()
  })
})
