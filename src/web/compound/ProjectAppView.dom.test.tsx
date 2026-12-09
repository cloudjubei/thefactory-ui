import { createRef } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProjectAppView, { type ProjectAppViewHandle } from './ProjectAppView'
import {
  APP_PAGE_RELOCATE_SETTLE_MS,
  APP_POINTING_DEFAULT_OPTIONS,
} from '../../headless/utils/appNotesConstants'
import type { AppNote, AppPagePointing } from '../../headless/utils/appNotesTypes'

const transport = vi.hoisted(() => ({
  handlers: new Set<(data: unknown) => void>(),
  post: vi.fn(),
}))
vi.mock('../../headless/api/ApiContext', () => ({
  useOptionalApi: () => ({
    ws: {
      on: (_topic: string, handler: (data: unknown) => void) => {
        transport.handlers.add(handler)
        return () => transport.handlers.delete(handler)
      },
    },
  }),
}))
vi.mock('../../headless/api/generated/client.gen', () => ({ client: { post: transport.post } }))

const resizes = vi.hoisted(() => ({ fire: [] as (() => void)[] }))
vi.stubGlobal(
  'ResizeObserver',
  class {
    constructor(callback: () => void) {
      resizes.fire.push(callback)
    }
    observe() {}
    disconnect() {}
  },
)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
  transport.handlers.clear()
  resizes.fire = []
})

describe('ProjectAppView captureHtml', () => {
  it('accepts only the mounted frame and expected origin, without dispatching responses as app requests', async () => {
    const ref = createRef<ProjectAppViewHandle>()
    const handler = vi.fn()
    const { container } = render(
      <ProjectAppView ref={ref} url="https://app.test/view" onBridgeMessage={handler} />,
    )
    const frame = container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    const capture = ref.current!.captureHtml()
    const request = post.mock.calls[0][0]
    expect(post.mock.calls[0][1]).toBe('https://app.test')
    const data = {
      overseerBridgeResponse: true,
      id: request.id,
      ok: true,
      result: { html: '<html>my current view</html>' },
    }
    const settled = vi.fn()
    void capture.then(settled)
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', { data, source: window, origin: 'https://app.test' }),
      )
      window.dispatchEvent(
        new MessageEvent('message', {
          data,
          source: frame.contentWindow,
          origin: 'https://other.test',
        }),
      )
    })
    expect(settled).not.toHaveBeenCalled()
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data,
          source: frame.contentWindow,
          origin: 'https://app.test',
        }),
      )
      await capture
    })
    expect(settled).toHaveBeenCalledWith('<html>my current view</html>')
    expect(handler).not.toHaveBeenCalled()
  })

  it('rejects when unavailable and cancels pending work on project remount', async () => {
    const ref = createRef<ProjectAppViewHandle>()
    const { rerender } = render(<ProjectAppView ref={ref} url={undefined} />)
    await expect(ref.current!.captureHtml()).rejects.toThrow('No App view')
    rerender(<ProjectAppView ref={ref} url="https://app.test/view" />)
    const result = expect(ref.current!.captureHtml()).rejects.toThrow('closed or navigated')
    rerender(<ProjectAppView ref={ref} url="https://app.test/view" remountKey={1} />)
    await result
  })
})

function mountFrame(container: HTMLElement) {
  const frame = container.querySelector('iframe')!
  const post = vi.spyOn(frame.contentWindow!, 'postMessage')
  const captureIds = () =>
    post.mock.calls
      .map(([message]) => message as { type?: string; id?: string })
      .filter((message) => message.type === 'overseer:capture-html')
      .map((message) => message.id!)
  const respond = async (id: string, html: string) => {
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { overseerBridgeResponse: true, id, ok: true, result: { html } },
          source: frame.contentWindow,
          origin: 'https://app.test',
        }),
      )
    })
  }
  return { frame, captureIds, respond }
}

describe('ProjectAppView capture cancellation on navigation', () => {
  it('rejects a pending capture on frame load, ignores its late response, and captures again after the load', async () => {
    const ref = createRef<ProjectAppViewHandle>()
    const handler = vi.fn()
    const { container } = render(
      <ProjectAppView ref={ref} url="https://app.test/view" onBridgeMessage={handler} />,
    )
    const { frame, captureIds, respond } = mountFrame(container)
    const first = ref.current!.captureHtml()
    const cancelled = expect(first).rejects.toThrow('closed or navigated')
    fireEvent.load(frame)
    await cancelled
    const second = ref.current!.captureHtml()
    const [firstId, secondId] = captureIds()
    expect(secondId).not.toBe(firstId)
    const settled = vi.fn()
    void second.then(settled, settled)
    await respond(firstId, '<html>before navigation</html>')
    expect(settled).not.toHaveBeenCalled()
    expect(handler).not.toHaveBeenCalled()
    await respond(secondId, '<html>after navigation</html>')
    await expect(second).resolves.toBe('<html>after navigation</html>')
    expect(handler).not.toHaveBeenCalled()
  })

  it('answers a live capture interrupted by a frame load with a safe error, then serves the next request', async () => {
    const { container } = render(
      <ProjectAppView url="https://app.test/view?viewToken=secret" projectId="p" />,
    )
    const { frame, captureIds, respond } = mountFrame(container)
    expect(transport.handlers.size).toBe(1)
    act(() => {
      for (const handler of transport.handlers) handler({ projectId: 'p', requestId: 'r1' })
    })
    await act(async () => {
      fireEvent.load(frame)
    })
    expect(transport.post).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        url: '/api/v1/projects/p/view/captures/r1',
        body: { error: expect.stringContaining('could not capture') },
      }),
    )
    expect(JSON.stringify(transport.post.mock.calls)).not.toContain('secret')
    act(() => {
      for (const handler of transport.handlers) handler({ projectId: 'p', requestId: 'r2' })
    })
    const [firstId, secondId] = captureIds()
    expect(secondId).not.toBe(firstId)
    await respond(firstId, '<html>before navigation</html>')
    expect(transport.post).toHaveBeenCalledTimes(1)
    await respond(secondId, '<html>after navigation</html>')
    expect(transport.post).toHaveBeenCalledTimes(2)
    expect(transport.post).toHaveBeenLastCalledWith(
      expect.objectContaining({
        url: '/api/v1/projects/p/view/captures/r2',
        body: { html: '<html>after navigation</html>' },
      }),
    )
  })
})

function pagePointing(overrides: Partial<AppPagePointing> = {}): AppPagePointing {
  return {
    mode: 'pick',
    options: APP_POINTING_DEFAULT_OPTIONS,
    notes: [],
    onAddNote: vi.fn(),
    onLinkNote: vi.fn(),
    ...overrides,
  }
}

function pickFrom(frame: HTMLIFrameElement, payload: unknown) {
  return act(async () => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'overseer:pick.selected', payload },
        source: frame.contentWindow,
        origin: 'https://app.test',
      }),
    )
  })
}

describe('ProjectAppView pointing from outside', () => {
  it('has no tools of its own and turns the app picker on only in Pick', () => {
    const { container, rerender } = render(
      <ProjectAppView url="https://app.test/view" pointing={pagePointing({ mode: 'browse' })} />,
    )
    const frame = container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    expect(container.querySelector('[role="status"]')).toBeNull()
    expect(container.querySelector('button')).toBeNull()
    rerender(<ProjectAppView url="https://app.test/view" pointing={pagePointing()} />)
    expect(post).toHaveBeenLastCalledWith(
      { type: 'overseer:pick.set', payload: { active: true } },
      'https://app.test',
    )
  })

  it('asks for the note first, then adds the pick through the host', async () => {
    const pointing = pagePointing()
    const { container } = render(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    const frame = container.querySelector('iframe')!
    await pickFrom(frame, {
      selector: '#upgrade',
      outerHtml: '<button id="upgrade">Upgrade</button>',
      rect: { x: 10, y: 20, width: 100, height: 30 },
    })
    expect(screen.getByText('Pick 1')).toBeTruthy()
    expect(screen.getByText('“Upgrade” button')).toBeTruthy()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Bigger' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(pointing.onAddNote).toHaveBeenCalledExactlyOnceWith(
      {
        kind: 'element',
        selector: '#upgrade',
        outerHtml: '<button id="upgrade">Upgrade</button>',
        rect: { x: 10, y: 20, width: 100, height: 30, space: 'app-viewport' },
      },
      'Bigger',
      undefined,
    )
    expect(screen.queryByText('Pick 1')).toBeNull()
  })

  it('drops the waiting note on Cancel and when the mode changes', async () => {
    const pointing = pagePointing()
    const { container, rerender } = render(
      <ProjectAppView url="https://app.test/view" pointing={pointing} />,
    )
    const frame = container.querySelector('iframe')!
    await pickFrom(frame, { selector: '#a', outerHtml: '<p>A</p>' })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText('Pick 1')).toBeNull()
    await pickFrom(frame, { selector: '#a', outerHtml: '<p>A</p>' })
    rerender(
      <ProjectAppView url="https://app.test/view" pointing={{ ...pointing, mode: 'browse' }} />,
    )
    expect(screen.queryByText('Pick 1')).toBeNull()
    expect(pointing.onAddNote).not.toHaveBeenCalled()
  })

  it('marks an area by dragging across the page', () => {
    const pointing = pagePointing({ mode: 'mark' })
    render(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    const surface = screen.getByLabelText('Drag across an area')
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 50, 600, 400))
    Object.assign(surface, { setPointerCapture: () => {} })
    fireEvent.pointerDown(surface, { clientX: 120, clientY: 70, button: 0, pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 320, clientY: 170, pointerId: 1 })
    fireEvent.pointerUp(surface, { clientX: 320, clientY: 170, pointerId: 1 })
    expect(screen.getByText('Mark 1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(pointing.onAddNote).toHaveBeenCalledExactlyOnceWith(
      { kind: 'area', rect: { x: 20, y: 20, width: 200, height: 100, space: 'app-viewport' } },
      '',
      undefined,
    )
  })

  it('takes a short press in Mark for nothing', () => {
    const pointing = pagePointing({ mode: 'mark' })
    render(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    const surface = screen.getByLabelText('Drag across an area')
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 600, 400))
    Object.assign(surface, { setPointerCapture: () => {} })
    fireEvent.pointerDown(surface, { clientX: 10, clientY: 10, button: 0, pointerId: 1 })
    fireEvent.pointerUp(surface, { clientX: 12, clientY: 12, pointerId: 1 })
    expect(screen.queryByText('Mark 1')).toBeNull()
  })

  it('numbers the notes made on the app, the agent’s apart, and numbers the next pick after them', async () => {
    const rect = { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' as const }
    const notes: AppNote[] = [
      { id: 'a', projectId: 'p', comment: '', targets: [{ kind: 'area', rect }] },
      {
        id: 'w',
        projectId: 'p',
        comment: '',
        targets: [{ kind: 'area', rect }],
        source: { kind: 'website', url: 'https://acme.dev/' },
      },
      { id: 'g', projectId: 'p', comment: '', author: 'agent', targets: [{ kind: 'area', rect }] },
    ]
    const { container } = render(
      <ProjectAppView url="https://app.test/view" pointing={pagePointing({ notes })} />,
    )
    expect([...container.querySelectorAll('[data-note-mark]')].map((n) => n.textContent)).toEqual([
      '1',
      'A1',
    ])
    await pickFrom(container.querySelector('iframe')!, { selector: '#a', outerHtml: '<p>A</p>' })
    expect(screen.getByText('Pick 3')).toBeTruthy()
  })

  it('keeps its numbers off the page while Capture takes and crops its picture', () => {
    const rect = { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' as const }
    const notes: AppNote[] = [
      { id: 'a', projectId: 'p', comment: '', targets: [{ kind: 'area', rect }] },
    ]
    const { container } = render(
      <ProjectAppView
        url="https://app.test/view"
        pointing={pagePointing({ notes, mode: 'capture' })}
      />,
    )
    expect(container.querySelectorAll('[data-note-mark]')).toHaveLength(0)
    expect(screen.queryByLabelText('Drag across an area')).toBeNull()
  })

  it('turns the picker on again after each note, and after a note given up, to keep picking', async () => {
    const pointing = pagePointing()
    const { container } = render(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    const frame = container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    const armed = () =>
      post.mock.calls.filter(
        ([message]) =>
          (message as { type?: string }).type === 'overseer:pick.set' &&
          (message as { payload: { active: boolean } }).payload.active,
      ).length
    await pickFrom(frame, { selector: '#a', outerHtml: '<p>A</p>' })
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(armed()).toBe(1)
    await pickFrom(frame, { selector: '#a', outerHtml: '<p>A</p>' })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(armed()).toBe(2)
  })

  it('leaves the picker off after a note when Keep picking is off', async () => {
    const pointing = pagePointing({
      options: { ...APP_POINTING_DEFAULT_OPTIONS, keepPicking: false },
    })
    const { container } = render(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    const frame = container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    await pickFrom(frame, { selector: '#a', outerHtml: '<p>A</p>' })
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(
      post.mock.calls.some(
        ([message]) => (message as { type?: string }).type === 'overseer:pick.set',
      ),
    ).toBe(false)
  })
})

function locateAsked(post: { mock: { calls: unknown[][] } }) {
  return post.mock.calls
    .map(([message]) => message as { type?: string; id?: string; payload?: unknown })
    .filter((message) => message.type === 'overseer:locate')
}

function answerLocate(frame: HTMLIFrameElement, id: string, result: unknown) {
  return act(async () => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { overseerBridgeResponse: true, id, ok: true, result },
        source: frame.contentWindow,
        origin: 'https://app.test',
      }),
    )
  })
}

describe('ProjectAppView keeps notes on what they point at', () => {
  const rect = { x: 10, y: 10, width: 40, height: 20, space: 'app-viewport' as const }
  const notes: AppNote[] = [
    {
      id: 'n1',
      projectId: 'p',
      comment: '',
      targets: [{ kind: 'element', selector: '#save', outerHtml: '<button>Save</button>', rect }],
    },
  ]
  const badgeLeft = (container: HTMLElement) =>
    (container.querySelector('[data-note-mark="n1"] span') as HTMLElement).style.left

  function mountPointing(pageUrl: string, pointing: AppPagePointing) {
    const view = render(<ProjectAppView url={pageUrl} />)
    const frame = view.container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    view.rerender(<ProjectAppView url={pageUrl} pointing={pointing} />)
    return { ...view, frame, post }
  }

  it('asks the app where each picked thing sits, and again once a resize settles', async () => {
    vi.useFakeTimers()
    const { container, frame, post } = mountPointing(
      'https://app.test/view',
      pagePointing({ mode: 'browse', notes }),
    )
    const first = locateAsked(post)
    expect(first.map((message) => message.payload)).toEqual([{ selectors: ['#save'] }])
    await answerLocate(frame, first[0]!.id!, {
      title: 'Acme',
      path: '/view',
      rects: [{ x: 300, y: 10, width: 40, height: 20 }],
    })
    expect(badgeLeft(container)).toBe(`${300 - 4 + 48 - 11}px`)
    act(() => resizes.fire.forEach((fire) => fire()))
    expect(locateAsked(post)).toHaveLength(1)
    await act(async () => vi.advanceTimersByTime(APP_PAGE_RELOCATE_SETTLE_MS))
    const again = locateAsked(post)
    expect(again).toHaveLength(2)
    await answerLocate(frame, again[1]!.id!, {
      title: 'Acme',
      path: '/view',
      rects: [{ x: 120, y: 10, width: 40, height: 20 }],
    })
    expect(badgeLeft(container)).toBe(`${120 - 4 + 48 - 11}px`)
  })

  it('asks again when the app loads a page', () => {
    const { frame, post } = mountPointing('https://app.test/view', pagePointing({ notes }))
    fireEvent.load(frame)
    expect(locateAsked(post)).toHaveLength(2)
  })

  it('names the page a new note is on as the app says it is', async () => {
    const pointing = pagePointing()
    const { frame, post } = mountPointing('https://app.test/app/index.html', pointing)
    await pickFrom(frame, { selector: '#a', outerHtml: '<p>A</p>' })
    const asked = locateAsked(post)
    await answerLocate(frame, asked.at(-1)!.id!, {
      title: 'Acme',
      path: '/app/invoices',
      rects: [],
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(pointing.onAddNote).toHaveBeenCalledWith(expect.anything(), '', { title: 'Invoices' })
  })
})

describe('ProjectAppView while Overseer records', () => {
  it('tells the App page the clip runs, and keeps the entries it sends in the recording', async () => {
    const { projectAppRecordRelay } = await import('../../headless/api/ProjectAppRecordRelay')
    const handler = vi.fn()
    const { container } = render(
      <ProjectAppView url="https://app.test/view" onBridgeMessage={handler} />,
    )
    const frame = container.querySelector('iframe')!
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')
    const pushed: unknown[] = []
    const stops = projectAppRecordRelay.sources().map((source) =>
      source.start({
        now: () => 1_000,
        push: (_stream, at, entry) => pushed.push({ at, entry }),
      }),
    )
    try {
      expect(post).toHaveBeenCalledWith(
        { type: 'overseer:record.start', payload: { startedAt: 1_000 } },
        'https://app.test',
      )
      await act(async () => {
        window.dispatchEvent(
          new MessageEvent('message', {
            data: {
              type: 'overseer:record.entries',
              payload: { stream: 'errors', entries: [{ t: 250, message: 'boom', kind: 'error' }] },
            },
            source: frame.contentWindow,
            origin: 'https://app.test',
          }),
        )
      })
      expect(pushed).toEqual([{ at: 1_250, entry: { message: 'boom', kind: 'error' } }])
      expect(handler).not.toHaveBeenCalled()
    } finally {
      stops.forEach((stop) => stop())
    }
    expect(post).toHaveBeenLastCalledWith({ type: 'overseer:record.stop' }, 'https://app.test')
  })
})
