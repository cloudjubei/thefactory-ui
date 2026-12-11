import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import AttachmentImageBody from './AttachmentImageBody'
import { ATTACHMENT_TEST_PICTURE, fakeAttachmentPointing } from './attachmentTestMocks'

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

const FILE = '.factory/attachments/7f/0a1b2c-checkout-error.png'
const NOTE: AppNote = {
  id: 'n',
  projectId: '',
  comment: '',
  targets: [{ kind: 'area', rect: { x: 100, y: 100, width: 300, height: 80, space: 'media-px' } }],
}

describe('native AttachmentImageBody', () => {
  it('draws the picture and tells its own size, for the where line', () => {
    const size = vi.fn()
    const view = render(
      <AttachmentImageBody
        pointing={fakeAttachmentPointing(FILE)}
        source={{ uri: 'https://files.test/x.png' }}
        drawn={[{ note: NOTE, badge: '1', agent: false }]}
        onNaturalSize={size}
      />,
    )
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(
      'https://files.test/x.png',
    )
    expect(size).toHaveBeenCalledWith(ATTACHMENT_TEST_PICTURE)
    expect(view.getByLabelText('1')).toBeTruthy()
  })

  it('Capture: a press takes the whole picture', () => {
    const pointing = fakeAttachmentPointing(FILE, { mode: 'capture' })
    const view = render(
      <AttachmentImageBody pointing={pointing} source={{ uri: 'x.png' }} drawn={[]} />,
    )
    const surface = view.getByLabelText('Drag across an area')
    fireEvent.mouseDown(surface, { clientX: 10, clientY: 10 })
    fireEvent.mouseUp(surface, { clientX: 10, clientY: 10 })
    expect(pointing.startDraft).toHaveBeenCalledWith(
      {
        kind: 'area',
        rect: { x: 0, y: 0, ...ATTACHMENT_TEST_PICTURE, space: 'media-px' },
      },
      'capture',
    )
  })

  it('Browse: no surface to drag on', () => {
    const view = render(
      <AttachmentImageBody
        pointing={fakeAttachmentPointing(FILE)}
        source={{ uri: 'x.png' }}
        drawn={[]}
      />,
    )
    expect(view.queryByLabelText('Drag across an area')).toBeNull()
  })
})
