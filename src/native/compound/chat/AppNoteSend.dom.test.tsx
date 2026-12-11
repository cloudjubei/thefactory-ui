import { useState, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ChatInput from './ChatInput'
import ChatBody from './ChatBody'
import { useChatComposer } from '../../../headless/hooks/useChatComposer'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import type { ChatDraft } from '../../../headless/utils/chatDraftTypes'
import { attachmentFileOf } from '../../../headless/utils/attachmentPointing'
import { ChatAttachmentsProvider } from './attachments/ChatAttachmentsContext'

vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  ScrollView: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Image: () => null,
  useWindowDimensions: () => ({ width: 1000, height: 900 }),
  StyleSheet: { create: (styles: unknown) => styles },
  TextInput: ({
    value,
    onChangeText,
    accessibilityLabel,
  }: {
    value: string
    onChangeText: (value: string) => void
    accessibilityLabel: string
  }) => (
    <textarea
      aria-label={accessibilityLabel}
      value={value}
      onChange={(event) => onChangeText(event.target.value)}
    />
  ),
  Pressable: ({
    children,
    onPress,
    accessibilityLabel,
    disabled,
  }: {
    children?: ReactNode
    onPress?: () => void
    accessibilityLabel?: string
    disabled?: boolean
  }) => (
    <button aria-label={accessibilityLabel} onClick={onPress} disabled={disabled}>
      {children}
    </button>
  ),
}))
vi.mock('../../icons', () => ({
  IconAttach: () => null,
  IconMic: () => null,
  IconSend: () => null,
  IconChevronLeft: () => null,
  IconChevronRight: () => null,
  IconChevronDown: () => null,
  IconClose: () => null,
  IconEye: () => null,
  IconPlus: () => null,
  IconGlobe: () => null,
  IconMonitor: () => null,
  IconMaximize: () => null,
  IconPlay: () => null,
  IconPointer: () => null,
}))
vi.mock('../files/FileTypeIcon', () => ({ default: () => null }))
vi.mock('../../primitives/BottomSheet', () => ({
  default: ({ isOpen, children }: { isOpen: boolean; children: ReactNode }) =>
    isOpen ? <div>{children}</div> : null,
}))
vi.mock('../files/FileMentionsTextarea', () => ({ default: () => null }))
vi.mock('../../primitives/Modal', () => ({ Modal: () => null }))
vi.mock('../../primitives/Button', () => ({ Button: () => null }))
vi.mock('./DictationWave', () => ({ default: () => null }))
vi.mock('./ChatUploadStrip', () => ({ default: () => null }))
vi.mock('./ChatVideoAttachment', () => ({ default: () => null }))
vi.mock('./VideoAttachmentCard', () => ({ default: () => null }))
vi.mock('./MessageList', () => ({ default: () => null }))
vi.mock('./PendingMessagesStack', () => ({ default: () => null }))
vi.mock('./AgentQuestionCard', () => ({ default: () => null }))
vi.mock('./StuckCard', () => ({ default: () => null }))
vi.mock('./RemedyCard', () => ({ default: () => null }))
vi.mock('./CredentialCaptureCard', () => ({ default: () => null }))
vi.mock('./ApprovalPanel', () => ({ default: () => null }))
vi.mock('./HeldAgentMessagesStack', () => ({ default: () => null }))
vi.mock('./StillWaitingRow', () => ({ default: () => null }))
vi.mock('./ToolAskCard', () => ({ ToolAskDecidedRow: () => null }))
vi.mock('./ChatChangesBarConnected', () => ({ ChatChangesBarConnected: () => null }))
vi.mock('./ChatChangesMarkerConnected', () => ({ ChatChangesMarkerConnected: () => null }))
vi.mock('../../../headless/hooks/useProcessRun', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../headless/hooks/useProcessRun')>()),
  useProcessRun: () => ({ run: undefined }),
}))
vi.mock('../../../headless/hooks/useChatOpenChanges', () => ({ useChatOpenChanges: () => ({}) }))
vi.mock('../../../headless/hooks/useReviewChatSlot', () => ({ useReviewChatSlot: () => ({}) }))
vi.mock('../../../headless/hooks/useChatDecidedAsks', () => ({ useChatDecidedAsks: () => [] }))
vi.mock('../../../headless/contexts/TicketLinksContext', () => ({
  ChatTicketLinksProvider: ({ children }: { children: ReactNode }) => children,
}))

const draftHarness = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const state: { draft: ChatDraft } = {
    draft: { text: '', attachments: [], pending: [], paused: false },
  }
  const sendMessage = vi.fn(async () => false)
  const uploads = {
    subscribe: () => () => {},
    getUploads: () => [],
    attach: () => {},
    stop: () => {},
    dismiss: () => {},
    retry: () => {},
  }
  return { listeners, state, sendMessage, uploads }
})

vi.mock('../../../headless/contexts/createChatsContext', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../headless/contexts/createChatsContext')>()
  return {
    ...actual,
    useChats: () =>
      ({
        getDraftState: () => draftHarness.state.draft,
        updateDraftState: (_ctx: unknown, fn: (prev: ChatDraft) => ChatDraft) => {
          const next = fn(draftHarness.state.draft)
          if (next === draftHarness.state.draft) return
          draftHarness.state.draft = next
          for (const listener of draftHarness.listeners) listener()
        },
        subscribeDraft: (_ctx: unknown, listener: () => void) => {
          draftHarness.listeners.add(listener)
          return () => {
            draftHarness.listeners.delete(listener)
          }
        },
        sendMessage: draftHarness.sendMessage,
        getChat: () => undefined,
        attachmentUploads: { forChat: () => draftHarness.uploads },
      }) as unknown as ReturnType<typeof actual.useChats>,
  }
})

afterEach(cleanup)

const pick: AppNote = {
  id: 'a',
  projectId: 'p',
  comment: 'Original',
  targets: [{ kind: 'element', selector: '#a', outerHtml: '<p>A</p>' }],
}

describe('native app notes send', () => {
  it('sends the notes edited and removed on the real cards through the ChatBody send, not its text queue', async () => {
    const send = vi.fn()
    const enqueue = vi.fn()
    const second: AppNote = {
      ...pick,
      id: 'b',
      comment: '',
      targets: [{ kind: 'element', selector: '#b', outerHtml: '<p>B</p>' }],
    }
    function Body() {
      const [text, setText] = useState('')
      const [notes, setNotes] = useState<AppNote[]>([pick, second])
      return (
        <ChatBody
          messages={[]}
          liveState={{ isSending: false, pendingAssistant: null, sendError: null }}
          onSend={send}
          inputValue={text}
          onInputChange={setText}
          pendingQueue={{
            items: [],
            paused: false,
            sendNowMode: 'interrupts-turn',
            enqueue,
            pause: vi.fn(),
            sendNow: vi.fn(),
            remove: vi.fn(),
            edit: vi.fn(),
          }}
          inputProps={{ appNotes: notes, onChangeAppNotes: setNotes, clearOnSend: true }}
        />
      )
    }
    const view = render(<Body />)
    fireEvent.change(view.getByLabelText('Note 2 for the agent'), {
      target: { value: 'Explain this button' },
    })
    fireEvent.click(view.getByLabelText('Remove note 1'))
    expect(view.queryByLabelText('Note 2 for the agent')).toBeNull()
    expect((view.getByLabelText('Note 1 for the agent') as HTMLTextAreaElement).value).toBe(
      'Explain this button',
    )
    await act(async () => fireEvent.click(view.getByLabelText('Send message')))
    expect(send).toHaveBeenCalledExactlyOnceWith('', [], {
      reason: 'user',
      appNotes: [{ ...second, comment: 'Explain this button' }],
    })
    expect(enqueue).not.toHaveBeenCalled()
    expect(view.queryByLabelText('Note 1 for the agent')).toBeNull()
  })

  it('says which file is still pointed at while its viewer is away, over the composer', () => {
    const attachment = attachmentFileOf('.factory/attachments/7f/0a1b31-signup-run.mp4')!
    const view = render(
      <ChatAttachmentsProvider
        value={{ onOpen: vi.fn(), away: { attachment, onShowFile: vi.fn() } }}
      >
        <ChatInput value="" onChange={() => {}} onSend={vi.fn()} />
      </ChatAttachmentsProvider>,
    )
    expect(view.getByText('Pointing at signup-run.mp4')).toBeTruthy()
    cleanup()
    const plain = render(
      <ChatAttachmentsProvider value={{ onOpen: vi.fn() }}>
        <ChatInput value="" onChange={() => {}} onSend={vi.fn()} />
      </ChatAttachmentsProvider>,
    )
    expect(plain.queryByText('Pointing at signup-run.mp4')).toBeNull()
  })

  it('queues note-only drafts while busy when text queueing is enabled', async () => {
    const send = vi.fn()
    const change = vi.fn()
    const view = render(
      <ChatInput
        value=""
        onChange={() => {}}
        onSend={send}
        appNotes={[pick]}
        onChangeAppNotes={change}
        isThinking
        queueWhileThinking
      />,
    )
    const button = view.getByLabelText('Add to pending messages') as HTMLButtonElement
    expect(button.disabled).toBe(false)
    await act(async () => fireEvent.click(button))
    expect(send).toHaveBeenCalledExactlyOnceWith('', [], { reason: 'user', appNotes: [pick] })
    expect(change).toHaveBeenCalledWith([])
  })

  it('edits and removes real cards before forwarding note-only context', async () => {
    const send = vi.fn()
    const show = vi.fn()
    function Composer() {
      const [notes, setNotes] = useState<AppNote[]>([
        pick,
        { ...pick, id: 'b', targets: [{ kind: 'element', selector: '#b', outerHtml: '<p>B</p>' }] },
      ])
      return (
        <ChatInput
          value=""
          onChange={() => {}}
          onSend={send}
          appNotes={notes}
          onChangeAppNotes={setNotes}
          onPointAtApp={show}
        />
      )
    }
    const view = render(<Composer />)
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.click(view.getByLabelText('Point at the app'))
    expect(show).toHaveBeenCalledOnce()
    fireEvent.change(view.getByLabelText('Note 1 for the agent'), {
      target: { value: 'Updated comment' },
    })
    fireEvent.click(view.getByLabelText('Remove note 2'))
    expect(view.queryByLabelText('Note 2 for the agent')).toBeNull()
    await act(async () => fireEvent.click(view.getByLabelText('Send message')))
    expect(send).toHaveBeenCalledWith('', [], {
      reason: 'user',
      appNotes: [{ ...pick, comment: 'Updated comment' }],
    })
    expect(view.queryByLabelText('Note 1 for the agent')).toBeNull()
  })

  it('preserves new picks and comment edits without restoring removed picks after a pending send', async () => {
    let resolve!: () => void
    const send = vi.fn(
      () =>
        new Promise<void>((done) => {
          resolve = done
        }),
    )
    const change = vi.fn()
    const unchanged = { ...pick, id: 'unchanged' }
    const removed = { ...pick, id: 'removed' }
    const submitted = [pick, unchanged, removed]
    const props = {
      value: '',
      onChange: vi.fn(),
      onSend: send,
      onChangeAppNotes: change,
      clearOnSend: true,
    }
    const view = render(<ChatInput {...props} appNotes={submitted} />)
    fireEvent.click(view.getByLabelText('Send message'))
    expect(change).not.toHaveBeenCalled()
    const edited = { ...pick, comment: 'Edited during send' }
    const added = { ...pick, id: 'new' }
    view.rerender(<ChatInput {...props} appNotes={[edited, unchanged, added]} />)
    await act(async () => resolve())
    expect(send).toHaveBeenCalledWith('', [], { reason: 'user', appNotes: submitted })
    expect(change).toHaveBeenLastCalledWith([edited, added])
  })

  it('clears unchanged notes after a successful asynchronous send', async () => {
    let resolve!: () => void
    const send = vi.fn(
      () =>
        new Promise<void>((done) => {
          resolve = done
        }),
    )
    const change = vi.fn()
    const view = render(
      <ChatInput
        value=""
        onChange={() => {}}
        onSend={send}
        appNotes={[pick]}
        onChangeAppNotes={change}
        clearOnSend
      />,
    )
    fireEvent.click(view.getByLabelText('Send message'))
    expect(change).not.toHaveBeenCalled()
    await act(async () => resolve())
    expect(change).toHaveBeenCalledWith([])
  })

  it('keeps notes when composer.send returns false and clearOnSend is set', async () => {
    let release!: (delivered: boolean) => void
    draftHarness.listeners.clear()
    draftHarness.sendMessage.mockReset()
    draftHarness.sendMessage.mockImplementation(
      () =>
        new Promise<boolean>((done) => {
          release = done
        }),
    )
    draftHarness.state.draft = {
      text: 'Look at the renewal date.',
      attachments: [],
      appNotes: [pick],
      pending: [],
      paused: false,
    }
    function Wired() {
      const composer = useChatComposer({ type: 'PROJECT', projectId: 'p1' })
      return (
        <ChatInput
          value={composer.text}
          onChange={composer.setText}
          onSend={composer.send}
          appNotes={composer.appNotes}
          onChangeAppNotes={composer.setAppNotes}
          attachments={composer.attachments}
          onChangeAttachments={composer.setAttachments}
          clearOnSend
        />
      )
    }
    const view = render(<Wired />)
    expect(view.getByLabelText('Note 1 for the agent')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Send message'))
    expect(draftHarness.sendMessage).toHaveBeenCalled()
    await act(async () => {
      release(false)
    })
    expect(draftHarness.state.draft.appNotes).toEqual([pick])
    expect(view.getByLabelText('Note 1 for the agent')).toBeTruthy()
  })
})
