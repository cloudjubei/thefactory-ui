import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachmentTileOf } from '../../../../headless/utils/attachmentTile'
import AttachmentTile from './AttachmentTile'
import { ATTACHMENT_CALLOUT_EDGE_PX } from './attachmentTileConstants'

afterEach(cleanup)

const PATH = '.factory/attachments/d/0a1b2c-checkout-error.png'

describe('AttachmentTile', () => {
  it('shows the file small with its name, and opens full screen on a press', () => {
    const onFullScreen = vi.fn()
    render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: false })}
        pictureUrl="blob:pic"
        onFullScreen={onFullScreen}
        calloutOpen
      />,
    )
    expect(screen.getAllByText('checkout-error.png').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'checkout-error.png full screen' })[0]!)
    expect(onFullScreen).toHaveBeenCalled()
  })

  it('offers Point at it before Full screen in its callout, and points at the file', () => {
    const onPointAt = vi.fn()
    const tile = attachmentTileOf(PATH, { pointing: true, removable: false })
    render(
      <AttachmentTile tile={tile} pointing={{ onPointAt }} onFullScreen={vi.fn()} calloutOpen />,
    )
    const callout = screen.getByRole('tooltip')
    const buttons = [...callout.querySelectorAll('button')].map((button) =>
      button.getAttribute('aria-label'),
    )
    expect(buttons).toEqual(['Point at checkout-error.png', 'checkout-error.png full screen'])
    fireEvent.click(screen.getByRole('button', { name: 'Point at checkout-error.png' }))
    expect(onPointAt).toHaveBeenCalledWith(tile.attachment)
  })

  it('has no Point at it with pointing off, and Remove where the host lets it go', () => {
    const onRemove = vi.fn()
    render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: true })}
        onFullScreen={vi.fn()}
        onRemove={onRemove}
        calloutOpen
      />,
    )
    expect(screen.queryByRole('button', { name: /^Point at/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Remove checkout-error.png' }))
    expect(onRemove).toHaveBeenCalled()
  })

  it('keeps its open callout within the window, near either edge', () => {
    const box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    vi.stubGlobal('innerWidth', 1024)
    const draw = (left: number) => {
      box.mockReturnValue({ left, right: left + 288, top: 0, bottom: 0 } as DOMRect)
      render(
        <AttachmentTile
          tile={attachmentTileOf(PATH, { pointing: false, removable: false })}
          onFullScreen={vi.fn()}
          calloutOpen
        />,
      )
      const shift = screen.getByRole('tooltip').style.translate
      cleanup()
      return shift
    }
    expect(draw(-150)).toBe(`${150 + ATTACHMENT_CALLOUT_EDGE_PX}px`)
    expect(draw(900)).toBe(`${1024 - 1188 - ATTACHMENT_CALLOUT_EDGE_PX}px`)
    expect(draw(300)).toBe('')
    box.mockRestore()
    vi.unstubAllGlobals()
  })

  it('carries the host’s button in its corner and a warning under its name', () => {
    const { container } = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: false })}
        onFullScreen={vi.fn()}
        corner={<button type="button">Attach</button>}
        warning="Not cited in the message"
      />,
    )
    expect(screen.getByRole('button', { name: 'Attach' })).toBeTruthy()
    expect(screen.getByText('Not cited in the message')).toBeTruthy()
    const tile = container.querySelector('[data-attachment-tile]')!
    expect(tile.className).toContain('status-stuck-soft-fg')
  })
})
