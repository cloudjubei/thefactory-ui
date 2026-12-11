import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AttachmentPointedMedia from './AttachmentPointedMedia'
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

const PDF = '.factory/attachments/7f/0a1b2d-pricing-spec.pdf'
const SHOWN = { drawnWidth: 306, drawnHeight: 396, naturalWidth: 612, naturalHeight: 792 }

describe('native AttachmentPointedMedia', () => {
  it('Mark: a drag makes a note on this page, in its own points', () => {
    const pointing = fakeAttachmentPointing(PDF, { mode: 'mark' })
    const view = render(
      <AttachmentPointedMedia
        pointing={pointing}
        drawn={[]}
        shown={SHOWN}
        place={{ page: 2 }}
        wholeOnPress={false}
      >
        <div>page 2</div>
      </AttachmentPointedMedia>,
    )
    expect(view.getByText('page 2')).toBeTruthy()
    const surface = view.getByLabelText('Drag across an area')
    fireEvent.mouseDown(surface, { clientX: 10, clientY: 20 })
    fireEvent.mouseMove(surface, { clientX: 60, clientY: 40 })
    fireEvent.mouseUp(surface, { clientX: 60, clientY: 40 })
    expect(pointing.startDraft).toHaveBeenCalledWith(
      {
        kind: 'area',
        page: 2,
        rect: { x: 20, y: 40, width: 100, height: 40, space: 'page-pt' },
      },
      undefined,
    )
  })

  it('a press takes the whole page only where the mode takes it', () => {
    const pointing = fakeAttachmentPointing(PDF, { mode: 'capture' })
    const view = render(
      <AttachmentPointedMedia
        pointing={pointing}
        drawn={[]}
        shown={SHOWN}
        place={{ page: 3 }}
        wholeOnPress
      >
        <div />
      </AttachmentPointedMedia>,
    )
    const surface = view.getByLabelText('Drag across an area')
    fireEvent.mouseDown(surface, { clientX: 10, clientY: 20 })
    fireEvent.mouseUp(surface, { clientX: 10, clientY: 20 })
    expect(pointing.startDraft).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'area', page: 3 }),
      'capture',
    )
  })

  it('draws the note waiting in the note box over the media', () => {
    const pointing = fakeAttachmentPointing(PDF, {
      mode: 'mark',
      draft: {
        target: {
          kind: 'area',
          page: 1,
          rect: { x: 20, y: 40, width: 100, height: 40, space: 'page-pt' },
        },
        title: 'Mark 1',
      },
    })
    const view = render(
      <AttachmentPointedMedia
        pointing={pointing}
        drawn={[]}
        shown={SHOWN}
        place={{ page: 1 }}
        wholeOnPress={false}
      >
        <div />
      </AttachmentPointedMedia>,
    )
    expect(view.getByTestId('attachment-draft-box')).toBeTruthy()
  })
})
