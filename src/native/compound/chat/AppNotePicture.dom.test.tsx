import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNoteRow } from '../../../headless/utils/appNotesTypes'
import AppNotePicture from './AppNotePicture'

type Loaded = { nativeEvent: { source?: { width: number; height: number } } }
const images = vi.hoisted(
  () =>
    [] as {
      style: Record<string, unknown>
      onLoad?: (event: Loaded) => void
      resizeMode?: string
    }[],
)

vi.mock('react-native', async () => {
  const { appNoteReactNativeMock } = await import('./appNoteTestMocks')
  const Image = (props: {
    style: Record<string, unknown>
    onLoad?: (event: Loaded) => void
    resizeMode?: string
  }) => {
    images.push(props)
    return <img alt="" />
  }
  Image.getSize = (_uri: string, done: (width: number, height: number) => void) => done(1600, 4000)
  return { ...appNoteReactNativeMock, Image }
})
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

afterEach(() => {
  cleanup()
  images.length = 0
})

const ROW: AppNoteRow = {
  id: 'n',
  number: 1,
  label: 'Heading “North Star”',
  where: 'Pick · App',
  comment: '',
  agent: false,
  pictureText: 'North Star',
  pictureKind: 'element',
  showable: true,
  screenshotFile: 'shot.png',
}

const latest = () => images[images.length - 1]

describe('native AppNotePicture', () => {
  it('fills the box before the picture’s size is known', () => {
    render(<AppNotePicture row={ROW} source={{ uri: 'file:shot' }} />)
    expect(latest().style).toMatchObject({ width: '100%', height: '100%' })
  })

  it('shows a tall, large picture’s top-left part at a readable scale', () => {
    render(<AppNotePicture row={ROW} source={{ uri: 'file:shot' }} />)
    act(() => latest().onLoad?.({ nativeEvent: { source: { width: 1600, height: 4000 } } }))
    expect(latest().style).toMatchObject({
      position: 'absolute',
      left: 0,
      top: 0,
      width: 520,
      height: 1300,
    })
  })

  it('asks the picture’s size where the load does not tell it', () => {
    render(<AppNotePicture row={ROW} source={{ uri: 'file:shot' }} />)
    act(() => latest().onLoad?.({ nativeEvent: {} }))
    expect(latest().style).toMatchObject({ width: 520, height: 1300 })
  })

  it('forgets an old picture’s size when the picture changes', () => {
    const view = render(<AppNotePicture row={ROW} source={{ uri: 'file:one' }} />)
    act(() => latest().onLoad?.({ nativeEvent: { source: { width: 1600, height: 4000 } } }))
    view.rerender(<AppNotePicture row={ROW} source={{ uri: 'file:two' }} />)
    expect(latest().style).toMatchObject({ width: '100%', height: '100%' })
  })
})
