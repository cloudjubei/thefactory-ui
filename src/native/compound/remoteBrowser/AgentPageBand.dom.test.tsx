import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RemoteBrowserSession } from '../../../headless/utils/remoteBrowserTypes'
import AgentPageBand from './AgentPageBand'

vi.mock(
  'react-native',
  async () => (await import('../chat/appNoteTestMocks')).appNoteReactNativeMock,
)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/Button', () => ({
  Button: ({
    children,
    onPress,
    accessibilityLabel,
  }: {
    children: ReactNode
    onPress: () => void
    accessibilityLabel?: string
  }) => (
    <button aria-label={accessibilityLabel} onClick={onPress}>
      {children}
    </button>
  ),
}))

afterEach(cleanup)

const PAGE: RemoteBrowserSession = {
  sessionId: 'agent',
  url: 'https://acme.dev/pricing',
  title: 'Pricing',
  holder: { kind: 'agent', runId: 'r1' },
  createdAt: 1,
}

describe('native AgentPageBand', () => {
  it('says the agent is using a page, where, what it does, and offers to watch it', () => {
    const watch = vi.fn()
    const view = render(
      <AgentPageBand
        page={PAGE}
        activity={{ sessionId: 'agent', action: 'marking', phase: 'start' }}
        onWatch={watch}
      />,
    )
    const band = view.getByLabelText('Agent is using a page')
    expect(band.textContent).toContain('acme.dev/pricing')
    expect(view.getByText('Marking an area')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Watch the agent’s page beside the chat'))
    expect(watch).toHaveBeenCalledOnce()
  })

  it('has no Watch while the page shows', () => {
    const view = render(<AgentPageBand page={PAGE} />)
    expect(view.queryByRole('button')).toBeNull()
  })
  it('keeps no empty caption line while the agent does nothing on the page', () => {
    const view = render(<AgentPageBand page={PAGE} activity={null} onWatch={() => undefined} />)
    expect(view.queryByTestId('agent-caption')).toBeNull()
    expect(view.getByText(/Agent is using a page/)).toBeTruthy()
  })
})
