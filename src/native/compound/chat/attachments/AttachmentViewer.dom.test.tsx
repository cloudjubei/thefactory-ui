import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useNotesPanel, type UseNotesPanel } from '../../../../headless/hooks/useNotesPanel'
import { notesPanelView } from '../../../../headless/utils/notesPanel'
import { NOTES_PANEL_START } from '../../../../headless/utils/notesPanelConstants'
import { PDF_VIEWER_TEXT } from '../../../../headless/utils/pdfDocumentConstants'
import type { AppNote, AppNoteRow } from '../../../../headless/utils/appNotesTypes'
import type { NotesPanelInput, NotesPanelState } from '../../../../headless/utils/notesPanelTypes'
import { DesignHostProvider } from '../../design/DesignHostContext'
import AttachmentViewer from './AttachmentViewer'
import { attachmentPanResponders, fakeAttachmentPointing } from './attachmentTestMocks'

vi.mock(
  'react-native',
  async () => (await import('./attachmentTestMocks')).attachmentReactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../icons', () => ({
  IconChevronLeft: () => null,
  IconChevronRight: () => null,
  IconList: () => null,
  IconClose: () => null,
  IconDotsVertical: () => null,
  IconDownload: () => null,
  IconRotate: () => null,
  IconShare: () => null,
  IconZoomIn: () => null,
  IconZoomOut: () => null,
  IconEye: () => null,
  IconListBullets: () => null,
  IconPin: () => null,
  IconPointer: () => null,
  IconSearch: () => null,
  IconSidebar: () => null,
  IconTarget: () => null,
}))
vi.mock('../../files/FileTypeIcon', () => ({ default: () => null }))
vi.mock('./AttachmentImageBody', () => ({ default: () => <div>image body</div> }))
vi.mock('../../../primitives/Spinner', () => ({ default: () => null }))
vi.mock('../../../primitives/Alert', () => ({
  default: ({ children }: { children: ReactNode }) => <div role="alert">{children}</div>,
}))
vi.mock('../../../primitives/Button', () => ({
  Button: ({
    children,
    onPress,
    accessibilityLabel,
    pressed,
  }: {
    children: ReactNode
    onPress: () => void
    accessibilityLabel?: string
    pressed?: boolean
  }) => (
    <button aria-label={accessibilityLabel} aria-pressed={pressed} onClick={onPress}>
      {children}
    </button>
  ),
}))
vi.mock('../NoteForAgentSheet', () => ({
  default: ({
    isOpen,
    title,
    onAdd,
  }: {
    isOpen: boolean
    title: string
    onAdd: (note: string) => void
  }) => (isOpen ? <button onClick={() => onAdd('Too red')}>{title}</button> : null),
}))

afterEach(() => {
  cleanup()
  attachmentPanResponders.length = 0
  vi.unstubAllGlobals()
})

const FILE = '.factory/attachments/7f/0a1b2c-checkout-error.png'
const CODE = '.factory/attachments/7f/0a1b2f-annual.ts'
const PDF = '.factory/attachments/7f/0a1b2d-pricing-spec.pdf'

function panel(
  state: NotesPanelState = NOTES_PANEL_START,
  rows: Parameters<typeof notesPanelView>[1] = { mine: [], agent: [], elsewhere: 0, phone: true },
): UseNotesPanel {
  return {
    view: notesPanelView(state, rows),
    reveal: vi.fn(),
    hide: vi.fn(),
    leave: vi.fn(),
    togglePin: vi.fn(),
    select: vi.fn(),
    openMessage: vi.fn(),
    showFile: vi.fn(),
  }
}

describe('native AttachmentViewer', () => {
  it('shows the file with Point at it and Close; the dock only while pointing', () => {
    const toggle = vi.fn()
    const close = vi.fn()
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(FILE)}
        panel={panel()}
        pointingOn={false}
        onTogglePointing={toggle}
        onClose={close}
      />,
    )
    expect(view.getByText('image body')).toBeTruthy()
    expect(view.getByText('checkout-error.png')).toBeTruthy()
    const point = view.getByLabelText('Point at checkout-error.png')
    expect(point.getAttribute('aria-pressed')).toBe('false')
    expect(view.queryByLabelText('Mark')).toBeNull()
    fireEvent.click(point)
    expect(toggle).toHaveBeenCalledTimes(1)
    fireEvent.click(view.getByLabelText('Close'))
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('pointing: the dock with the file’s modes, what is pointed at, and Chat · notes', () => {
    const pointing = fakeAttachmentPointing(FILE, { mode: 'mark' })
    const chat = vi.fn()
    const view = render(
      <AttachmentViewer
        pointing={pointing}
        panel={panel()}
        pointingOn
        onTogglePointing={vi.fn()}
        onClose={vi.fn()}
        onShowChat={chat}
        notes={[]}
      />,
    )
    expect(view.getByText('Pointing at checkout-error.png')).toBeTruthy()
    expect(view.getByText('Image')).toBeTruthy()
    expect(view.getByLabelText('Browse')).toBeTruthy()
    expect(view.getByLabelText('Mark').getAttribute('aria-pressed')).toBe('true')
    expect(view.getByLabelText('Capture')).toBeTruthy()
    expect(view.queryByLabelText('Pick')).toBeNull()
    fireEvent.click(view.getByLabelText('Capture'))
    expect(pointing.setMode).toHaveBeenCalledWith('capture')
    fireEvent.click(view.getByLabelText('Chat'))
    expect(chat).toHaveBeenCalledTimes(1)
  })

  it('stops pointing from the dock’s Close and keeps the file open', () => {
    const toggle = vi.fn()
    const close = vi.fn()
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(FILE, { mode: 'mark' })}
        panel={panel()}
        pointingOn
        onTogglePointing={toggle}
        onClose={close}
        notes={[]}
      />,
    )
    fireEvent.click(view.getByLabelText('Stop pointing and close the page'))
    expect(toggle).toHaveBeenCalledTimes(1)
    expect(close).not.toHaveBeenCalled()
  })

  it('has no Point at it where the host does not point', () => {
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(FILE)}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    expect(view.queryByLabelText('Point at checkout-error.png')).toBeNull()
  })

  it('a pick, mark or capture waits in the note box, and Add keeps it', () => {
    const pointing = fakeAttachmentPointing(FILE, {
      mode: 'mark',
      draft: {
        target: { kind: 'area', rect: { x: 1, y: 1, width: 5, height: 5, space: 'media-px' } },
        title: 'Mark 1',
      },
    })
    const view = render(
      <AttachmentViewer
        pointing={pointing}
        panel={panel()}
        pointingOn
        onTogglePointing={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    fireEvent.click(view.getByText('Mark 1'))
    expect(pointing.addNote).toHaveBeenCalledWith('Too red')
  })

  it('says what failed when the file cannot be read', () => {
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(FILE, { media: { status: 'failed', error: 'Gone' } })}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    expect(view.getByRole('alert').textContent).toBe('Could not read the file · Gone')
  })

  it('once an HTML file’s page left it: the caption, and Back to the file loads it again', () => {
    const reload = vi.fn()
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing('.factory/attachments/7f/0a-welcome-v2.html', {
          left: {
            address: 'acme.dev/signup',
            caption: 'Left the file · now acme.dev/signup',
            phoneCaption: 'Left the file · acme.dev/signup',
            where: 'Website · left welcome-v2.html',
            openHere: null,
            back: 'Back to the file',
          },
          title: 'Pointing at acme.dev/signup',
        })}
        panel={panel()}
        pointingOn
        onTogglePointing={vi.fn()}
        onClose={vi.fn()}
        html={{ reloadKey: 0, onFrameEvent: vi.fn(), reload }}
        renderHtml={() => <div>page</div>}
      />,
    )
    expect(view.getByText('Left the file · acme.dev/signup')).toBeTruthy()
    expect(view.getByText('Website · left welcome-v2.html')).toBeTruthy()
    expect(view.getByText('Pointing at acme.dev/signup')).toBeTruthy()
    fireEvent.click(view.getByText('Back to the file'))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('shows a sent message’s caption once, in its panel, not again over the file’s name', () => {
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(FILE)}
        panel={panel(
          {
            shown: 'revealed',
            focus: { kind: 'message', author: 'person', time: '10:42' },
            selectedNoteId: null,
          },
          { mine: [], agent: [], elsewhere: 0, phone: true },
        )}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    expect(view.getAllByText('Your message, 10:42')).toHaveLength(1)
  })

  it('reads a text file from its address and draws its lines', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('const a = 1\nconst b = 2\n', { status: 200 })),
    )
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(CODE)}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    await waitFor(() => expect(view.getByLabelText('2| const b = 2')).toBeTruthy())
    expect(view.queryByLabelText(/^3\|/)).toBeNull()
  })

  it('says the file could not be read when its text cannot be fetched, never spinning on', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('Network request failed')
      }),
    )
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(CODE)}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    await waitFor(() =>
      expect(view.getByRole('alert').textContent).toBe(
        'Could not read the file · Network request failed',
      ),
    )
  })

  it('never draws an error answer as the file’s lines', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"error":"Link expired"}', { status: 403 })),
    )
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(CODE)}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    await waitFor(() =>
      expect(view.getByRole('alert').textContent).toBe(
        'Could not read the file · The file could not be read.',
      ),
    )
    expect(view.queryByLabelText(/^1\|/)).toBeNull()
  })

  it('says the file’s size after its name once the backend gave it', () => {
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(PDF, {
          media: {
            status: 'ready',
            media: {
              url: 'https://files.test/x',
              expiresAt: '2999-01-01',
              size: 421_888,
              pages: [{ width: 612, height: 792 }],
            },
          },
        })}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    expect(view.getByText('· 412 KB')).toBeTruthy()
    cleanup()
    const loading = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(PDF, { media: { status: 'loading' } })}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
      />,
    )
    expect(loading.queryByText(/^· /)).toBeNull()
  })

  it('a PDF finds and shows its outline from the words the host read, the sidebar shown for it', async () => {
    const pdfWords = {
      find: vi.fn(async () => []),
      outline: vi.fn(async () => [{ title: 'Annual billing', level: 1, page: 1 }]),
    }
    const view = render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(PDF, {
          media: {
            status: 'ready',
            media: {
              url: 'https://files.test/x',
              expiresAt: '2999-01-01',
              pages: [{ width: 612, height: 792 }],
            },
          },
        })}
        panel={panel()}
        pointingOn={false}
        onClose={vi.fn()}
        initialSidebarShown={false}
        pdfWords={pdfWords}
      />,
    )
    await waitFor(() => expect(pdfWords.outline).toHaveBeenCalled())
    fireEvent.click(view.getByLabelText(PDF_VIEWER_TEXT.tools))
    fireEvent.click(view.getByLabelText(PDF_VIEWER_TEXT.outline))
    expect(view.getByLabelText('Annual billing')).toBeTruthy()
    fireEvent.click(view.getByLabelText(PDF_VIEWER_TEXT.tools))
    fireEvent.click(view.getByLabelText(PDF_VIEWER_TEXT.find))
    expect(view.getByLabelText(PDF_VIEWER_TEXT.closeFind)).toBeTruthy()
  })

  it('a PDF prints or shares and downloads through the host', () => {
    const shareFile = vi.fn(async () => {})
    const downloadFile = vi.fn(async () => {})
    const view = render(
      <DesignHostProvider value={{ shareFile, downloadFile }}>
        <AttachmentViewer
          pointing={fakeAttachmentPointing(PDF, {
            media: {
              status: 'ready',
              media: {
                url: 'https://files.test/x',
                expiresAt: '2999-01-01',
                pages: [{ width: 612, height: 792 }],
              },
            },
          })}
          panel={panel()}
          pointingOn={false}
          onClose={vi.fn()}
        />
      </DesignHostProvider>,
    )
    fireEvent.click(view.getByLabelText(PDF_VIEWER_TEXT.tools))
    fireEvent.click(view.getByLabelText('Print or share'))
    expect(shareFile).toHaveBeenCalledWith('https://files.test/x', 'pricing-spec.pdf')
    fireEvent.click(view.getByLabelText(PDF_VIEWER_TEXT.tools))
    fireEvent.click(view.getByLabelText('Download'))
    expect(downloadFile).toHaveBeenCalledWith('https://files.test/x', 'pricing-spec.pdf')
  })

  it('with the notes hidden, a tick by the scrollbar is the file’s: it shows its note', () => {
    const note: AppNote = {
      id: 'x',
      projectId: '',
      comment: '',
      targets: [{ kind: 'lines', startLine: 2, endLine: 2 }],
      source: { kind: 'attachment', file: CODE, media: 'document' },
    }
    const pointing = fakeAttachmentPointing(CODE, {
      notes: { mine: [], agent: [], drawn: [note], elsewhere: 0 },
    })
    const view = render(
      <AttachmentViewer
        pointing={pointing}
        panel={panel(NOTES_PANEL_START, {
          mine: [
            {
              id: 'x',
              number: 1,
              label: 'Line 2',
              where: 'Pick',
              comment: '',
              agent: false,
              pictureText: '',
              pictureKind: 'lines',
              pictureFit: 'whole',
              showable: true,
            },
          ],
          agent: [],
          elsewhere: 0,
          phone: true,
        })}
        pointingOn={false}
        onClose={vi.fn()}
        text={'const a = 1\nconst b = 2\n'}
      />,
    )
    fireEvent.click(view.getByLabelText('Show note 1'))
    expect(pointing.showNote).toHaveBeenCalledWith('x')
    expect(view.getByTestId('notes-tab-column').getAttribute('data-position')).toBeNull()
    const swipe = attachmentPanResponders.find(
      (config) => config.onMoveShouldSetPanResponderCapture,
    )!
    expect(swipe.onStartShouldSetPanResponder?.() ?? false).toBe(false)
  })

  it('selects in the notes panel the note shown just now, so its row names it', () => {
    const notes = panel()
    const props = { panel: notes, pointingOn: false, onClose: vi.fn() }
    const view = render(<AttachmentViewer pointing={fakeAttachmentPointing(FILE)} {...props} />)
    expect(notes.select).not.toHaveBeenCalled()
    view.rerender(
      <AttachmentViewer pointing={fakeAttachmentPointing(FILE, { flashNoteId: 'b' })} {...props} />,
    )
    expect(notes.select).toHaveBeenCalledWith('b')
  })

  it('a shared flag’s note is selected in the closed panel and still is once it opens', () => {
    const row = (id: string, number: number, agent: boolean): AppNoteRow => ({
      id,
      number,
      label: `Note ${id}`,
      where: 'Mark',
      comment: '',
      agent,
      pictureText: '',
      pictureKind: 'moment',
      pictureFit: 'whole',
      showable: true,
    })
    const input: NotesPanelInput = {
      mine: [row('a', 1, false), row('b', 2, false)],
      agent: [row('c', 1, true)],
      elsewhere: 0,
      phone: true,
    }
    function Harness({ flashNoteId }: { flashNoteId: string | null }) {
      const notes = useNotesPanel(input)
      return (
        <AttachmentViewer
          pointing={fakeAttachmentPointing(FILE, { flashNoteId })}
          panel={notes}
          pointingOn={false}
          onClose={vi.fn()}
        />
      )
    }
    const view = render(<Harness flashNoteId={null} />)
    view.rerender(<Harness flashNoteId="b" />)
    view.rerender(<Harness flashNoteId={null} />)
    expect(view.queryByLabelText('Note b')).toBeNull()
    fireEvent.click(view.getByLabelText('Show the notes (3)'))
    expect(view.getByLabelText('Note b').getAttribute('aria-pressed')).toBe('true')
    expect(view.getByLabelText('Note a').getAttribute('aria-pressed')).toBe('false')
    view.rerender(<Harness flashNoteId="c" />)
    expect(view.getByLabelText('Note c').getAttribute('aria-pressed')).toBe('true')
    expect(view.getByLabelText('Note b').getAttribute('aria-pressed')).toBe('false')
  })

  it('takes no edge swipe while a drag marks the file', () => {
    render(
      <AttachmentViewer
        pointing={fakeAttachmentPointing(FILE, { mode: 'mark' })}
        panel={panel(NOTES_PANEL_START, {
          mine: [
            {
              id: 'x',
              number: 1,
              label: 'Area',
              where: 'Mark',
              comment: '',
              agent: false,
              pictureText: '',
              pictureKind: 'area',
              pictureFit: 'whole',
              showable: true,
            },
          ],
          agent: [],
          elsewhere: 0,
          phone: true,
        })}
        pointingOn
        onTogglePointing={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    const swipe = attachmentPanResponders.find(
      (config) => config.onMoveShouldSetPanResponderCapture,
    )!
    expect(swipe.onMoveShouldSetPanResponderCapture!(null, { x0: 395, dx: -30, dy: 0 })).toBe(false)
  })
})
