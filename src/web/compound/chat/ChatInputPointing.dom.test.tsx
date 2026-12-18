import type { ReactNode } from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppNote, AppPointing } from '../../../headless/utils/appNotesTypes'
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
  default: ({ placeholder }: { placeholder?: string }) => (
    <textarea aria-label="Message input" placeholder={placeholder} />
  ),
}))
vi.mock('../../primitives/Tooltip', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}))

afterEach(cleanup)

const NOTE: AppNote = {
  id: 'a',
  projectId: 'p',
  comment: '',
  targets: [{ kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' }],
  screenshotFile: '.factory/attachments/u.png',
}

const POINTING: AppPointing = {
  source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
  name: 'Acme app',
  mode: 'pick',
  onModeChange: () => {},
  options: { ...APP_POINTING_DEFAULT_OPTIONS, pictures: false },
  onOptionsChange: () => {},
  onClose: () => {},
}

describe('ChatInput pointing', () => {
  it('offers the + menu in place of the paperclip where the chat can point', () => {
    const point = vi.fn()
    const view = render(
      <ChatInput value="" onChange={() => {}} onSend={() => {}} onPointAtApp={point} />,
    )
    expect(view.queryByLabelText('Attach files')).toBeNull()
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.click(view.getByRole('menuitem', { name: /Point at the app/ }))
    expect(point).toHaveBeenCalledOnce()
  })

  it('says why a recording stopped above the recordings waiting, where no bar shows it', () => {
    const recording = {
      clip: null,
      bundle: '.factory/attachments/c/recording-1.recording',
      streams: ['pages' as const],
      ticked: [],
    }
    const view = render(
      <ChatInput
        value=""
        onChange={() => {}}
        onSend={() => {}}
        recordings={[recording]}
        recordingNotice="Stopped at 10:00, the longest a recording runs."
      />,
    )
    const notice = view.getByText('Stopped at 10:00, the longest a recording runs.')
    const rows = view.getByRole('list', { name: 'Recordings on this message' })
    expect(notice.compareDocumentPosition(rows) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps the paperclip where it cannot', () => {
    const view = render(<ChatInput value="" onChange={() => {}} onSend={() => {}} />)
    expect(view.getByLabelText('Attach files')).toBeTruthy()
    expect(view.queryByLabelText('Add')).toBeNull()
  })

  it('shows the bar above the composer and the note rows inside it, as the options say', () => {
    const show = vi.fn()
    const view = render(
      <ChatInput
        value=""
        onChange={() => {}}
        onSend={() => {}}
        appNotes={[NOTE]}
        pointing={POINTING}
        onShowNote={show}
        linkedNoteId="a"
        onLinkNote={() => {}}
      />,
    )
    expect(view.getByRole('region', { name: 'Pointing at Acme app' })).toBeTruthy()
    expect(view.getByText('1 note for the agent')).toBeTruthy()
    expect(view.container.querySelector('[data-picture]')).toBeNull()
    expect(view.getByRole('listitem').getAttribute('data-linked')).toBe('true')
    expect(view.getByLabelText('Message input').getAttribute('placeholder')).toBe(
      'Add a message (optional)…',
    )
    fireEvent.click(view.getByLabelText('Show it on the page'))
    expect(show).toHaveBeenCalledExactlyOnceWith('a')
  })

  it('asks which project from the + menu in a group chat', () => {
    const point = vi.fn()
    const view = render(
      <ChatInput
        value=""
        onChange={() => {}}
        onSend={() => {}}
        onPointAtApp={point}
        pointingProjects={[
          { id: 'ui', title: 'UI', hasApp: true },
          { id: 'web', title: 'Web', hasApp: true },
        ]}
        pointing={POINTING}
      />,
    )
    fireEvent.click(view.getByLabelText('Add'))
    fireEvent.click(view.getByRole('menuitem', { name: /Point at the app/ }))
    fireEvent.click(view.getByRole('menuitem', { name: 'Web app' }))
    expect(point).toHaveBeenCalledExactlyOnceWith('web')
  })

  it('offers Record on the composer’s bar while a website is open beside the chat, and why it stopped', () => {
    const onRecord = vi.fn()
    const website: AppPointing = {
      ...POINTING,
      source: { kind: 'website', url: 'https://acme.dev/' },
      name: 'Website',
      recording: { onRecord, notice: 'Stopped at 10:00, the longest a recording runs.' },
    }
    const view = render(
      <ChatInput value="" onChange={() => {}} onSend={() => {}} pointing={website} />,
    )
    fireEvent.click(view.getByTitle('Record this page'))
    expect(onRecord).toHaveBeenCalledOnce()
    expect(view.getByText('Stopped at 10:00, the longest a recording runs.')).toBeTruthy()
  })

  it('shows the agent’s page as a band above the pointing bar, or alone without one', () => {
    const band = <div data-testid="agent-band">Agent is using a page</div>
    const view = render(
      <ChatInput
        value=""
        onChange={() => {}}
        onSend={() => {}}
        pointing={POINTING}
        agentBand={band}
      />,
    )
    const shown = view.getByTestId('agent-band')
    const bar = view.container.querySelector('[data-app-pointing]')
    expect(bar).toBeTruthy()
    expect(shown.compareDocumentPosition(bar!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    view.unmount()
    const alone = render(
      <ChatInput value="" onChange={() => {}} onSend={() => {}} agentBand={band} />,
    )
    expect(alone.getByTestId('agent-band')).toBeTruthy()
    expect(alone.container.querySelector('[data-app-pointing]')).toBeNull()
  })
})
