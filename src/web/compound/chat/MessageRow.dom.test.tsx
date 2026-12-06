import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ChatMessageLike } from '../../../headless/utils/chatTypes'
import MessageRow from './MessageRow'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

afterEach(cleanup)

function row(usage: ChatMessageLike['usage'], model: ChatMessageLike['model'] = 'gpt-5.5') {
  return render(
    <MessageRow
      msg={{ role: 'assistant', content: 'Done.', showModel: true, model, usage }}
      globalIndex={0}
      totalMessages={1}
      isThinking={false}
      isLast
      prevUserMessagesLen={0}
      enhancedTotalLength={1}
    />,
  )
}

describe('UsageChip source', () => {
  it('shows API on the usage chip and not a second API pill', () => {
    row({ promptTokens: 10, completionTokens: 2, cost: 0.01, source: 'api' })
    const chip = screen.getByRole('button', { name: 'Show API message usage' })
    expect(chip.textContent).toContain('$')
    expect(chip.textContent).toContain('API')
    expect(screen.getAllByText('API')).toHaveLength(1)
  })

  it('shows CLI on the usage chip and not a second CLI pill', () => {
    row(
      {
        promptTokens: 10,
        completionTokens: 2,
        cost: 0,
        billing: 'subscription',
        source: 'cli',
        cliTool: 'claude-code',
      },
      'cli-agent/claude-code/claude-sonnet-5',
    )
    const chip = screen.getByRole('button', { name: 'Show CLI message usage' })
    expect(chip.textContent).toContain('CLI')
    expect(screen.getAllByText('CLI')).toHaveLength(1)
  })

  it('shows only $ when the message stored no source, and keeps the model-row guess', () => {
    row({ promptTokens: 10, completionTokens: 2, cost: 0.01 })
    const chip = screen.getByRole('button', { name: 'Show message usage' })
    expect(chip.textContent).toContain('$')
    expect(chip.textContent).not.toContain('API')
    expect(screen.getAllByText('API')).toHaveLength(1)
  })
})

describe('app notes on a message', () => {
  const note = {
    id: 'n',
    projectId: 'p',
    comment: 'Bigger',
    targets: [{ kind: 'element' as const, selector: '#u', outerHtml: '<button>Upgrade</button>' }],
  }
  const at = (msg: ChatMessageLike) =>
    render(
      <MessageRow
        msg={msg}
        globalIndex={0}
        totalMessages={1}
        isThinking={false}
        isLast
        prevUserMessagesLen={0}
        enhancedTotalLength={1}
      />,
    )

  it('shows the notes a person sent, even with no text', () => {
    at({ role: 'user', content: '', appNotes: [note] })
    expect(screen.getByText('“Upgrade” button')).toBeTruthy()
    expect(screen.getByText(/Bigger/)).toBeTruthy()
  })

  it('shows an agent’s notes on its reply, as the agent’s', () => {
    at({ role: 'assistant', content: 'Here.', appNotes: [{ ...note, author: 'agent' }] })
    expect(screen.getByLabelText('Agent note 1')).toBeTruthy()
  })
})
