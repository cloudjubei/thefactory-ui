import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import type { PdfFindMatch, PdfOutlineEntry } from '../../../../headless/utils/pdfDocumentTypes'
import AttachmentPagesBody from './AttachmentPagesBody'
import { attachmentScrolls, fakeAttachmentPointing } from './attachmentTestMocks'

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
  IconClose: () => null,
  IconDotsVertical: () => null,
  IconDownload: () => null,
  IconList: () => null,
  IconRotate: () => null,
  IconSearch: () => null,
  IconShare: () => null,
  IconZoomIn: () => null,
  IconZoomOut: () => null,
}))

afterEach(() => {
  cleanup()
  attachmentScrolls.length = 0
})

const FILE = '.factory/attachments/7f/0a1b2d-pricing-spec.pdf'
const PAGES = [
  { width: 612, height: 792 },
  { width: 612, height: 792 },
  { width: 612, height: 792 },
]
const pageOf = (page: number) => ({ uri: `https://files.test/x?page=${page}` })
const onPage = (id: string, page: number, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment: '',
  kind: 'mark',
  targets: [
    { kind: 'area', page, rect: { x: 10, y: 10, width: 50, height: 20, space: 'page-pt' } },
  ],
  ...(author ? { author } : {}),
})

function draw(overrides: Partial<Parameters<typeof AttachmentPagesBody>[0]> = {}) {
  const pointing = overrides.pointing ?? fakeAttachmentPointing(FILE)
  const view = render(
    <AttachmentPagesBody
      pointing={pointing}
      pages={PAGES}
      pageSourceOf={pageOf}
      drawn={[]}
      sidebarShown
      {...overrides}
    />,
  )
  return { view, pointing }
}

const MATCHES: PdfFindMatch[] = [
  { page: 2, index: 0, boxes: [{ x: 72, y: 100, width: 40, height: 12 }] },
  { page: 3, index: 0, boxes: [{ x: 72, y: 200, width: 40, height: 12 }] },
]
const OUTLINE: PdfOutlineEntry[] = [
  { title: 'Plans', level: 1, page: 1 },
  { title: 'Annual billing', level: 2, page: 2 },
  { title: 'Broken', level: 1, page: null },
]

function words(outline: PdfOutlineEntry[] = OUTLINE) {
  return {
    find: vi.fn(async (query: string) => (query.trim() ? MATCHES : [])),
    outline: vi.fn(async () => outline),
  }
}

async function settle() {
  await act(async () => {
    await Promise.resolve()
  })
}

describe('native AttachmentPagesBody', () => {
  it('draws each page from the backend’s picture of it; with no words to read, no Find or Outline', () => {
    const { view } = draw()
    const shown = [...view.container.querySelectorAll('img')].map((img) => img.getAttribute('src'))
    expect(shown.filter((src) => src?.endsWith('page=2'))).toHaveLength(2)
    expect(view.getAllByLabelText('Page 3')).toHaveLength(2)
    expect(view.queryByLabelText('Find in document')).toBeNull()
    expect(view.queryByText('Outline')).toBeNull()
    fireEvent.click(view.getByLabelText('PDF tools'))
    expect(view.queryByLabelText('Find in document')).toBeNull()
    expect(view.queryByLabelText('Outline')).toBeNull()
  })

  it('Find, from the tools menu: counts the matches, goes to the first, draws them and steps on with Enter', async () => {
    const document = words()
    const { view } = draw({ document })
    await settle()
    expect(view.queryByLabelText('Find in document')).toBeNull()
    fireEvent.click(view.getByLabelText('PDF tools'))
    fireEvent.click(view.getByLabelText('Find in document'))
    expect(view.queryByRole('menu')).toBeNull()
    const field = view.getByLabelText('Find in document', { selector: 'textarea' })
    fireEvent.change(field, { target: { value: 'annual' } })
    await settle()
    expect(document.find).toHaveBeenLastCalledWith('annual')
    expect(view.getByText('1 of 2')).toBeTruthy()
    expect(view.getAllByTestId('find-match')).toHaveLength(1)
    expect(view.getAllByTestId('find-match-current')).toHaveLength(1)
    const toFirst = attachmentScrolls.at(-1) as { y: number }
    expect(toFirst.y).toBeGreaterThan(0)
    field.focus()
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(view.getByText('2 of 2')).toBeTruthy()
    expect((attachmentScrolls.at(-1) as { y: number }).y).toBeGreaterThan(toFirst.y)
    expect(globalThis.document.activeElement).toBe(field)
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(view.getByText('1 of 2')).toBeTruthy()
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(view.getByText('2 of 2')).toBeTruthy()
    expect(globalThis.document.activeElement).toBe(field)
    fireEvent.click(view.getByLabelText('Next match'))
    expect(view.getByText('1 of 2')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Previous match'))
    expect(view.getByText('2 of 2')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Previous match'))
    expect(view.getByText('1 of 2')).toBeTruthy()
    fireEvent.change(field, { target: { value: 'nowhere' } })
    document.find.mockResolvedValueOnce([])
    fireEvent.change(field, { target: { value: 'nowhere at all' } })
    await settle()
    expect(view.getByText('No matches')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Next match'))
    expect(view.getByText('No matches')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Close find'))
    await settle()
    expect(view.queryByLabelText('Find in document', { selector: 'textarea' })).toBeNull()
    expect(view.queryAllByTestId('find-match')).toHaveLength(0)
  })

  it('starts with Find open on the words a showcase state gives', async () => {
    const document = words()
    const { view } = draw({ document, start: { find: 'annual' } })
    await settle()
    expect(document.find).toHaveBeenCalledWith('annual')
    expect(view.getByText('1 of 2')).toBeTruthy()
  })

  it('Outline: beside Pages when the PDF has one; an entry goes to its page', async () => {
    const { view } = draw({ document: words() })
    await settle()
    fireEvent.click(view.getByText('Outline'))
    fireEvent.click(view.getByLabelText('Annual billing'))
    expect((attachmentScrolls.at(-1) as { y: number }).y).toBeGreaterThan(0)
    expect(view.getByLabelText('Broken')).toHaveProperty('disabled', true)
    fireEvent.click(view.getByText('Pages'))
    expect(view.getAllByLabelText('Page 2')).toHaveLength(2)
    cleanup()
    const none = draw({ document: words([]) })
    await settle()
    expect(none.view.queryByText('Outline')).toBeNull()
    fireEvent.click(none.view.getByLabelText('PDF tools'))
    expect(none.view.queryByLabelText('Outline')).toBeNull()
  })

  it('Outline, from the tools menu: shows the sidebar on the Outline', async () => {
    const onShowSidebar = vi.fn()
    const { view } = draw({ document: words(), sidebarShown: false, onShowSidebar })
    await settle()
    expect(view.queryByLabelText('Annual billing')).toBeNull()
    fireEvent.click(view.getByLabelText('PDF tools'))
    fireEvent.click(view.getByLabelText('Outline'))
    expect(onShowSidebar).toHaveBeenCalledTimes(1)
    expect(view.queryByRole('menu')).toBeNull()
    view.rerender(
      <AttachmentPagesBody
        pointing={fakeAttachmentPointing(FILE)}
        pages={PAGES}
        pageSourceOf={pageOf}
        drawn={[]}
        sidebarShown
        document={words()}
        onShowSidebar={onShowSidebar}
      />,
    )
    await settle()
    expect(view.getByLabelText('Annual billing')).toBeTruthy()
  })

  it('starts on the Outline where a showcase state asks', async () => {
    const { view } = draw({ document: words(), start: { outline: true } })
    await settle()
    expect(view.getByLabelText('Annual billing')).toBeTruthy()
  })

  it('zooms a step at a time, and turns the pages a quarter', () => {
    const { view } = draw()
    expect(view.getByText('100%')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Zoom in'))
    expect(view.getByText('110%')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Zoom out'))
    fireEvent.click(view.getByLabelText('Zoom out'))
    expect(view.getByText('90%')).toBeTruthy()
    fireEvent.click(view.getByLabelText('PDF tools'))
    fireEvent.click(view.getByLabelText('Rotate'))
    expect(view.getByText('of 3')).toBeTruthy()
  })

  it('the page box goes to the page typed, kept within the document', () => {
    const { view } = draw()
    const box = view.getByLabelText('Page') as HTMLTextAreaElement
    expect(box.value).toBe('1')
    fireEvent.change(box, { target: { value: '9' } })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(attachmentScrolls.at(-1)).toEqual(expect.objectContaining({ animated: true }))
    expect((attachmentScrolls.at(-1) as { y: number }).y).toBeGreaterThan(0)
    expect(box.value).toBe('1')
  })

  it('the rest of the tools fit behind one button: Rotate, then Print or share and Download where the host can', () => {
    const download = vi.fn()
    const share = vi.fn()
    const { view } = draw({ onDownload: download, onShare: share })
    expect(view.queryByLabelText('Download')).toBeNull()
    fireEvent.click(view.getByLabelText('PDF tools'))
    const labels = [...view.getByRole('menu').querySelectorAll('button')].map((button) =>
      button.getAttribute('aria-label'),
    )
    expect(labels).toEqual(['Rotate', 'Print or share', 'Download'])
    fireEvent.click(view.getByLabelText('Download'))
    expect(download).toHaveBeenCalledTimes(1)
    expect(view.queryByRole('menu')).toBeNull()
    fireEvent.click(view.getByLabelText('PDF tools'))
    fireEvent.click(view.getByLabelText('Print or share'))
    expect(share).toHaveBeenCalledTimes(1)
    cleanup()
    const bare = draw({ start: { tools: true } })
    expect(bare.view.getByLabelText('Rotate')).toBeTruthy()
    expect(bare.view.queryByLabelText('Download')).toBeNull()
    expect(bare.view.queryByLabelText('Print or share')).toBeNull()
  })

  it('Pages: a thumbnail per page with its notes counted, and a tap goes there', () => {
    const { view } = draw({
      drawn: [
        { note: onPage('m', 2), badge: '1', agent: false },
        { note: onPage('a', 2, 'agent'), badge: '1', agent: true },
      ],
    })
    expect(view.getAllByLabelText('Page 1')).toHaveLength(2)
    fireEvent.click(view.getByLabelText('Page 2 · 2 notes'))
    expect((attachmentScrolls.at(-1) as { y: number }).y).toBeGreaterThan(0)
    cleanup()
    const hidden = draw({ sidebarShown: false })
    expect(hidden.view.queryByLabelText('Page 2 · 2 notes')).toBeNull()
  })

  it('a tick by the scrollbar shows its note, named by its badge', () => {
    const { view, pointing } = draw({
      drawn: [{ note: onPage('a', 3, 'agent'), badge: '1', agent: true }],
    })
    fireEvent.click(view.getByLabelText('Show agent note 1'))
    expect(pointing.showNote).toHaveBeenCalledWith('a')
  })

  it('Capture: a press on a page takes the whole page', () => {
    const pointing = fakeAttachmentPointing(FILE, { mode: 'capture' })
    const { view } = draw({ pointing })
    const surfaces = view.getAllByLabelText('Drag across an area')
    fireEvent.mouseDown(surfaces[1]!, { clientX: 20, clientY: 30 })
    fireEvent.mouseUp(surfaces[1]!, { clientX: 20, clientY: 30 })
    expect(pointing.startDraft).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'area', page: 2 }),
      'capture',
    )
  })

  it('tells the page in view as it opens', () => {
    const page = vi.fn()
    draw({ onPage: page })
    expect(page).toHaveBeenCalledWith(1)
  })
})
