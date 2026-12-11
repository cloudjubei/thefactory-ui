import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { AppNoteRow } from '../../../headless/utils/appNotesTypes'
import AppNotePicture from './AppNotePicture'

afterEach(cleanup)

const ROW: AppNoteRow = {
  id: 'n',
  number: 1,
  label: 'Heading “North Star”',
  where: 'Pick · App',
  comment: '',
  agent: false,
  pictureText: 'North Star',
  pictureKind: 'element',
  pictureFit: 'readable',
  showable: true,
  screenshotFile: 'shot.png',
}

const FRAME: AppNoteRow = { ...ROW, where: 'Mark · 0:13', pictureKind: 'area', pictureFit: 'whole' }

function loaded(width: number, height: number, size?: 'row' | 'small', row: AppNoteRow = ROW) {
  const view = render(<AppNotePicture row={row} url="blob:shot" {...(size ? { size } : {})} />)
  const img = view.container.querySelector('img')!
  Object.defineProperty(img, 'naturalWidth', { value: width })
  Object.defineProperty(img, 'naturalHeight', { value: height })
  fireEvent.load(img)
  return img
}

describe('AppNotePicture', () => {
  it('fills the box anchored top-left before the picture’s size is known', () => {
    const view = render(<AppNotePicture row={ROW} url="blob:shot" />)
    const img = view.container.querySelector('img')!
    expect(img.className).toContain('object-cover')
    expect(img.className).toContain('object-left-top')
  })

  it('shows a tall, large picture’s top-left part at a readable scale', () => {
    const img = loaded(1600, 4000)
    expect(img.style.width).toBe('620px')
    expect(img.style.height).toBe('1550px')
    expect(img.style.left).toBe('0px')
    expect(img.style.top).toBe('0px')
  })

  it('covers the box with a small picture', () => {
    const img = loaded(120, 66)
    expect(parseFloat(img.style.width)).toBeCloseTo((120 * 42) / 66)
    expect(img.style.height).toBe('42px')
  })

  it('fits a picture of an attached file whole into the room inside the border, centred', () => {
    const img = loaded(720, 405, 'row', FRAME)
    expect(img.style.width).toBe('62px')
    expect(parseFloat(img.style.height)).toBeCloseTo((405 * 62) / 720)
    expect(img.style.left).toBe('0px')
    expect(parseFloat(img.style.top)).toBeCloseTo((42 - (405 * 62) / 720) / 2)
  })

  it('shows a picture of an attached file whole before its size is known', () => {
    const view = render(<AppNotePicture row={FRAME} url="blob:shot" />)
    const img = view.container.querySelector('img')!
    expect(img.className).toContain('object-contain')
    expect(img.className).not.toContain('object-left-top')
  })

  it('reads the small box’s size too', () => {
    const img = loaded(1600, 4000, 'small')
    expect(parseFloat(img.style.width)).toBeCloseTo(420)
  })

  it('forgets an old picture’s size when the picture changes', () => {
    const view = render(<AppNotePicture row={ROW} url="blob:one" />)
    const img = view.container.querySelector('img')!
    Object.defineProperty(img, 'naturalWidth', { value: 1600 })
    Object.defineProperty(img, 'naturalHeight', { value: 4000 })
    fireEvent.load(img)
    view.rerender(<AppNotePicture row={ROW} url="blob:two" />)
    expect(view.container.querySelector('img')!.style.width).toBe('')
  })

  it('shows the element’s words without a picture', () => {
    const view = render(<AppNotePicture row={ROW} />)
    expect(view.getByText('North Star')).toBeTruthy()
  })
})
