import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import AttachmentImageBody from './AttachmentImageBody'

const IMAGE = attachmentFileOf('.factory/attachments/d/0a1b2c-checkout-error.png')!
const SERVED = 'http://h/media?file=checkout'
const MEDIA = { url: SERVED, expiresAt: '2999-01-01T00:00:00.000Z' }

const boxed = (id: string): AppNote => ({
  id,
  projectId: '',
  comment: id,
  kind: 'mark',
  targets: [{ kind: 'area', rect: { x: 100, y: 50, width: 200, height: 100, space: 'media-px' } }],
  source: { kind: 'attachment', file: IMAGE.file, media: 'image', title: IMAGE.title },
})

function Harness({ notes, onWhere }: { notes: AppNote[]; onWhere: () => void }) {
  const pointing = useAttachmentPointing({
    attachment: IMAGE,
    context: { type: 'GROUP', groupId: 'g' },
    projectId: '',
    notes,
    onChangeNotes: vi.fn(),
    pointing: false,
    fixedMedia: MEDIA,
  })
  return <AttachmentImageBody pointing={pointing} url={SERVED} where="Picture" onWhere={onWhere} />
}

class SizedResizeObserver {
  private readonly callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }
  observe() {
    this.callback(
      [{ contentRect: { width: 400, height: 400 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', SizedResizeObserver)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('web AttachmentImageBody', () => {
  it('stays hidden until the picture is measured, then fits it whole and tells its size', () => {
    const onWhere = vi.fn()
    const { container } = render(<Harness notes={[boxed('n')]} onWhere={onWhere} />)
    const image = container.querySelector('img')!
    expect(image.getAttribute('src')).toBe(SERVED)
    expect(image.getAttribute('alt')).toBe('checkout-error.png')
    expect(image.style.visibility).toBe('hidden')
    expect(container.querySelector('[data-note-mark]')).toBeNull()
    Object.defineProperty(image, 'naturalWidth', { value: 800, configurable: true })
    Object.defineProperty(image, 'naturalHeight', { value: 400, configurable: true })
    fireEvent.load(image)
    expect(onWhere).toHaveBeenCalledWith({ size: { width: 800, height: 400 } })
    const { left, top, width, height } = image.style
    expect({ left, top, width, height }).toEqual({
      left: '0px',
      top: '100px',
      width: '400px',
      height: '200px',
    })
    expect(container.querySelector('[data-note-mark="n"]')).toBeTruthy()
  })
})
