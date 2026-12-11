import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ChatMessageLike } from '../../../headless/utils/chatTypes'
import MessageRow from './MessageRow'
import { ChatAttachmentsProvider } from './attachments/ChatAttachmentsContext'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconToolbox: () => null,
  IconDelete: () => null,
  IconRefreshChat: () => null,
  IconChevronRight: () => null,
  IconGlobe: () => null,
  IconMonitor: () => null,
}))
vi.mock('../files/FileTypeIcon', () => ({ default: () => null }))
vi.mock('../Markdown', () => ({ default: () => null }))
vi.mock('../files/RichText', () => ({ default: () => null }))
vi.mock('./MessageFiles', () => ({ default: () => null }))
vi.mock('./ToolCall/ToolCallCard', () => ({ default: () => null }))
vi.mock('./ToolCall/SubagentSteps', () => ({ default: () => null }))
vi.mock('./BackgroundResultsRow', () => ({ default: () => null }))
vi.mock('./ManagerCards', () => ({ ManagerCardView: () => null }))
vi.mock('./ParkClosureLine', () => ({ RunParkClosure: () => null }))
vi.mock('./AnsweredQuestionBubble', () => ({ default: () => null }))
vi.mock('./OpenQuestionsCard', () => ({ default: () => null }))
vi.mock('./ChatStopCard', () => ({ default: () => null }))

afterEach(cleanup)

function row(usage: ChatMessageLike['usage'], model: ChatMessageLike['model'] = 'gpt-5.5') {
  return render(
    <MessageRow
      msg={{ role: 'assistant', content: 'Done.', model, usage }}
      globalIndex={0}
      totalMessages={1}
      isThinking={false}
      isLast
      prevUserMessagesLen={0}
      enhancedTotalLength={1}
      onShowUsage={() => {}}
    />,
  )
}

describe('UsageChip source (native)', () => {
  it('shows API on the usage chip and not a second API pill', () => {
    row({ promptTokens: 10, completionTokens: 2, cost: 0.01, source: 'api' })
    const chip = screen.getByRole('button', { name: 'View API message usage details' })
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
    const chip = screen.getByRole('button', { name: 'View CLI message usage details' })
    expect(chip.textContent).toContain('CLI')
    expect(screen.getAllByText('CLI')).toHaveLength(1)
  })

  it('shows only $ when the message stored no source, and keeps the model-row guess', () => {
    row({ promptTokens: 10, completionTokens: 2, cost: 0.01 })
    const chip = screen.getByRole('button', { name: 'View message usage details' })
    expect(chip.textContent).toContain('$')
    expect(chip.textContent).not.toContain('API')
    expect(screen.getAllByText('API')).toHaveLength(1)
  })
})

describe('app notes on a message (native)', () => {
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

  it('shows an agent’s notes on its reply', () => {
    at({ role: 'assistant', content: 'Here.', appNotes: [{ ...note, author: 'agent' }] })
    expect(screen.getByText('“Upgrade” button')).toBeTruthy()
  })

  it('marks the row of the sent note the chat opened', () => {
    render(
      <ChatAttachmentsProvider value={{ onOpen: vi.fn(), onOpenNote: vi.fn(), openNoteId: 'n' }}>
        <MessageRow
          msg={{ role: 'user', content: '', appNotes: [note] }}
          globalIndex={0}
          totalMessages={1}
          isThinking={false}
          isLast
          prevUserMessagesLen={0}
          enhancedTotalLength={1}
        />
      </ChatAttachmentsProvider>,
    )
    expect(screen.getByLabelText('Open note 1').getAttribute('aria-selected')).toBe('true')
  })
})
