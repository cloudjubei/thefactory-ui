import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import AttachmentPointingBar from './AttachmentPointingBar'

afterEach(cleanup)

const PDF = attachmentFileOf('.factory/attachments/d/0a1b2d-pricing-spec.pdf')!
const MEDIA = { url: 'blob:pdf', expiresAt: '2999-01-01T00:00:00.000Z' }
const SOCKET = { on: () => () => {} }
const NOTES: never[] = []
const onChangeNotes = vi.fn()

function pointing() {
  return renderHook(() =>
    useAttachmentPointing({
      attachment: PDF,
      context: { type: 'GROUP', groupId: 'g' },
      projectId: '',
      notes: NOTES,
      onChangeNotes,
      pointing: true,
      fixedMedia: MEDIA,
      socket: SOCKET,
    }),
  ).result.current
}

describe('AttachmentPointingBar', () => {
  it('points at the file with its modes and Close, and no Options, which a file has none of', () => {
    const onClose = vi.fn()
    render(
      <AttachmentPointingBar pointing={pointing()} where="PDF · page 1 of 4" onClose={onClose} />,
    )
    expect(screen.getByText('Pointing at pricing-spec.pdf')).toBeTruthy()
    expect(screen.getByText('PDF · page 1 of 4')).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Mark' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Options' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Stop pointing and close the page' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('docks under the file on a phone with Chat · notes, which shows the chat', () => {
    const onShowChat = vi.fn()
    render(
      <AttachmentPointingBar
        pointing={pointing()}
        where="PDF · page 1 of 4"
        onClose={() => {}}
        compact
        noteCount={1}
        onShowChat={onShowChat}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Chat · 1 note/ }))
    expect(onShowChat).toHaveBeenCalled()
  })
})
