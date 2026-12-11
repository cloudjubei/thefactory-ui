import { cleanup, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PAGE_BESIDE_CHAT_MIN_WIDTH_PX } from '../../../headless/utils/appNotesConstants'
import { pageCaptureOf } from '../../../headless/utils/testUtils/screenshotAnnotationFakes'
import PageBesideChat from './PageBesideChat'

const observed: { resize?: () => void } = {}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        observed.resize = callback
      }
      observe() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function at(width: number) {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width)
}

const mounts = { chat: vi.fn(), page: vi.fn() }

function Mounted({ name }: { name: 'chat' | 'page' }) {
  useEffect(() => mounts[name](), [])
  return <p>{name}</p>
}

const PAGE = <Mounted name="page" />
const CHAT = <Mounted name="chat" />
const BAR = <p>bar</p>

describe('PageBesideChat', () => {
  it('shows the chat alone with no page', () => {
    at(1200)
    render(<PageBesideChat chat={CHAT} bar={BAR} />)
    expect(screen.getByText('chat')).toBeTruthy()
    expect(screen.queryByText('page')).toBeNull()
    expect(screen.queryByText('bar')).toBeNull()
  })

  it('wide: the page takes the main area and the chat keeps a column, no phone bar', () => {
    at(PAGE_BESIDE_CHAT_MIN_WIDTH_PX)
    render(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} />)
    expect(screen.getByText('page')).toBeTruthy()
    expect(screen.getByText('chat').parentElement!.classList.contains('w-[460px]')).toBe(true)
    expect(screen.queryByText('bar')).toBeNull()
  })

  it('phone: the page covers the chat with the bar under it, until the chat is shown', () => {
    at(1200)
    const view = render(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} compact />)
    expect(screen.getByTestId('page-over-chat').classList.contains('invisible')).toBe(false)
    expect(screen.getByText('bar')).toBeTruthy()
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} compact chatShown />)
    expect(screen.getByTestId('page-over-chat')!.classList.contains('invisible')).toBe(true)
    expect(screen.getByTestId('page-over-chat').getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByText('page')).toBeTruthy()
  })

  it('is a phone below the threshold even when the host did not say compact', () => {
    at(PAGE_BESIDE_CHAT_MIN_WIDTH_PX - 1)
    render(<PageBesideChat page={PAGE} chat={CHAT} bar={BAR} />)
    expect(screen.getByTestId('page-over-chat')).toBeTruthy()
    expect(screen.getByText('bar')).toBeTruthy()
  })

  it('never mounts the chat or the page again as the page opens, the space narrows or the chat shows', () => {
    at(1200)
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
    at(1200)
    render(<PageBesideChat chat={CHAT} onNarrowChange={onNarrowChange} />)
    expect(onNarrowChange).toHaveBeenLastCalledWith(false)
    vi.restoreAllMocks()
    at(500)
    observed.resize?.()
    expect(onNarrowChange).toHaveBeenLastCalledWith(true)
    vi.restoreAllMocks()
    at(0)
    observed.resize?.()
    expect(onNarrowChange).toHaveBeenLastCalledWith(false)
  })

  it('draws Capture over the page only, wide and on a phone', () => {
    at(1200)
    const capture = pageCaptureOf({ error: 'Sharing was cancelled.' })
    const wide = render(<PageBesideChat page={<p>Page</p>} chat={<p>Chat</p>} capture={capture} />)
    const layer = wide.container.querySelector('[data-app-capture]')!
    expect(layer.parentElement!.textContent).toContain('Page')
    expect(layer.parentElement!.textContent).not.toContain('Chat')
    wide.unmount()
    const phone = render(
      <PageBesideChat
        page={<p>Page</p>}
        chat={<p>Chat</p>}
        capture={capture}
        compact
        bar={<p>Bar</p>}
      />,
    )
    expect(
      phone.container.querySelector('[data-app-capture]')!.parentElement!.textContent,
    ).not.toContain('Bar')
    phone.unmount()
    const none = render(<PageBesideChat chat={<p>Chat</p>} capture={capture} />)
    expect(none.container.querySelector('[data-app-capture]')).toBeNull()
  })

  it('full screen: the page takes the whole screen, the chat kept as it is underneath', () => {
    at(1200)
    mounts.chat.mockClear()
    mounts.page.mockClear()
    const view = render(<PageBesideChat page={PAGE} chat={CHAT} />)
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} fullScreen />)
    const page = screen.getByTestId('page-full-screen')
    expect(page.classList.contains('fixed')).toBe(true)
    expect(page.classList.contains('inset-0')).toBe(true)
    expect(screen.getByText('chat')).toBeTruthy()
    view.rerender(<PageBesideChat page={PAGE} chat={CHAT} />)
    expect(screen.queryByTestId('page-full-screen')).toBeNull()
    expect(mounts.chat).toHaveBeenCalledTimes(1)
    expect(mounts.page).toHaveBeenCalledTimes(1)
  })
})
