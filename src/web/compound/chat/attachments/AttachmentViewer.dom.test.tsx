import { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ATTACHED_HTML_LOCATION_TYPE } from 'thefactory-tools/constants'
import { getChatContextKey } from 'thefactory-tools/utils'
import { useAttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import type { AppNote, AppNoteSocket } from '../../../../headless/utils/appNotesTypes'
import { REMOTE_BROWSER_EVENT } from '../../../../headless/utils/remoteBrowserConstants'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import { sentNoteFileNotes, sentNoteOpening } from '../../../../headless/utils/sentNoteOpening'
import { PdfDocumentModel } from '../../../../headless/utils/PdfDocumentModel'
import type { PdfPagesLoader } from '../../files/pdfPageViewerTypes'
import AttachmentViewer, { type AttachmentViewerProps } from './AttachmentViewer'
import { useAttachedHtmlFrameHost } from '../../../../headless/hooks/useAttachedHtmlFrameHost'

const DIR = '.factory/attachments/d'
const CODE = attachmentFileOf(`${DIR}/0a1b2f-annual.ts`)!
const MD = attachmentFileOf(`${DIR}/0a1b2e-pricing-notes.md`)!
const PDF = attachmentFileOf(`${DIR}/0a1b2d-pricing-spec.pdf`)!
const HTML = attachmentFileOf(`${DIR}/0a1b30-landing-v2.html`)!
const VIDEO = attachmentFileOf(`${DIR}/0a1b31-signup-run.mp4`)!
const SERVED = 'http://h/media?file=landing'
const MEDIA = { url: SERVED, expiresAt: '2999-01-01T00:00:00.000Z' }
const CODE_TEXT = ['const a = 1', 'const b = 2', 'const c = 3'].join('\n')
const MD_TEXT = ['# Pricing', '', 'Annual plans.', '', '## Plans', '', '- Team'].join('\n')

let changed: AppNote[] = []

function Harness({
  attachment,
  text,
  extra = {},
  initial = [],
  socket,
  media = MEDIA,
}: {
  attachment: typeof CODE
  media?: typeof MEDIA & { size?: number }
  text?: string
  extra?: Partial<AttachmentViewerProps>
  initial?: AppNote[]
  socket?: AppNoteSocket
}) {
  const [notes, setNotes] = useState<AppNote[]>(initial)
  const [on, setOn] = useState(false)
  const [full, setFull] = useState(false)
  const html = useAttachedHtmlFrameHost()
  const pointing = useAttachmentPointing({
    attachment,
    context: { type: 'GROUP', groupId: 'g' },
    projectId: '',
    notes,
    onChangeNotes: (next) => {
      changed = next
      setNotes(next)
    },
    pointing: on,
    fixedMedia: media,
    ...(html.frame ? { frame: html.frame } : {}),
    ...(socket ? { socket } : {}),
  })
  return (
    <AttachmentViewer
      pointing={pointing}
      pointingOn={on}
      onPointAt={() => setOn(true)}
      fullScreen={full}
      onToggleFullScreen={() => setFull(!full)}
      onClose={vi.fn()}
      notes={notes}
      onChangeNotes={setNotes}
      htmlHost={html.host}
      {...(text !== undefined ? { text } : {})}
      {...extra}
    />
  )
}

class StillResizeObserver {
  observe() {}
  disconnect() {}
}

beforeEach(() => {
  changed = []
  vi.stubGlobal('ResizeObserver', StillResizeObserver)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AttachmentViewer', () => {
  it('has Point at it, Full screen ⇄ Beside the chat and Close, and pointing never moves it', () => {
    render(<Harness attachment={CODE} text={CODE_TEXT} />)
    const point = screen.getByRole('button', { name: 'Point at it' })
    expect(point.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }))
    expect(screen.getByRole('region', { name: 'annual.ts' }).dataset.attachmentViewer).toBe('full')
    fireEvent.click(point)
    expect(point.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('region', { name: 'annual.ts' }).dataset.attachmentViewer).toBe('full')
    fireEvent.click(screen.getByRole('button', { name: 'Beside the chat' }))
    expect(screen.getByRole('region', { name: 'annual.ts' }).dataset.attachmentViewer).toBe(
      'beside',
    )
  })

  it('says the file’s size after its name', () => {
    render(<Harness attachment={CODE} text={CODE_TEXT} media={{ ...MEDIA, size: 1024 }} />)
    expect(screen.getByText('· 1 KB')).toBeTruthy()
  })

  it('tells in a strip under the header what the agent does on the file while it acts', () => {
    const handlers: ((data: unknown) => void)[] = []
    const socket: AppNoteSocket = {
      on: <T,>(event: string, handler: (data: T) => void) => {
        if (event === REMOTE_BROWSER_EVENT.agentActivity)
          handlers.push(handler as (data: unknown) => void)
        return () => {}
      },
    }
    render(<Harness attachment={CODE} text={CODE_TEXT} socket={socket} />)
    expect(screen.queryByRole('status')).toBeNull()
    act(() => {
      for (const handler of handlers)
        handler({
          projectId: '',
          chatKey: getChatContextKey({ type: 'GROUP', groupId: 'g' }),
          activity: { file: CODE.file, action: 'marking', phase: 'start' },
        })
    })
    expect(screen.getByRole('status').textContent).toBe('Marking an area')
  })

  it('has no Point at it where the host points at nothing', () => {
    function Off() {
      const html = useAttachedHtmlFrameHost()
      const pointing = useAttachmentPointing({
        attachment: CODE,
        context: { type: 'GROUP', groupId: 'g' },
        projectId: '',
        notes: [],
        onChangeNotes: vi.fn(),
        pointing: false,
        fixedMedia: MEDIA,
      })
      return (
        <AttachmentViewer
          pointing={pointing}
          pointingOn={false}
          fullScreen
          onClose={vi.fn()}
          notes={[]}
          text={CODE_TEXT}
          htmlHost={html.host}
        />
      )
    }
    render(<Off />)
    expect(screen.queryByRole('button', { name: 'Point at it' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Full screen' })).toBeNull()
  })

  it('takes lines of code by their numbers once pointing, with the note beside them', () => {
    render(<Harness attachment={CODE} text={CODE_TEXT} />)
    fireEvent.click(screen.getByRole('button', { name: 'Point at it' }))
    fireEvent.click(screen.getByRole('button', { name: '2' }))
    fireEvent.click(screen.getByRole('button', { name: '3' }), { shiftKey: true })
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(changed.at(-1)).toMatchObject({
      kind: 'mark',
      source: { kind: 'attachment', file: CODE.file, media: 'document' },
      targets: [{ kind: 'lines', startLine: 2, endLine: 3, quote: 'const b = 2\nconst c = 3' }],
    })
  })

  it('shows a Markdown file as a document with its Outline, toggled from the header', () => {
    render(<Harness attachment={MD} text={MD_TEXT} />)
    const outline = screen.getByRole('navigation', { name: 'Outline' })
    expect(within(outline).getByRole('button', { name: 'Plans' })).toBeTruthy()
    const toggle = screen.getByRole('button', { name: 'Show or hide Outline' })
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(toggle)
    expect(screen.queryByRole('navigation', { name: 'Outline' })).toBeNull()
  })

  it('keeps the file’s notes behind the edge tab with the count', () => {
    const note: AppNote = {
      id: 'n',
      projectId: '',
      comment: 'Should be ten',
      targets: [{ kind: 'lines', startLine: 1, endLine: 1 }],
      source: { kind: 'attachment', file: CODE.file, media: 'document' },
      kind: 'mark',
    }
    render(<Harness attachment={CODE} text={CODE_TEXT} initial={[note]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show the notes (1)' }))
    expect(screen.getByRole('complementary', { name: 'Notes on this file' })).toBeTruthy()
    expect(screen.getByDisplayValue('Should be ten')).toBeTruthy()
  })

  it('selects in the notes panel each note a shared flag shows, so its row names it', () => {
    const moment = (id: string, timeSec: number, comment: string): AppNote => ({
      id,
      projectId: '',
      comment,
      targets: [{ kind: 'moment', timeSec }],
      source: { kind: 'attachment', file: VIDEO.file, media: 'video' },
      kind: 'mark',
    })
    render(
      <Harness
        attachment={VIDEO}
        initial={[moment('a', 13, 'Spinner'), moment('b', 13.4, 'Greyed out')]}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Show the notes (2)' }))
    const rowOf = (comment: string) => screen.getByDisplayValue(comment).closest('li')!
    const flag = screen.getByRole('button', { name: '2 notes at 0:13' })
    fireEvent.click(flag)
    expect(rowOf('Spinner').dataset.selected).toBe('true')
    fireEvent.click(flag)
    expect(rowOf('Spinner').dataset.selected).toBe('false')
    expect(rowOf('Greyed out').dataset.selected).toBe('true')
  })

  it('draws a PDF page by page with its strip and Pages sidebar', async () => {
    const page = {
      getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }),
      getTextContent: async () => ({
        items: [
          { str: 'Annual billing', transform: [1, 0, 0, 10, 50, 700], width: 80, height: 10 },
        ],
      }),
      getAnnotations: async () => [],
    }
    const source = {
      numPages: 2,
      getPage: async () => page,
      getOutline: async () => null,
      getDestination: async () => null,
      getPageIndex: async () => 0,
    }
    const renderPage = vi.fn(async () => {})
    const load: PdfPagesLoader = async () => ({
      model: new PdfDocumentModel(source),
      render: renderPage,
      destroy: () => {},
    })
    render(<Harness attachment={PDF} extra={{ loadPages: load }} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Page 2' })).toBeTruthy())
    expect(screen.getByText('of 2')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Pages' })).toBeTruthy()
    fireEvent.change(screen.getByRole('textbox', { name: 'Find in document' }), {
      target: { value: 'annual' },
    })
    await waitFor(() => expect(screen.getByText('1 of 2')).toBeTruthy())
    expect(renderPage).toHaveBeenCalled()
  })

  it('says an HTML file left the file once its page went elsewhere', () => {
    const { container } = render(<Harness attachment={HTML} />)
    const frame = container.querySelector('iframe')!
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts')
    const post = (url: string) =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            data: { type: ATTACHED_HTML_LOCATION_TYPE, payload: { url } },
            source: frame.contentWindow,
          }),
        )
      })
    post(SERVED)
    expect(screen.queryByText(/Left the file/)).toBeNull()
    post('https://acme.dev/signup')
    expect(screen.getByText('Left the file · now acme.dev/signup')).toBeTruthy()
  })

  it('drops messages that do not come from its frame', () => {
    render(<Harness attachment={HTML} />)
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: ATTACHED_HTML_LOCATION_TYPE, payload: { url: 'https://evil.dev' } },
        }),
      )
    })
    expect(screen.queryByText(/Left the file/)).toBeNull()
  })

  it('opens a sent note with only its message’s notes drawn, numbered as sent, that one flashing', () => {
    const moment = (id: string, timeSec: number, comment: string): AppNote => ({
      id,
      projectId: '',
      comment,
      targets: [{ kind: 'moment', timeSec }],
      source: { kind: 'attachment', file: VIDEO.file, media: 'video' },
      kind: 'mark',
    })
    const draft = moment('draft', 2, 'A draft')
    const message = {
      role: 'user',
      appNotes: [
        moment('one', 4, 'First'),
        moment('two', 9, 'Spinner'),
        moment('three', 13, 'Stuck'),
      ],
    }
    const opening = sentNoteOpening(message, 'three', '10:42')!
    function Opened() {
      const html = useAttachedHtmlFrameHost()
      const pointing = useAttachmentPointing({
        attachment: VIDEO,
        context: { type: 'GROUP', groupId: 'g' },
        projectId: '',
        notes: [draft],
        onChangeNotes: (next) => {
          changed = next
        },
        pointing: false,
        fixedMedia: MEDIA,
        initialPlace: { timeSec: 13 },
        messageNotes: sentNoteFileNotes(opening),
      })
      return (
        <AttachmentViewer
          pointing={pointing}
          pointingOn={false}
          fullScreen={false}
          onClose={vi.fn()}
          notes={[draft]}
          panelStart={opening.panel}
          panelNotes={opening.panelNotes}
          htmlHost={html.host}
        />
      )
    }
    render(<Opened />)
    expect(screen.queryByRole('button', { name: /^Note 1 at 0:02/ })).toBeNull()
    expect(screen.getByRole('button', { name: /^Note 1 at 0:04/ })).toBeTruthy()
    const flag = screen.getByRole('button', { name: /^Note 3 at 0:13/ })
    expect(flag.textContent).toBe('3')
    expect(flag.dataset.flashing).toBe('true')
    expect(screen.queryByDisplayValue('A draft')).toBeNull()
    expect(changed).toEqual([])
  })

  it('shows a PDF from the backend’s page pictures where the app gives no pdf.js', async () => {
    const PAGED = {
      ...MEDIA,
      pages: [
        { width: 612, height: 792 },
        { width: 612, height: 792 },
      ],
    }
    function Pictures({ media }: { media: typeof MEDIA }) {
      const html = useAttachedHtmlFrameHost()
      const pointing = useAttachmentPointing({
        attachment: PDF,
        context: { type: 'GROUP', groupId: 'g' },
        projectId: '',
        notes: [],
        onChangeNotes: vi.fn(),
        pointing: false,
        fixedMedia: media,
      })
      return (
        <AttachmentViewer
          pointing={pointing}
          pointingOn={false}
          fullScreen
          onClose={vi.fn()}
          notes={[]}
          htmlHost={html.host}
        />
      )
    }
    const { unmount } = render(<Pictures media={PAGED} />)
    await waitFor(() => expect(screen.getByText('of 2')).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Page 2' })).toBeTruthy()
    unmount()
    render(<Pictures media={MEDIA} />)
    expect(screen.getByRole('alert').textContent).toContain('The file could not be read.')
  })
})
