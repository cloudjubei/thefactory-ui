import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AttachmentPointingDock from './AttachmentPointingDock'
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
vi.mock('../../../icons', () => ({
  IconClose: () => null,
  IconListBullets: () => null,
  IconPointer: () => null,
  IconTarget: () => null,
}))

afterEach(cleanup)

describe('native AttachmentPointingDock', () => {
  it('names what is pointed at and where, with the file’s modes, Close and Chat · notes', () => {
    const pointing = fakeAttachmentPointing('.factory/attachments/7f/0a1b2f-annual.ts')
    const close = vi.fn()
    const chat = vi.fn()
    const view = render(
      <AttachmentPointingDock
        pointing={pointing}
        where="Code · lines 1–14 of 14"
        onClose={close}
        noteCount={2}
        onShowChat={chat}
      />,
    )
    expect(view.getByText('Pointing at annual.ts')).toBeTruthy()
    expect(view.getByText('Code · lines 1–14 of 14')).toBeTruthy()
    expect(view.getByLabelText('Pick')).toBeTruthy()
    expect(view.queryByLabelText('Mark')).toBeNull()
    fireEvent.click(view.getByLabelText('Capture'))
    expect(pointing.setMode).toHaveBeenCalledWith('capture')
    fireEvent.click(view.getByLabelText('Chat · 2 notes'))
    expect(chat).toHaveBeenCalledTimes(1)
    fireEvent.click(view.getByLabelText('Stop pointing and close the page'))
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('has no Chat where the host gives no way back to it', () => {
    const view = render(
      <AttachmentPointingDock
        pointing={fakeAttachmentPointing('.factory/attachments/7f/0a1b2f-annual.ts')}
        where="Code"
        onClose={vi.fn()}
      />,
    )
    expect(view.queryByLabelText('Chat')).toBeNull()
  })
})
