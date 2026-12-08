import { act, cleanup, render } from '@testing-library/react'
import { forwardRef, useImperativeHandle, useRef, type ReactElement, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ListReveal } from '../../../headless/utils/listReorderTypes'

type Laid = (event: { nativeEvent: { layout: { height: number } } }) => void

const list = vi.hoisted(() => ({
  scrolls: [] as Array<{ offset: number; animated?: boolean }>,
  rowLayouts: new Map<string, Laid>(),
  beginDrag: undefined as (() => void) | undefined,
}))

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('react-native-gesture-handler', () => {
  const pan: Record<string, unknown> = {}
  for (const step of ['enabled', 'activateAfterLongPress', 'onStart', 'onUpdate', 'onFinalize'])
    pan[step] = () => pan
  return {
    Gesture: { Pan: () => pan },
    GestureDetector: ({ children }: { children: ReactNode }) => children,
  }
})
vi.mock('react-native-reanimated', () => {
  const FlatList = forwardRef(function FlatList(
    {
      data,
      renderItem,
      ListFooterComponent,
      onScrollBeginDrag,
    }: {
      data: unknown[]
      onScrollBeginDrag?: () => void
      renderItem: (info: { item: unknown; index: number }) => ReactElement
      ListFooterComponent?: ReactElement
    },
    ref,
  ) {
    list.beginDrag = onScrollBeginDrag
    useImperativeHandle(ref, () => ({
      scrollToOffset: (to: { offset: number; animated?: boolean }) => list.scrolls.push(to),
    }))
    return (
      <div>
        {data.map((item, index) => (
          <div key={index}>{renderItem({ item, index })}</div>
        ))}
        {ListFooterComponent}
      </div>
    )
  })
  const AnimatedView = ({ children, onLayout }: { children?: ReactNode; onLayout?: Laid }) => {
    const id = (children as ReactElement<{ 'data-id'?: string }> | undefined)?.props?.['data-id']
    if (id && onLayout) list.rowLayouts.set(id, onLayout)
    return <div>{children}</div>
  }
  return {
    default: { FlatList, View: AnimatedView },
    runOnJS: (fn: unknown) => fn,
    scrollTo: () => undefined,
    useAnimatedRef: () => useRef(null),
    useAnimatedScrollHandler: () => undefined,
    useAnimatedStyle: () => ({}),
    useFrameCallback: () => undefined,
    useSharedValue: <V,>(value: V) => useRef({ value }).current,
    withTiming: <V,>(value: V) => value,
  }
})

import DragReorderList from './DragReorderList'

afterEach(() => {
  cleanup()
  list.scrolls.length = 0
  list.rowLayouts.clear()
})

const Row = ({ id }: { id: string; 'data-id': string }) => <i>{id}</i>

const listOf = (ids: string[], reveal?: ListReveal) => (
  <DragReorderList
    data={ids}
    keyOf={(id) => id}
    renderItem={(id) => <Row data-id={id} id={id} />}
    enabled
    onMove={async () => undefined}
    ListFooterComponent={<span>footer</span>}
    {...(reveal ? { reveal } : {})}
  />
)

const layOut = (heights: Record<string, number>) =>
  act(() => {
    for (const [id, height] of Object.entries(heights))
      list.rowLayouts.get(id)?.({ nativeEvent: { layout: { height } } })
  })

describe('DragReorderList — reveal', () => {
  it('does not scroll on its own without a reveal', () => {
    render(listOf(['a', 'b', 'c']))
    layOut({ a: 50, b: 60, c: 70 })
    expect(list.scrolls).toEqual([])
  })

  it('scrolls the row a reveal names to the top, 8 below it', () => {
    const { rerender } = render(listOf(['a', 'b', 'c']))
    layOut({ a: 50, b: 60, c: 70 })
    rerender(listOf(['a', 'b', 'c'], { key: 1, row: 'c' }))
    expect(list.scrolls).toEqual([{ offset: 102, animated: true }])
  })

  it('scrolls again for a new key only, not for the same reveal given anew', () => {
    const { rerender } = render(listOf(['a', 'b', 'c']))
    layOut({ a: 50, b: 60, c: 70 })
    rerender(listOf(['a', 'b', 'c'], { key: 1, row: 'b' }))
    rerender(listOf(['a', 'b', 'c'], { key: 1, row: 'b' }))
    expect(list.scrolls).toHaveLength(1)
    rerender(listOf(['a', 'b', 'c'], { key: 2, row: 'b' }))
    expect(list.scrolls).toEqual([
      { offset: 42, animated: true },
      { offset: 42, animated: true },
    ])
  })

  it('scrolls to a point in the footer, below every row', () => {
    const { rerender } = render(listOf(['a', 'b', 'c']))
    layOut({ a: 50, b: 60, c: 70 })
    rerender(listOf(['a', 'b', 'c'], { key: 1, footerY: 20 }))
    expect(list.scrolls).toEqual([{ offset: 192, animated: true }])
  })

  it('follows the rows laying out after the reveal, until the named row has', () => {
    render(listOf(['a', 'b', 'c'], { key: 1, row: 'c' }))
    expect(list.scrolls.at(-1)).toEqual({ offset: 120, animated: true })
    layOut({ a: 50 })
    expect(list.scrolls.at(-1)).toEqual({ offset: 92, animated: true })
    layOut({ b: 60, c: 70 })
    expect(list.scrolls.at(-1)).toEqual({ offset: 102, animated: true })
    const count = list.scrolls.length
    layOut({ a: 80 })
    expect(list.scrolls).toHaveLength(count)
  })

  it('stops following a reveal once the person scrolls the list', () => {
    render(listOf(['a', 'b', 'c'], { key: 1, row: 'c' }))
    act(() => list.beginDrag?.())
    const count = list.scrolls.length
    layOut({ a: 50, b: 60, c: 70 })
    expect(list.scrolls).toHaveLength(count)
  })

  it('waits for a row the list does not show yet', () => {
    const { rerender } = render(listOf(['a', 'b'], { key: 1, row: 'c' }))
    expect(list.scrolls).toEqual([])
    rerender(listOf(['a', 'b', 'c'], { key: 1, row: 'c' }))
    layOut({ a: 50, b: 60, c: 70 })
    expect(list.scrolls.at(-1)).toEqual({ offset: 102, animated: true })
  })
})
