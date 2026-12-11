import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChatAttachmentsProvider } from '../attachments/ChatAttachmentsContext'
import ToolCallCard from './ToolCallCard'

vi.mock('react-native', async () => (await import('../appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../icons', () => ({ IconChevronDown: () => null, IconChevronRight: () => null }))
vi.mock('../../Code', () => ({ default: () => null }))
vi.mock('./StatusIcon', () => ({
  StatusChip: () => null,
  StatusIcon: () => null,
  statusVisual: () => null,
}))
vi.mock('./ToolOriginBadge', () => ({ default: () => null }))
vi.mock('./ToolRowMilestoneLine', () => ({ default: () => null }))
vi.mock('./BackgroundJobLine', () => ({ default: () => null }))
vi.mock('./ToolArgInline', () => ({
  default: ({ display }: { display: { text?: string } }) => <code>{display.text}</code>,
}))
vi.mock('../ChatMadeItems', () => ({ default: () => null }))
vi.mock('../../../primitives/Switch', () => ({ Switch: () => null }))
vi.mock('../ToolAskRowCard', () => ({ default: () => null }))
vi.mock('../AlwaysAllowControl', () => ({ default: () => null }))
vi.mock('../SendChatMessageCard', () => ({ default: () => null }))
vi.mock('../TicketStatusMoveCard', () => ({ TicketStatusMoveConnected: () => null }))
vi.mock('../TicketStoryProposalCard', () => ({ TicketStoryProposalConnected: () => null }))
vi.mock('../ColleagueReviewCard', () => ({ ColleagueReviewConnected: () => null }))
vi.mock('../StoredSecretCard', () => ({ default: () => null }))
vi.mock('../CommitReceipt', () => ({ CommitReceiptConnected: () => null }))
vi.mock('../../../../headless/hooks/useBackgroundJob', () => ({
  useBackgroundJobRow: () => ({ view: null, cancel: () => {} }),
}))

afterEach(cleanup)

const PAGE = 'localhost:5173/projects/thefactory-knowledge/app'
const wrap = (children: ReactNode) => (
  <ChatAttachmentsProvider value={{ onOpen: () => {}, pageNow: PAGE }}>
    {children}
  </ChatAttachmentsProvider>
)

describe('native ToolCallCard on a pointing tool', () => {
  it('says what was done in words and the note it made, never the raw arguments', () => {
    const view = render(
      wrap(
        <ToolCallCard
          toolCall={{
            toolCallId: 't',
            name: 'appNoteMark',
            arguments: { comment: 'Too long a comment', options: { file: 'a/pricing-spec.pdf' } },
          }}
          result={{
            note: {
              id: 'n',
              projectId: '',
              comment: 'Too long a comment',
              targets: [],
              source: {
                kind: 'attachment',
                file: 'a/pricing-spec.pdf',
                media: 'document',
                title: 'pricing-spec.pdf',
              },
            },
            listed: { number: 1 },
          }}
          resultType="success"
        />,
      ),
    )
    expect(view.getByText('Mark an area')).toBeTruthy()
    expect(view.getByText('note 1 · pricing-spec.pdf')).toBeTruthy()
    expect(view.queryByText(/Too long a comment/)).toBeNull()
  })

  it('while it waits, names the page the agent has open beside the chat', () => {
    const view = render(
      wrap(
        <ToolCallCard
          toolCall={{ toolCallId: 't', name: 'appNoteMark', arguments: { comment: 'x' } }}
          resultType="running"
        />,
      ),
    )
    expect(view.getByText(PAGE)).toBeTruthy()
  })
})
