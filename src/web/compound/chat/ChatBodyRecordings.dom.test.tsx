import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WebChatBody from './ChatBody'
import NativeChatBody from '../../../native/compound/chat/ChatBody'
import type { ChatInputProps } from './ChatInput'
import type { ChatPendingQueue } from '../../../headless/hooks/useChatComposer'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import { ASK_COLLEAGUE_REVIEW_DECISION_TOOL_NAME } from '../../../headless/utils/colleagueReviewDecisionConstants'

const probe = vi.hoisted(() => ({ input: {} as ChatInputProps }))
// Only the leaf composer is a probe: both real ChatBody adapters run their send routing.
vi.mock('./ChatInput', () => ({
  default: (props: ChatInputProps) => {
    probe.input = props
    return null
  },
}))
vi.mock('../../../native/compound/chat/ChatInput', () => ({
  default: (props: ChatInputProps) => {
    probe.input = props
    return null
  },
}))
vi.mock('./MessageList', () => ({
  default: ({ tailContent }: { tailContent?: ReactNode }) => <div>{tailContent}</div>,
}))
vi.mock('../../../headless/hooks/useProcessRun', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../headless/hooks/useProcessRun')>()),
  useProcessRun: () => ({ run: undefined }),
}))
vi.mock('../../../native/compound/chat/MessageList', () => ({
  default: ({ tailContent }: { tailContent?: ReactNode }) => <div>{tailContent}</div>,
}))
vi.mock('./PendingMessagesStack', () => ({ default: () => null }))
vi.mock('./ApprovalStack', () => ({
  default: ({ onDecideLater }: { onDecideLater: () => void }) => (
    <button onClick={onDecideLater}>Decide later</button>
  ),
}))
vi.mock('../../../native/compound/chat/PendingMessagesStack', () => ({ default: () => null }))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  ScrollView: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Pressable: () => null,
  useWindowDimensions: () => ({ width: 1000, height: 900 }),
  StyleSheet: { create: (styles: unknown) => styles },
}))
vi.mock('../../../native/icons', () => ({
  IconChevronLeft: () => null,
  IconChevronRight: () => null,
}))
vi.mock('../../../native/compound/chat/AgentQuestionCard', () => ({ default: () => null }))
vi.mock('../../../native/compound/chat/StuckCard', () => ({ default: () => null }))
vi.mock('../../../native/compound/chat/RemedyCard', () => ({ default: () => null }))
vi.mock('../../../native/compound/chat/CredentialCaptureCard', () => ({ default: () => null }))
vi.mock('../../../native/compound/chat/ApprovalPanel', () => ({
  default: ({ onDecideLater }: { onDecideLater: () => void }) => (
    <button onClick={onDecideLater}>Decide later</button>
  ),
}))
vi.mock('../../../native/compound/chat/HeldAgentMessagesStack', () => ({ default: () => null }))
vi.mock('../../../native/compound/chat/StillWaitingRow', () => ({ default: () => null }))
vi.mock('../../../native/compound/chat/ToolAskCard', () => ({ ToolAskDecidedRow: () => null }))
vi.mock('../../../native/compound/chat/ChatChangesBarConnected', () => ({
  ChatChangesBarConnected: () => null,
}))
vi.mock('../../../native/compound/chat/ChatChangesMarkerConnected', () => ({
  ChatChangesMarkerConnected: () => null,
}))
vi.mock('../../../headless/hooks/useChatOpenChanges', () => ({ useChatOpenChanges: () => ({}) }))
vi.mock('../../../headless/hooks/useReviewChatSlot', () => ({ useReviewChatSlot: () => ({}) }))
vi.mock('../../../headless/hooks/useChatDecidedAsks', () => ({ useChatDecidedAsks: () => [] }))
vi.mock('../../../headless/contexts/TicketLinksContext', () => ({
  ChatTicketLinksProvider: ({ children }: { children: ReactNode }) => children,
}))

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
  },
)
afterEach(() => {
  cleanup()
  probe.input = {} as ChatInputProps
})

const composeAnswer = (view: ReturnType<typeof render>) =>
  fireEvent.click(view.getByText('Decide later'))

const REF: ChatRecordingRef = {
  clip: '.factory/attachments/c/clip.webm',
  bundle: '.factory/attachments/c/clip.webm.recording',
  streams: ['video', 'console'],
  ticked: ['video'],
  source: { kind: 'overseer', path: '/', title: 'Home' },
}

const queueWith = (enqueue: ChatPendingQueue['enqueue']): ChatPendingQueue => ({
  items: [],
  paused: false,
  sendNowMode: 'interrupts-turn',
  enqueue,
  pause: vi.fn(),
  sendNow: vi.fn(),
  remove: vi.fn(),
  edit: vi.fn(),
})

const decisionCard = (decide: () => Promise<unknown>) => ({
  id: 'card',
  toolName: ASK_COLLEAGUE_REVIEW_DECISION_TOOL_NAME,
  decide,
})

const baseProps = {
  messages: [],
  liveState: { isSending: false, pendingAssistant: null, sendError: null },
  onSend: vi.fn(),
  inputValue: '',
}

describe('ChatBody recordings', () => {
  for (const [name, Body] of [
    ['web', WebChatBody],
    ['native', NativeChatBody],
  ] as const) {
    it(`${name} queues the recordings with their message while busy`, async () => {
      const enqueue = vi.fn()
      render(
        <Body
          {...baseProps}
          liveState={{ ...baseProps.liveState, isSending: true }}
          onInputChange={vi.fn()}
          pendingQueue={queueWith(enqueue)}
          inputProps={{ recordings: [REF], onChangeRecordings: vi.fn() }}
        />,
      )
      expect(probe.input.recordings).toEqual([REF])
      await act(async () => {
        await probe.input.onSend('Look', [], { reason: 'user', recordings: [REF] })
      })
      expect(enqueue).toHaveBeenCalledExactlyOnceWith({
        text: 'Look',
        attachments: [],
        recordings: [REF],
      })
    })

    it(`${name} names the recordings in a note answering the waiting card`, async () => {
      const decide = vi.fn(async () => undefined)
      const view = render(
        <Body
          {...baseProps}
          onInputChange={vi.fn()}
          grants={[decisionCard(decide)] as never}
          inputProps={{ recordings: [REF], onChangeRecordings: vi.fn() }}
        />,
      )
      composeAnswer(view)
      await act(async () => {
        await probe.input.onSend('Broken', [], { reason: 'user', recordings: [REF] })
      })
      expect(decide).toHaveBeenCalledWith('once', {
        args: { choice: 'note', note: `Broken\n\nFiles: ${REF.clip}, ${REF.bundle}` },
      })
    })
  }

  it('web hands a refused card answer’s recordings back to the composer', async () => {
    const onInputChange = vi.fn()
    const onChangeRecordings = vi.fn()
    const onChangeAttachments = vi.fn()
    const view = render(
      <WebChatBody
        {...baseProps}
        onInputChange={onInputChange}
        grants={[decisionCard(() => Promise.reject(new Error('gone')))] as never}
        inputProps={{ recordings: [], onChangeRecordings, onChangeAttachments }}
      />,
    )
    composeAnswer(view)
    await act(async () => {
      await probe.input.onSend('Broken', [], { reason: 'user', recordings: [REF] })
    })
    expect(onInputChange).toHaveBeenCalledWith('Broken')
    expect(onChangeRecordings).toHaveBeenCalledWith([REF])
  })

  it('web hands back no recordings when the refused answer had none', async () => {
    const onChangeRecordings = vi.fn()
    const view = render(
      <WebChatBody
        {...baseProps}
        onInputChange={vi.fn()}
        grants={[decisionCard(() => Promise.reject(new Error('gone')))] as never}
        inputProps={{ recordings: [], onChangeRecordings }}
      />,
    )
    composeAnswer(view)
    await act(async () => {
      await probe.input.onSend('Broken', [], { reason: 'user' })
    })
    expect(onChangeRecordings).not.toHaveBeenCalled()
  })
})
