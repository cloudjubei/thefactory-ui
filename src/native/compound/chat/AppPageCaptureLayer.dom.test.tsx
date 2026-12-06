import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pageCaptureOf } from '../../../headless/utils/testUtils/screenshotAnnotationFakes'
import AppPageCaptureLayer from './AppPageCaptureLayer'

const layout = vi.hoisted(() => ({ width: 400, height: 600 }))

vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: unknown) => styles, absoluteFill: {} },
  View: ({
    children,
    accessibilityLabel,
    accessibilityRole,
    testID,
    style,
    onLayout,
    onResponderGrant,
    onResponderMove,
    onResponderRelease,
  }: {
    children?: ReactNode
    accessibilityLabel?: string
    accessibilityRole?: string
    testID?: string
    style?: unknown
    onLayout?: (event: unknown) => void
    onResponderGrant?: (event: unknown) => void
    onResponderMove?: (event: unknown) => void
    onResponderRelease?: (event: unknown) => void
  }) => {
    const at = (event: React.MouseEvent) => ({
      nativeEvent: { locationX: event.clientX, locationY: event.clientY },
    })
    return (
      <div
        ref={(node) => {
          if (node && onLayout) onLayout({ nativeEvent: { layout } })
        }}
        aria-label={accessibilityLabel}
        role={accessibilityRole}
        data-testid={testID}
        data-style={JSON.stringify(style)}
        onMouseDown={(event) => onResponderGrant?.(at(event))}
        onMouseMove={(event) => onResponderMove?.(at(event))}
        onMouseUp={(event) => onResponderRelease?.(at(event))}
      >
        {children}
      </div>
    )
  },
  Text: ({ children, accessibilityRole }: { children?: ReactNode; accessibilityRole?: string }) => (
    <span role={accessibilityRole}>{children}</span>
  ),
  Image: ({
    source,
    accessibilityLabel,
  }: {
    source: { uri: string }
    accessibilityLabel?: string
  }) => <img src={source.uri} alt={accessibilityLabel} />,
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/Button', () => ({
  Button: ({ children, onPress }: { children: ReactNode; onPress: () => void }) => (
    <button onClick={onPress}>{children}</button>
  ),
}))
vi.mock('./NoteForAgentSheet', () => ({
  default: ({
    isOpen,
    title,
    where,
    onCancel,
    onAdd,
  }: {
    isOpen: boolean
    title: string
    where: string
    onCancel: () => void
    onAdd: (note: string) => void
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <span>{where}</span>
        <button onClick={onCancel}>Close note</button>
        <button onClick={() => onAdd('Bolder')}>Add to message</button>
      </div>
    ) : null,
}))

afterEach(cleanup)

const held = (overrides = {}) =>
  pageCaptureOf({
    phase: 'preview',
    picture: { name: 'page.png', uri: 'file:///page.png' },
    image: { width: 800, height: 600 },
    ...overrides,
  })

function drag(from: [number, number], to: [number, number]) {
  const frame = screen.getByLabelText('Picture of the page')
  fireEvent.mouseDown(frame, { clientX: from[0], clientY: from[1] })
  fireEvent.mouseMove(frame, { clientX: to[0], clientY: to[1] })
  fireEvent.mouseUp(frame, { clientX: to[0], clientY: to[1] })
}

describe('native AppPageCaptureLayer', () => {
  it('leaves the page alone until the picture is held', () => {
    expect(
      render(<AppPageCaptureLayer capture={pageCaptureOf()} />).container.firstChild,
    ).toBeNull()
    cleanup()
    expect(
      render(<AppPageCaptureLayer capture={pageCaptureOf({ phase: 'capturing' })} />).container
        .firstChild,
    ).toBeNull()
  })

  it('freezes the picture over the page, fitted, and a drag crops then asks for the note', () => {
    const capture = held()
    render(<AppPageCaptureLayer capture={capture} />)
    expect(screen.getByRole('img').getAttribute('src')).toBe('file:///page.png')
    const frame = screen.getByLabelText('Picture of the page')
    expect(JSON.parse(frame.getAttribute('data-style')!)).toMatchObject({
      left: 0,
      top: 150,
      width: 400,
      height: 300,
    })
    expect(screen.getByText('Drag across the picture to crop it')).toBeTruthy()
    drag([10, 20], [110, 70])
    expect(capture.onCrop).toHaveBeenCalledExactlyOnceWith(
      { x: 10, y: 20, width: 100, height: 50 },
      { width: 400, height: 300 },
    )
    expect(screen.getByRole('dialog', { name: 'Capture 3' }).textContent).toContain('Billing')
    fireEvent.click(screen.getByText('Add to message'))
    expect(capture.onAdd).toHaveBeenCalledExactlyOnceWith('Bolder')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a tap is not a crop, and closing the note keeps the picture', () => {
    const capture = held()
    render(<AppPageCaptureLayer capture={capture} />)
    drag([10, 20], [12, 21])
    expect(capture.onCrop).not.toHaveBeenCalled()
    drag([10, 20], [110, 70])
    fireEvent.click(screen.getByText('Close note'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(capture.onCancel).not.toHaveBeenCalled()
  })

  it('draws the crop kept, keeps the whole picture, or drops it', () => {
    const capture = held()
    const view = render(<AppPageCaptureLayer capture={capture} />)
    fireEvent.click(screen.getByText('Whole picture'))
    fireEvent.click(screen.getByText('Add to message'))
    expect(capture.onAdd).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByText('Cancel'))
    expect(capture.onCancel).toHaveBeenCalledOnce()
    view.rerender(
      <AppPageCaptureLayer
        capture={{ ...capture, crop: { x: 200, y: 150, width: 400, height: 300 } }}
      />,
    )
    expect(screen.queryByText('Whole picture')).toBeNull()
    expect(
      JSON.parse(screen.getByTestId('capture-crop').getAttribute('data-style')!),
    ).toMatchObject({
      left: '25%',
      top: '25%',
      width: '50%',
      height: '50%',
    })
  })

  it('says it is adding, and offers Try again when adding failed', () => {
    const view = render(<AppPageCaptureLayer capture={held({ phase: 'uploading' })} />)
    expect(screen.getByText('Adding…')).toBeTruthy()
    const failed = held({ phase: 'failed', error: 'Offline' })
    view.rerender(<AppPageCaptureLayer capture={failed} />)
    expect(screen.getByRole('alert').textContent).toBe('Offline')
    fireEvent.click(screen.getByText('Try again'))
    expect(failed.onRetry).toHaveBeenCalledOnce()
  })

  it('says why no picture was taken, with Try again and Cancel', () => {
    const capture = pageCaptureOf({ error: 'Update the app to capture.' })
    render(<AppPageCaptureLayer capture={capture} />)
    expect(screen.getByRole('alert').textContent).toBe('Update the app to capture.')
    fireEvent.click(screen.getByText('Try again'))
    fireEvent.click(screen.getByText('Cancel'))
    expect(capture.onRetry).toHaveBeenCalledOnce()
    expect(capture.onCancel).toHaveBeenCalledOnce()
  })
})
