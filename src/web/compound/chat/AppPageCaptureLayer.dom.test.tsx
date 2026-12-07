import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pageCaptureOf } from '../../../headless/utils/testUtils/screenshotAnnotationFakes'
import AppPageCaptureLayer from './AppPageCaptureLayer'

const BOX = { width: 800, height: 600 }

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(BOX.width)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(BOX.height)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const frame = this.getAttribute('data-capture-frame') !== null
    const box = frame
      ? { left: 0, top: 75, width: 800, height: 450 }
      : { left: 0, top: 0, width: 800, height: 600 }
    return {
      ...box,
      x: box.left,
      y: box.top,
      right: box.left + box.width,
      bottom: box.top + box.height,
      toJSON: () => box,
    } as DOMRect
  })
  Object.assign(URL, { createObjectURL: () => 'blob:picture', revokeObjectURL: vi.fn() })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const PICTURE = { name: 'page.png', size: 3, blob: new Blob(['png']) }
const held = (overrides = {}) =>
  pageCaptureOf({
    phase: 'preview',
    picture: PICTURE,
    image: { width: 1600, height: 900 },
    ...overrides,
  })

function drag(from: [number, number], to: [number, number]) {
  const frame = screen.getByLabelText('Picture of the page')
  fireEvent.pointerDown(frame, { clientX: from[0], clientY: from[1], button: 0, pointerId: 1 })
  fireEvent.pointerMove(frame, { clientX: to[0], clientY: to[1], pointerId: 1 })
  fireEvent.pointerUp(frame, { clientX: to[0], clientY: to[1], pointerId: 1 })
}

describe('AppPageCaptureLayer', () => {
  it('leaves the page alone until the picture is held', () => {
    const idle = render(<AppPageCaptureLayer capture={pageCaptureOf()} />)
    expect(idle.container.firstChild).toBeNull()
    idle.unmount()
    const taking = render(<AppPageCaptureLayer capture={pageCaptureOf({ phase: 'capturing' })} />)
    expect(taking.container.firstChild).toBeNull()
  })

  it('freezes the picture over the page, whole and centred, with the crop hint', () => {
    render(<AppPageCaptureLayer capture={held()} />)
    const picture = screen.getByRole('img', { name: 'Picture of the page' })
    expect(picture.getAttribute('src')).toBe('blob:picture')
    const frame = screen.getByLabelText('Picture of the page')
    expect(frame.style.left).toBe('0px')
    expect(frame.style.top).toBe('75px')
    expect(frame.style.width).toBe('800px')
    expect(frame.style.height).toBe('450px')
    expect(screen.getByText('Drag across the picture to crop it')).toBeTruthy()
    expect(document.querySelector('[data-app-capture]')).toBeTruthy()
  })

  it('a drag crops in the picture’s shown points, then asks for the note first', () => {
    const capture = held()
    const view = render(<AppPageCaptureLayer capture={capture} />)
    drag([100, 175], [300, 275])
    expect(capture.onCrop).toHaveBeenCalledExactlyOnceWith(
      { x: 100, y: 100, width: 200, height: 100 },
      { width: 800, height: 450 },
    )
    view.rerender(
      <AppPageCaptureLayer
        capture={{ ...capture, crop: { x: 200, y: 200, width: 400, height: 200 } }}
      />,
    )
    const note = screen.getByRole('dialog', { name: 'Capture 3' })
    expect(note.textContent).toContain('Billing')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Bolder' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(capture.onAdd).toHaveBeenCalledExactlyOnceWith('Bolder')
    expect(screen.queryByRole('dialog')).toBeNull()
    const crop = screen.getByTestId('capture-crop')
    expect(crop.style.left).toBe('12.5%')
    expect(crop.style.width).toBe('25%')
  })

  it('a press is not a crop', () => {
    const capture = held()
    render(<AppPageCaptureLayer capture={capture} />)
    drag([100, 175], [102, 176])
    expect(capture.onCrop).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Cancel on the note keeps the picture for another crop', () => {
    const capture = held()
    render(<AppPageCaptureLayer capture={capture} />)
    drag([100, 175], [300, 275])
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(capture.onCancel).not.toHaveBeenCalled()
  })

  it('keeps the whole picture, or drops it with Cancel or Escape', () => {
    const capture = held()
    render(<AppPageCaptureLayer capture={capture} />)
    fireEvent.click(screen.getByRole('button', { name: 'Whole picture' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(capture.onCrop).not.toHaveBeenCalled()
    expect(capture.onAdd).toHaveBeenCalledExactlyOnceWith('')
    fireEvent.keyDown(screen.getByLabelText('Picture of the page'), { key: 'Escape' })
    expect(capture.onCancel).toHaveBeenCalledOnce()
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]!)
    expect(capture.onCancel).toHaveBeenCalledTimes(2)
  })

  it('says it is adding, and offers Try again when adding failed', () => {
    const view = render(<AppPageCaptureLayer capture={held({ phase: 'uploading' })} />)
    expect(screen.getByText('Adding…')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Whole picture' })).toBeNull()
    const failed = held({ phase: 'failed', error: 'Offline' })
    view.rerender(<AppPageCaptureLayer capture={failed} />)
    expect(screen.getByRole('alert').textContent).toBe('Offline')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(failed.onRetry).toHaveBeenCalledOnce()
  })

  it('says why no picture was taken, with Try again and Cancel', () => {
    const capture = pageCaptureOf({ error: 'Sharing was cancelled.' })
    render(<AppPageCaptureLayer capture={capture} />)
    expect(screen.getByRole('alert').textContent).toBe('Sharing was cancelled.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(capture.onRetry).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(capture.onCancel).toHaveBeenCalledOnce()
  })

  it('shows a picture held by its address as it is', () => {
    render(<AppPageCaptureLayer capture={held({ picture: { name: 'p', uri: 'file:///p.png' } })} />)
    expect(screen.getByRole('img').getAttribute('src')).toBe('file:///p.png')
  })
})
