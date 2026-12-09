import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import ChatInput from './ChatInput'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)
vi.mock('../files/FileMentionsTextarea', () => ({
  default: ({ value, placeholder }: { value?: string; placeholder?: string }) => (
    <textarea aria-label="Message input" placeholder={placeholder} value={value} readOnly />
  ),
}))
vi.mock('../../primitives/Tooltip', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}))

afterEach(cleanup)

const REF: ChatRecordingRef = {
  clip: null,
  bundle: '.factory/attachments/c/recording-1.recording',
  streams: ['console'],
  ticked: [],
  source: { kind: 'overseer', path: '/', title: 'Home' },
}

const NOTE = {
  id: 'n',
  projectId: '',
  comment: '',
  targets: [{ kind: 'element', selector: '#a', outerHtml: '<a>Run</a>' }],
  source: { kind: 'overseer', path: '/', title: 'Home' },
} as AppNote

const sendButton = (view: ReturnType<typeof render>) =>
  view.getByLabelText('Send message') as HTMLButtonElement

describe('ChatInput with recordings waiting', () => {
  it('sends a recording on its own and clears it', async () => {
    const onSend = vi.fn(async () => true)
    const onChangeRecordings = vi.fn()
    const view = render(
      <ChatInput
        value=""
        onChange={vi.fn()}
        recordings={[REF]}
        onChangeRecordings={onChangeRecordings}
        onSend={onSend}
        clearOnSend
      />,
    )
    expect(sendButton(view).disabled).toBe(false)
    await act(async () => {
      fireEvent.click(sendButton(view))
    })
    expect(onSend).toHaveBeenCalledWith('', [], { reason: 'user', recordings: [REF] })
    expect(onChangeRecordings).toHaveBeenCalledWith([])
  })

  it('cannot send an empty message once the recording is gone', () => {
    const view = render(<ChatInput value="" onChange={vi.fn()} onSend={vi.fn()} />)
    expect(sendButton(view).disabled).toBe(true)
  })

  it('sends the recordings with notes, and takes off only those sent once the message is taken', async () => {
    const onSend = vi.fn(async () => true)
    const onChangeRecordings = vi.fn()
    const view = render(
      <ChatInput
        value="It broke"
        onChange={vi.fn()}
        appNotes={[NOTE]}
        onChangeAppNotes={vi.fn()}
        recordings={[REF]}
        onChangeRecordings={onChangeRecordings}
        onSend={onSend}
        clearOnSend
      />,
    )
    await act(async () => {
      fireEvent.click(sendButton(view))
    })
    expect(onSend).toHaveBeenCalledWith('It broke', [], {
      reason: 'user',
      appNotes: [NOTE],
      recordings: [REF],
    })
    expect(onChangeRecordings).toHaveBeenCalledWith([])
  })

  it('keeps the recordings of a message with notes that was not taken', async () => {
    const onChangeRecordings = vi.fn()
    const view = render(
      <ChatInput
        value="It broke"
        onChange={vi.fn()}
        appNotes={[NOTE]}
        onChangeAppNotes={vi.fn()}
        recordings={[REF]}
        onChangeRecordings={onChangeRecordings}
        onSend={async () => false}
        clearOnSend
      />,
    )
    await act(async () => {
      fireEvent.click(sendButton(view))
    })
    expect(onChangeRecordings).not.toHaveBeenCalled()
  })

  it('hides suggested replies while a recording waits', () => {
    const view = render(
      <ChatInput
        value=""
        onChange={vi.fn()}
        recordings={[REF]}
        suggestedActions={['Carry on']}
        onSend={vi.fn()}
      />,
    )
    expect(view.queryByText('Carry on')).toBeNull()
  })

  it('shows the recording and its Project control', () => {
    const view = render(
      <ChatInput
        value=""
        onChange={vi.fn()}
        recordings={[REF]}
        evidenceProjects={[{ id: 'ui', title: 'TheFactory UI' }]}
        onSend={vi.fn()}
      />,
    )
    expect(view.getByText('Recording · Overseer · Home')).toBeTruthy()
    expect(view.getByLabelText('Project the notes and recordings are about')).toBeTruthy()
  })
})
