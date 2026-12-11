import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import AttachmentLinesBody from './AttachmentLinesBody'
import { fakeAttachmentPointing } from './attachmentTestMocks'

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

afterEach(cleanup)

const CODE = ['const a = 1', 'const b = 2', 'const c = 3', 'export { a, b, c }'].join('\n')
const CODE_FILE = '.factory/attachments/7f/0a-annual.ts'
const MD = [
  '# Pricing',
  '',
  'Annual is ten months.',
  '',
  '## Plans',
  '',
  '- Team',
  '- Business',
].join('\n')

describe('native AttachmentLinesBody', () => {
  it('a tap in Pick takes the line, with the lines as they read', () => {
    const pointing = fakeAttachmentPointing(CODE_FILE, { mode: 'pick' })
    const view = render(
      <AttachmentLinesBody pointing={pointing} text={CODE} drawn={[]} sidebarShown />,
    )
    fireEvent.click(view.getByLabelText('2| const b = 2'))
    expect(pointing.startDraft).toHaveBeenCalledWith({
      kind: 'lines',
      startLine: 2,
      endLine: 2,
      quote: 'const b = 2',
    })
  })

  it('holding a line keeps it as the first, and the next tap takes the lines to there', () => {
    const pointing = fakeAttachmentPointing(CODE_FILE, { mode: 'pick' })
    const view = render(
      <AttachmentLinesBody pointing={pointing} text={CODE} drawn={[]} sidebarShown />,
    )
    fireEvent.contextMenu(view.getByLabelText('3| const c = 3'))
    fireEvent.click(view.getByLabelText('1| const a = 1'))
    expect(pointing.startDraft).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'lines', startLine: 1, endLine: 3 }),
    )
  })

  it('Capture takes the lines in view; Browse takes nothing', () => {
    const capture = fakeAttachmentPointing(CODE_FILE, { mode: 'capture' })
    const view = render(
      <AttachmentLinesBody pointing={capture} text={CODE} drawn={[]} sidebarShown />,
    )
    fireEvent.click(view.getByLabelText('2| const b = 2'))
    expect(capture.startDraft).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'lines', startLine: 1, endLine: 4 }),
      'capture',
    )
    cleanup()
    const browse = fakeAttachmentPointing(CODE_FILE)
    const again = render(
      <AttachmentLinesBody pointing={browse} text={CODE} drawn={[]} sidebarShown />,
    )
    expect((again.getByLabelText('2| const b = 2') as HTMLButtonElement).disabled).toBe(true)
  })

  it('shows a note’s badge on its first line, and the agent’s as the agent’s', () => {
    const note: AppNote = {
      id: 'x',
      projectId: '',
      comment: '',
      targets: [{ kind: 'lines', startLine: 2, endLine: 3 }],
      author: 'agent',
    }
    const pointing = fakeAttachmentPointing(CODE_FILE)
    const view = render(
      <AttachmentLinesBody
        pointing={pointing}
        text={CODE}
        drawn={[{ note, badge: '1', agent: true }]}
        sidebarShown
      />,
    )
    fireEvent.click(view.getByLabelText('Agent note 1'))
    expect(pointing.onLinkNote).toHaveBeenCalledWith('x')
  })

  it('Markdown: blocks to pick, and the outline strip with each heading’s notes', () => {
    const pointing = fakeAttachmentPointing('.factory/attachments/7f/0a-notes.md', {
      mode: 'pick',
    })
    const note: AppNote = {
      id: 'm',
      projectId: '',
      comment: '',
      targets: [{ kind: 'lines', startLine: 7, endLine: 7 }],
    }
    const view = render(
      <AttachmentLinesBody
        pointing={pointing}
        text={MD}
        drawn={[{ note, badge: '1', agent: false }]}
        sidebarShown
      />,
    )
    expect(view.getByLabelText('Plans · 1 note')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Annual is ten months.'))
    expect(pointing.startDraft).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'lines', startLine: 3, endLine: 3 }),
    )
    fireEvent.click(view.getByLabelText('Plans · 1 note'))
    expect(pointing.setPlace).toHaveBeenCalledWith({ line: 5 })
  })

  it('numbers a file that ends in a line break as the backend does: no empty last line', () => {
    const pointing = fakeAttachmentPointing(CODE_FILE, { mode: 'capture' })
    const onWhere = vi.fn()
    const view = render(
      <AttachmentLinesBody
        pointing={pointing}
        text={`${CODE}\n`}
        drawn={[]}
        sidebarShown
        onWhere={onWhere}
      />,
    )
    expect(view.queryByLabelText(/^5\|/)).toBeNull()
    expect(onWhere).toHaveBeenLastCalledWith({ lines: { from: 1, to: 4, of: 4 } })
    fireEvent.click(view.getByLabelText('4| export { a, b, c }'))
    expect(pointing.startDraft).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'lines', startLine: 1, endLine: 4 }),
      'capture',
    )
  })

  it('reads Windows line breaks as one break each, as the backend does', () => {
    const pointing = fakeAttachmentPointing(CODE_FILE, { mode: 'pick' })
    const view = render(
      <AttachmentLinesBody
        pointing={pointing}
        text={'const a = 1\r\nconst b = 2\r\n'}
        drawn={[]}
        sidebarShown
      />,
    )
    expect(view.queryByLabelText(/^3\|/)).toBeNull()
    fireEvent.click(view.getByLabelText('2| const b = 2'))
    expect(pointing.startDraft).toHaveBeenCalledWith({
      kind: 'lines',
      startLine: 2,
      endLine: 2,
      quote: 'const b = 2',
    })
  })

  it('a tick by the scrollbar shows its note', () => {
    const note: AppNote = {
      id: 'x',
      projectId: '',
      comment: '',
      targets: [{ kind: 'lines', startLine: 3, endLine: 3 }],
    }
    const pointing = fakeAttachmentPointing(CODE_FILE)
    const view = render(
      <AttachmentLinesBody
        pointing={pointing}
        text={CODE}
        drawn={[{ note, badge: '1', agent: false }]}
        sidebarShown
      />,
    )
    fireEvent.click(view.getByLabelText('Show note 1'))
    expect(pointing.showNote).toHaveBeenCalledWith('x')
  })
})
