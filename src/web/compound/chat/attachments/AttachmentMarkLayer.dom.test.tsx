import { useState } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import type { AppNote, AppPointingMode } from '../../../../headless/utils/appNotesTypes'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import AttachmentMarkLayer from './AttachmentMarkLayer'

const IMAGE = attachmentFileOf('.factory/attachments/d/0a1b2c-shot.png')!
const VIDEO = attachmentFileOf('.factory/attachments/d/0a1b31-run.mp4')!
const SHOWN = { drawnWidth: 200, drawnHeight: 100, naturalWidth: 400, naturalHeight: 200 }

const MEDIA = { url: 'blob:x', expiresAt: '2999-01-01T00:00:00.000Z' }

let changed: AppNote[] = []

function Harness({
  attachment = IMAGE,
  mode,
  timeSec,
  initial = [],
}: {
  attachment?: typeof IMAGE
  mode?: AppPointingMode
  timeSec?: number
  initial?: AppNote[]
}) {
  const [notes, setNotes] = useState<AppNote[]>(initial)
  const pointing = useAttachmentPointing({
    attachment,
    context: { type: 'GROUP', groupId: 'g' },
    projectId: '',
    notes,
    onChangeNotes: (next) => {
      changed = next
      setNotes(next)
    },
    pointing: true,
    fixedMedia: MEDIA,
    ...(timeSec !== undefined ? { initialPlace: { timeSec } } : {}),
  })
  return (
    <div>
      {mode ? (
        <button type="button" onClick={() => pointing.setMode(mode)}>
          switch
        </button>
      ) : null}
      <AttachmentMarkLayer
        pointing={pointing}
        shown={SHOWN}
        place={pointing.place}
        where="Image · 400 × 200"
      />
    </div>
  )
}

beforeEach(() => {
  changed = []
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 200,
    height: 100,
    right: 200,
    bottom: 100,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const dragAcross = (layer: Element, from: [number, number], to: [number, number]) => {
  fireEvent.pointerDown(layer, { button: 0, clientX: from[0], clientY: from[1], pointerId: 1 })
  fireEvent.pointerMove(layer, { clientX: to[0], clientY: to[1], pointerId: 1 })
  fireEvent.pointerUp(layer, { clientX: to[0], clientY: to[1], pointerId: 1 })
}

describe('AttachmentMarkLayer', () => {
  it('marks an area of an image by a drag, in the image’s pixels, with its note', () => {
    const { container } = render(<Harness />)
    dragAcross(container.querySelector('[data-mark-layer]')!, [10, 10], [60, 40])
    expect(screen.getByRole('dialog').textContent).toContain('Mark 1')
    fireEvent.change(screen.getByLabelText('Note for the agent (optional)'), {
      target: { value: 'Covers Pay' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(changed).toHaveLength(1)
    expect(changed[0]).toMatchObject({
      comment: 'Covers Pay',
      kind: 'mark',
      source: { kind: 'attachment', file: IMAGE.file, media: 'image' },
      targets: [
        { kind: 'area', rect: { x: 20, y: 20, width: 100, height: 60, space: 'media-px' } },
      ],
    })
  })

  it('takes no note from a press on an image in Mark, and the whole image in Capture', () => {
    const { container, rerender } = render(<Harness />)
    const layer = () => container.querySelector('[data-mark-layer]')!
    dragAcross(layer(), [10, 10], [11, 11])
    expect(screen.queryByRole('dialog')).toBeNull()
    rerender(<Harness mode="capture" />)
    fireEvent.click(screen.getByRole('button', { name: 'switch' }))
    dragAcross(layer(), [10, 10], [11, 11])
    expect(screen.getByRole('dialog').textContent).toContain('Capture 1')
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(changed[0]).toMatchObject({
      kind: 'capture',
      targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 400, height: 200 } }],
    })
  })

  it('takes the whole moment from a press on a paused video', () => {
    const { container } = render(<Harness attachment={VIDEO} timeSec={13.04} />)
    dragAcross(container.querySelector('[data-mark-layer]')!, [10, 10], [10, 10])
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(changed[0]).toMatchObject({ targets: [{ kind: 'moment', timeSec: 13 }] })
    expect(changed[0]!.targets[0]).not.toHaveProperty('rect')
  })

  it('draws the notes on it with their numbers, and cancels a note', () => {
    const note: AppNote = {
      id: 'n1',
      projectId: '',
      comment: 'x',
      targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 100, height: 100, space: 'media-px' } }],
      source: { kind: 'attachment', file: IMAGE.file, media: 'image' },
      kind: 'mark',
    }
    const { container } = render(<Harness initial={[note]} />)
    expect(container.querySelector('[data-note-mark="n1"]')?.textContent).toBe('1')
    dragAcross(container.querySelector('[data-mark-layer]')!, [10, 10], [60, 40])
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(changed).toEqual([])
  })

  it('lets the media be used in Browse', () => {
    const { container, rerender } = render(<Harness mode="browse" />)
    fireEvent.click(screen.getByRole('button', { name: 'switch' }))
    rerender(<Harness mode="browse" />)
    const layer = container.querySelector('[data-mark-layer]')!
    expect(layer.className).toContain('pointer-events-none')
    dragAcross(layer, [10, 10], [60, 40])
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
