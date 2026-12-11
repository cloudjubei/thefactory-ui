import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import AttachmentPointingAwayBar from './AttachmentPointingAwayBar'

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

const FILE = attachmentFileOf('.factory/attachments/7f/0a1b31-signup-run.mp4')!

describe('native AttachmentPointingAwayBar', () => {
  it('names the file still pointed at, and Show file goes back to it', () => {
    const show = vi.fn()
    const view = render(<AttachmentPointingAwayBar away={{ attachment: FILE, onShowFile: show }} />)
    expect(view.getByText('Pointing at signup-run.mp4')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Show file'))
    expect(show).toHaveBeenCalledTimes(1)
  })
})
