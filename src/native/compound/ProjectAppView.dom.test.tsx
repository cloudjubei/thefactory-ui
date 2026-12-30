import { createRef, useImperativeHandle } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProjectAppView, { type ProjectAppViewHandle } from './ProjectAppView'
import {
  APP_PAGE_RELOCATE_SETTLE_MS,
  APP_POINTING_DEFAULT_OPTIONS,
} from '../../headless/utils/appNotesConstants'
import type { AppNote, AppPagePointing } from '../../headless/utils/appNotesTypes'

const native = vi.hoisted(() => ({
  inject: vi.fn<(script: string) => void>(),
  loadStart: undefined as undefined | (() => void),
  loadEnd: undefined as undefined | (() => void),
  message: undefined as
    | undefined
    | ((event: { nativeEvent: { data: string; url?: string } }) => void),
  layouts: [] as (() => void)[],
}))
// Keep NativeWind's native runtime out of jsdom while exercising the real theme hook.
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: unknown) => styles },
  View: ({
    children,
    accessibilityLabel,
    onResponderGrant,
    onResponderMove,
    onResponderRelease,
    onLayout,
  }: {
    children?: React.ReactNode
    accessibilityLabel?: string
    onLayout?: () => void
    onResponderGrant?: (event: unknown) => void
    onResponderMove?: (event: unknown) => void
    onResponderRelease?: (event: unknown) => void
  }) => {
    if (onLayout) native.layouts.push(onLayout)
    const at = (event: React.MouseEvent) => ({
      nativeEvent: { locationX: event.clientX, locationY: event.clientY },
    })
    return (
      <div
        aria-label={accessibilityLabel}
        onMouseDown={(event) => onResponderGrant?.(at(event))}
        onMouseMove={(event) => onResponderMove?.(at(event))}
        onMouseUp={(event) => onResponderRelease?.(at(event))}
      >
        {children}
      </div>
    )
  },
  Text: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  Pressable: ({
    children,
    onPress,
    accessibilityLabel,
  }: {
    children: React.ReactNode
    onPress: () => void
    accessibilityLabel?: string
  }) => (
    <button aria-label={accessibilityLabel} onClick={onPress}>
      {children}
    </button>
  ),
}))
vi.mock('./chat/NoteForAgentSheet', () => ({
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
      <div>
        <span>{title}</span>
        <span>{where}</span>
        <button onClick={onCancel}>Cancel</button>
        <button onClick={() => onAdd('')}>Add</button>
      </div>
    ) : null,
}))
vi.mock('react-native-webview', () => ({
  WebView: ({
    ref,
    onMessage,
    onLoadStart,
    onLoadEnd,
  }: {
    ref: React.Ref<unknown>
    onMessage: typeof native.message
    onLoadStart: () => void
    onLoadEnd: () => void
  }) => {
    useImperativeHandle(ref, () => ({ injectJavaScript: native.inject }), [])
    native.message = (event) =>
      onMessage!({ nativeEvent: { url: 'https://app.test/view', ...event.nativeEvent } })
    native.loadStart = onLoadStart
    native.loadEnd = onLoadEnd
    return <div />
  },
}))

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

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
  transport.handlers.clear()
  native.layouts = []
})

const PICK = { selector: '#renewal', outerHtml: '<p id="renewal">Renews November 20</p>' }

function injectedMessages() {
  return native.inject.mock.calls.map(([script]: [string]) =>
    JSON.parse(JSON.parse(script.split('data:')[1].split('}));')[0])),
  )
}

async function postPick(payload: unknown = PICK) {
  await act(async () => {
    native.message!({
      nativeEvent: { data: JSON.stringify({ type: 'overseer:pick.selected', payload }) },
    })
  })
}

function pagePointing(overrides: Partial<AppPagePointing> = {}): AppPagePointing {
  return {
    mode: 'pick',
    options: APP_POINTING_DEFAULT_OPTIONS,
    notes: [],
    onAddNote: vi.fn(),
    ...overrides,
  }
}

describe('native ProjectAppView pointing from outside', () => {
  it('turns the picker on only in Pick, asks for the note first, and hands the pick on', async () => {
    const pointing = pagePointing({ mode: 'browse' })
    const dispatcher = vi.fn()
    const { rerender } = render(
      <ProjectAppView
        url="https://app.test/view"
        pointing={pointing}
        onBridgeMessage={dispatcher}
      />,
    )
    await postPick()
    expect(screen.queryByText('Pick 1')).toBeNull()
    expect(dispatcher).not.toHaveBeenCalled()
    expect(screen.queryByText('Pick elements to comment in your chat')).toBeNull()
    rerender(
      <ProjectAppView url="https://app.test/view" pointing={{ ...pointing, mode: 'pick' }} />,
    )
    expect(injectedMessages().at(-1)).toEqual({
      type: 'overseer:pick.set',
      payload: { active: true },
    })
    await postPick({ selector: '', outerHtml: PICK.outerHtml })
    await act(async () => {
      native.message!({ nativeEvent: { data: 'not JSON' } })
    })
    expect(screen.queryByText('Pick 1')).toBeNull()
    await postPick()
    expect(screen.getByText('Pick 1')).toBeTruthy()
    expect(screen.getByText('Text “Renews November 20”')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(pointing.onAddNote).toHaveBeenCalledExactlyOnceWith(
      { kind: 'element', ...PICK },
      '',
      undefined,
    )
    expect(screen.queryByText('Pick 1')).toBeNull()
    rerender(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    expect(injectedMessages().at(-1)).toEqual({
      type: 'overseer:pick.set',
      payload: { active: false },
    })
  })

  it('resynchronizes on load end and remount', async () => {
    function Host({ remountKey = 0 }: { remountKey?: number }) {
      return (
        <ProjectAppView
          url="https://app.test/view"
          remountKey={remountKey}
          pointing={pagePointing()}
        />
      )
    }
    const { rerender } = render(<Host />)
    native.inject.mockClear()
    act(() => native.loadEnd!())
    expect(injectedMessages().filter((message) => message.type === 'overseer:pick.set')).toEqual([
      { type: 'overseer:pick.set', payload: { active: true } },
    ])
    native.inject.mockClear()
    rerender(<Host remountKey={1} />)
    expect(
      injectedMessages()
        .filter((message) => message.type === 'overseer:pick.set')
        .at(-1),
    ).toEqual({
      type: 'overseer:pick.set',
      payload: { active: true },
    })
  })

  it('marks an area by dragging and numbers the notes on the app', () => {
    const rect = { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' as const }
    const pointing = pagePointing({
      mode: 'mark',
      notes: [{ id: 'a', projectId: 'p', comment: '', targets: [{ kind: 'area', rect }] }],
    })
    render(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    expect(screen.getByText('1')).toBeTruthy()
    const surface = screen.getByLabelText('Drag across an area')
    fireEvent.mouseDown(surface, { clientX: 20, clientY: 30 })
    fireEvent.mouseMove(surface, { clientX: 220, clientY: 130 })
    fireEvent.mouseUp(surface, { clientX: 220, clientY: 130 })
    expect(screen.getByText('Mark 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText('Mark 2')).toBeNull()
    fireEvent.mouseDown(surface, { clientX: 20, clientY: 30 })
    fireEvent.mouseUp(surface, { clientX: 22, clientY: 31 })
    expect(screen.queryByText('Mark 2')).toBeNull()
    fireEvent.mouseDown(surface, { clientX: 20, clientY: 30 })
    fireEvent.mouseUp(surface, { clientX: 120, clientY: 90 })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(pointing.onAddNote).toHaveBeenCalledExactlyOnceWith(
      { kind: 'area', rect: { x: 20, y: 30, width: 100, height: 60, space: 'app-viewport' } },
      '',
      undefined,
    )
  })

  it('keeps its numbers off the page while Capture takes and crops its picture', () => {
    const rect = { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' as const }
    const pointing = pagePointing({
      mode: 'capture',
      notes: [{ id: 'a', projectId: 'p', comment: '', targets: [{ kind: 'area', rect }] }],
    })
    render(<ProjectAppView url="https://app.test/view" pointing={pointing} />)
    expect(screen.queryByText('1')).toBeNull()
    expect(screen.queryByLabelText('Drag across an area')).toBeNull()
  })

  it('turns the picker on again after each note, and after a note given up', async () => {
    render(<ProjectAppView url="https://app.test/view" pointing={pagePointing()} />)
    native.inject.mockClear()
    const armed = () =>
      injectedMessages().filter(
        (message) => message.type === 'overseer:pick.set' && message.payload.active,
      ).length
    await postPick()
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(armed()).toBe(1)
    await postPick()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(armed()).toBe(2)
  })

  it('leaves the picker off after a note when Keep picking is off', async () => {
    render(
      <ProjectAppView
        url="https://app.test/view"
        pointing={pagePointing({
          options: { ...APP_POINTING_DEFAULT_OPTIONS, keepPicking: false },
        })}
      />,
    )
    native.inject.mockClear()
    await postPick()
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(injectedMessages().some((message) => message.type === 'overseer:pick.set')).toBe(false)
  })
})

describe('native ProjectAppView keeps notes on what they point at', () => {
  const rect = { x: 10, y: 10, width: 40, height: 20, space: 'app-viewport' as const }
  const notes: AppNote[] = [
    {
      id: 'n1',
      projectId: 'p',
      comment: '',
      targets: [{ kind: 'element', selector: '#save', outerHtml: '<button>Save</button>', rect }],
    },
  ]
  const located = () => injectedMessages().filter((message) => message.type === 'overseer:locate')
  const answer = (id: string, result: unknown) =>
    act(async () => {
      native.message!({
        nativeEvent: {
          data: JSON.stringify({ overseerBridgeResponse: true, id, ok: true, result }),
        },
      })
    })

  it('asks where each picked thing sits, and again once the page settles at a new size', async () => {
    vi.useFakeTimers()
    render(
      <ProjectAppView
        url="https://app.test/view"
        pointing={pagePointing({ mode: 'browse', notes })}
      />,
    )
    expect(located().map((message) => message.payload)).toEqual([{ selectors: ['#save'] }])
    await answer(located()[0].id, { title: '', path: '', rects: [null] })
    expect(screen.queryByText('1')).toBeNull()
    act(() => native.layouts.forEach((layout) => layout()))
    await act(async () => vi.advanceTimersByTime(APP_PAGE_RELOCATE_SETTLE_MS))
    expect(located()).toHaveLength(2)
    await answer(located()[1].id, {
      title: '',
      path: '',
      rects: [{ x: 5, y: 5, width: 9, height: 9 }],
    })
    expect(screen.getByText('1')).toBeTruthy()
    act(() => native.loadEnd!())
    expect(located()).toHaveLength(3)
  })

  it('names the page a new note is on as the app says it is', async () => {
    const pointing = pagePointing()
    render(<ProjectAppView url="https://app.test/app/index.html" pointing={pointing} />)
    await postPick()
    await answer(located().at(-1).id, { title: 'Acme', path: '/app/invoices', rects: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(pointing.onAddNote).toHaveBeenCalledWith(expect.anything(), '', { title: 'Invoices' })
  })
})

describe('native ProjectAppView captureHtml', () => {
  it('injects a correlated bridge request and receives the native JSON response even without an app dispatcher', async () => {
    const ref = createRef<ProjectAppViewHandle>()
    const { unmount } = render(<ProjectAppView ref={ref} url="https://app.test/view" />)
    const pending = ref.current!.captureHtml()
    const script = native.inject.mock.lastCall![0] as string
    expect(script).toContain('overseer:capture-html')
    // Decode the nested JSON used by the native delivery script, not arbitrary JavaScript.
    const data = script.split('data:')[1].split('}));')[0]
    const request = JSON.parse(JSON.parse(data))
    await act(async () => {
      native.message!({
        nativeEvent: {
          data: JSON.stringify({
            overseerBridgeResponse: true,
            id: request.id,
            ok: true,
            result: { html: '<html>native current view</html>' },
          }),
        },
      })
      await pending
    })
    await expect(pending).resolves.toBe('<html>native current view</html>')
    const cancelled = expect(ref.current!.captureHtml()).rejects.toThrow('closed or navigated')
    unmount()
    await cancelled
  })
})

function lastCaptureId(): string {
  const requests = injectedMessages().filter(
    (message: { type: string }) => message.type === 'overseer:capture-html',
  )
  return requests.at(-1).id
}

async function respondToCapture(id: string, html: string) {
  await act(async () => {
    native.message!({
      nativeEvent: {
        data: JSON.stringify({ overseerBridgeResponse: true, id, ok: true, result: { html } }),
      },
    })
  })
}

describe('native ProjectAppView capture cancellation on navigation', () => {
  it('rejects a pending capture on load start, ignores its late response, and captures again after the load', async () => {
    const ref = createRef<ProjectAppViewHandle>()
    const dispatcher = vi.fn()
    render(<ProjectAppView ref={ref} url="https://app.test/view" onBridgeMessage={dispatcher} />)
    const first = ref.current!.captureHtml()
    const firstId = lastCaptureId()
    const cancelled = expect(first).rejects.toThrow('closed or navigated')
    act(() => native.loadStart!())
    await cancelled
    act(() => native.loadEnd!())
    const second = ref.current!.captureHtml()
    const secondId = lastCaptureId()
    expect(secondId).not.toBe(firstId)
    const settled = vi.fn()
    void second.then(settled, settled)
    await respondToCapture(firstId, '<html>before navigation</html>')
    expect(settled).not.toHaveBeenCalled()
    expect(dispatcher).not.toHaveBeenCalled()
    await respondToCapture(secondId, '<html>after navigation</html>')
    await expect(second).resolves.toBe('<html>after navigation</html>')
    expect(dispatcher).not.toHaveBeenCalled()
  })

  it('answers a live capture interrupted by a load with a safe error, then serves the next request', async () => {
    render(<ProjectAppView url="https://app.test/view?viewToken=secret" projectId="p" />)
    expect(transport.handlers.size).toBe(1)
    act(() => {
      for (const handler of transport.handlers) handler({ projectId: 'p', requestId: 'r1' })
    })
    const firstId = lastCaptureId()
    await act(async () => {
      native.loadStart!()
    })
    expect(transport.post).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        url: '/api/v1/projects/p/view/captures/r1',
        body: { error: expect.stringContaining('could not capture') },
      }),
    )
    expect(JSON.stringify(transport.post.mock.calls)).not.toContain('secret')
    act(() => native.loadEnd!())
    act(() => {
      for (const handler of transport.handlers) handler({ projectId: 'p', requestId: 'r2' })
    })
    const secondId = lastCaptureId()
    expect(secondId).not.toBe(firstId)
    await respondToCapture(firstId, '<html>before navigation</html>')
    expect(transport.post).toHaveBeenCalledTimes(1)
    await respondToCapture(secondId, '<html>after navigation</html>')
    expect(transport.post).toHaveBeenCalledTimes(2)
    expect(transport.post).toHaveBeenLastCalledWith(
      expect.objectContaining({
        url: '/api/v1/projects/p/view/captures/r2',
        body: { html: '<html>after navigation</html>' },
      }),
    )
  })
})

describe('native ProjectAppView talks only to its own app', () => {
  function runInPage(script: string, origin: string) {
    const dispatchEvent = vi.fn()
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    new Function('location', 'window', 'MessageEvent', script)(
      { origin },
      { dispatchEvent },
      function (type: string, init: { data: string }) {
        return { type, init }
      },
    )
    return dispatchEvent.mock.calls.map(([event]) => JSON.parse(event.init.data))
  }

  it('delivers into the page only while it is on the app’s own origin', () => {
    render(<ProjectAppView url="https://app.test/view/index.html" pointing={pagePointing()} />)
    const script = native.inject.mock.lastCall![0]
    expect(runInPage(script, 'https://app.test')).toHaveLength(1)
    expect(runInPage(script, 'https://elsewhere.test')).toEqual([])
    expect(runInPage(script, 'null')).toEqual([])
  })

  it('reads a message once, however large, and answers it', async () => {
    const answer = vi.fn(async () => ({ saved: true }))
    render(<ProjectAppView url="https://app.test/view" onBridgeMessage={answer} />)
    const payload = { name: 'a.bin', mediaType: 'image/png', base64: 'A'.repeat(100_000) }
    const data = JSON.stringify({ id: 'r1', type: 'overseer:files.save', payload })
    const parse = vi.spyOn(JSON, 'parse')
    await act(async () => {
      native.message!({ nativeEvent: { data } })
    })
    expect(parse.mock.calls.filter(([text]) => text === data)).toHaveLength(1)
    parse.mockRestore()
    expect(answer).toHaveBeenCalledExactlyOnceWith({
      id: 'r1',
      type: 'overseer:files.save',
      payload,
    })
    expect(injectedMessages().at(-1)).toMatchObject({ id: 'r1', ok: true, result: { saved: true } })
  })

  it('ignores whatever a page on another origin sends', async () => {
    const pointing = pagePointing()
    const dispatcher = vi.fn()
    render(
      <ProjectAppView
        url="https://app.test/view"
        pointing={pointing}
        onBridgeMessage={dispatcher}
      />,
    )
    for (const url of ['https://elsewhere.test/view', 'not a url']) {
      await act(async () => {
        native.message!({
          nativeEvent: {
            url,
            data: JSON.stringify({ type: 'overseer:pick.selected', payload: PICK }),
          },
        })
        native.message!({
          nativeEvent: { url, data: JSON.stringify({ type: 'overseer:data.get', id: 1 }) },
        })
      })
    }
    expect(screen.queryByText('Pick 1')).toBeNull()
    expect(dispatcher).not.toHaveBeenCalled()
    await act(async () => {
      native.message!({
        nativeEvent: {
          url: 'https://app.test',
          data: JSON.stringify({ type: 'overseer:pick.selected', payload: PICK }),
        },
      })
    })
    expect(screen.getByText('Pick 1')).toBeTruthy()
  })
})
