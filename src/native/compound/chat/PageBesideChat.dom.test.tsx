import { cleanup, render, screen } from '@testing-library/react'
import { useEffect, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PAGE_BESIDE_CHAT_MIN_WIDTH_PX } from '../../../headless/utils/appNotesConstants'
import { pageCaptureOf } from '../../../headless/utils/testUtils/screenshotAnnotationFakes'
import PageBesideChat from './PageBesideChat'

const layout = vi.hoisted(() => ({ width: 0, fire: [] as ((width: number) => void)[] }))
vi.mock('react-native', () => ({
  StyleSheet: {
    create: (styles: unknown) => styles,
    absoluteFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  },
  View: ({
    children,
    onLayout,
    testID,
    accessibilityElementsHidden,
  }: {
    children?: ReactNode
    onLayout?: (event: { nativeEvent: { layout: { width: number } } }) => void
    testID?: string
    accessibilityElementsHidden?: boolean
  }) => {
    useEffect(() => {
      if (!onLayout) return
      const fire = (width: number) => onLayout({ nativeEvent: { layout: { width } } })
      layout.fire.push(fire)
      fire(layout.width)
    }, [])
    return (
      <div data-testid={testID} aria-hidden={accessibilityElementsHidden || undefined}>
        {children}
      </div>
    )
  },
}))
vi.mock('./AppPageCaptureLayer', () => ({
  default: ({ capture }: { capture: { title: string } }) => (
    <p data-testid="capture-layer">{capture.title}</p>
  ),
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

afterEach(() => {
  cleanup()
  layout.fire = []
})

const mounts = { chat: vi.fn(), page: vi.fn() }

function Mounted({ name }: { name: 'chat' | 'page' }) {
  useEffect(() => mounts[name](), [])
  return <p>{name}</p>
}

const PAGE = <Mounted name="page" />
const CHAT = <Mounted name="chat" />
const BAR = <p>bar</p>

describe('native PageBesideChat', () => {
  it('shows the chat alone with no page', () => {
    layout.width = 1200
    render(<PageBesideChat chat={CHAT} bar={BAR} />)
    expect(screen.getByText('chat')).toBeTruthy()
    expect(screen.queryByText('page')).toBeNull()
    expect(screen.queryByText('bar')).toBeNull()
  })

  it('wide: side by side, with no phone bar; at the threshold still side by side', () => {
    layout.width = PAGE_BESIDE_CHAT_MIN_WIDTH_PX
    render(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} />)
    expect(screen.getByText('page')).toBeTruthy()
    expect(screen.getByText('chat')).toBeTruthy()
    expect(screen.queryByText('bar')).toBeNull()
    expect(screen.queryByTestId('page-over-chat')).toBeNull()
  })

  it('phone: the page covers the chat with the bar under it, kept loaded while the chat shows', () => {
    layout.width = 1200
    const view = render(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} compact />)
    expect(screen.getByTestId('page-over-chat').getAttribute('aria-hidden')).toBeNull()
    expect(screen.getByText('bar')).toBeTruthy()
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} compact chatShown />)
    expect(screen.getByTestId('page-over-chat').getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByText('page')).toBeTruthy()
  })

  it('is a phone below the threshold even when the host did not say compact', () => {
    layout.width = PAGE_BESIDE_CHAT_MIN_WIDTH_PX - 1
    render(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} />)
    expect(screen.getByTestId('page-over-chat')).toBeTruthy()
    expect(screen.getByText('bar')).toBeTruthy()
  })

  it('never mounts the chat or the page again as the page opens, narrows or the chat shows', () => {
    layout.width = 1200
    mounts.chat.mockClear()
    mounts.page.mockClear()
    const view = render(<PageBesideChat chat={CHAT} />)
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} />)
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} compact />)
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} compact chatShown />)
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} />)
    view.rerender(<PageBesideChat chat={CHAT} />)
    expect(mounts.chat).toHaveBeenCalledTimes(1)
    expect(mounts.page).toHaveBeenCalledTimes(1)
  })

  it('says when the space is too narrow for the page beside the chat, as it changes', () => {
    const onNarrowChange = vi.fn()
    layout.width = 1200
    render(<PageBesideChat chat={CHAT} onNarrowChange={onNarrowChange} />)
    expect(onNarrowChange).toHaveBeenLastCalledWith(false)
    layout.fire.forEach((fire) => fire(500))
    expect(onNarrowChange).toHaveBeenLastCalledWith(true)
    layout.fire.forEach((fire) => fire(0))
    expect(onNarrowChange).toHaveBeenLastCalledWith(false)
  })

  it('draws Capture over the page only, not the chat or the bar', () => {
    layout.width = 400
    render(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} compact capture={pageCaptureOf()} />)
    const pageBox = screen.getByTestId('capture-layer').parentElement!
    expect(pageBox.textContent).toContain('page')
    expect(pageBox.textContent).not.toContain('bar')
    expect(pageBox.textContent).not.toContain('chat')
    cleanup()
    render(<PageBesideChat chat={CHAT} capture={pageCaptureOf()} />)
    expect(screen.queryByTestId('capture-layer')).toBeNull()
  })
})
