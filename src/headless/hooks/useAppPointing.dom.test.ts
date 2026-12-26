import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAppPointing, type UseAppPointingOptions } from './useAppPointing'
import { getChatContextKey } from 'thefactory-tools/utils'
import {
  APP_NOTE_CHANGED_EVENT,
  APP_NOTE_FLASH_MS,
  APP_POINTING_DEFAULT_OPTIONS,
} from '../utils/appNotesConstants'
import type { AppNote, AppNoteSocket } from '../utils/appNotesTypes'
import { appPixels, fakeAdapter, flush } from '../utils/testUtils/screenshotAnnotationFakes'
import { REMOTE_BROWSER_RECORDING_IDLE } from '../utils/remoteBrowserConstants'

afterEach(() => {
  vi.useRealTimers()
})

const TARGET = { kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' } as const
const AGENT: AppNote = {
  id: 'agent-1',
  projectId: 'p',
  comment: 'Here',
  author: 'agent',
  targets: [TARGET],
}

const CONTEXT = { type: 'GROUP', groupId: 'g1' } as const

function fakeSocket() {
  const handlers = new Set<(data: unknown) => void>()
  const socket: AppNoteSocket = {
    on: <T>(event: string, handler: (data: T) => void) => {
      if (event !== APP_NOTE_CHANGED_EVENT) return () => {}
      handlers.add(handler as (data: unknown) => void)
      return () => handlers.delete(handler as (data: unknown) => void)
    },
  }
  const emit = (action: string, note: AppNote, page: Record<string, unknown> = {}) =>
    act(() =>
      handlers.forEach((handler) =>
        handler({ context: CONTEXT, chatKey: getChatContextKey(CONTEXT), action, note, ...page }),
      ),
    )
  return { socket, emit }
}

function setup(overrides: Partial<UseAppPointingOptions> = {}) {
  const onChangeNotes = vi.fn()
  const onClose = vi.fn()
  const ws = fakeSocket()
  const options: UseAppPointingOptions = {
    projectId: 'p',
    context: CONTEXT,
    socket: ws.socket,
    source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
    name: 'Acme app',
    notes: [],
    onChangeNotes,
    onClose,
    ...overrides,
  }
  const hook = renderHook((props: UseAppPointingOptions) => useAppPointing(props), {
    initialProps: options,
  })
  return { hook, onChangeNotes, onClose, options, emit: ws.emit }
}

describe('useAppPointing', () => {
  it('starts in Pick with every option on, naming the source for the bar', () => {
    const { hook, onClose } = setup()
    const { bar, page } = hook.result.current
    expect(bar.name).toBe('Acme app')
    expect(bar.source).toEqual({ kind: 'app', url: '/settings/billing', title: 'Billing' })
    expect(bar.mode).toBe('pick')
    expect(page.mode).toBe('pick')
    expect(bar.options).toEqual(APP_POINTING_DEFAULT_OPTIONS)
    bar.onClose()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('gives the bar Record and why a recording stopped while it points at a website, from its browser', () => {
    const startRecording = vi.fn(() => Promise.resolve())
    const idle = { ...REMOTE_BROWSER_RECORDING_IDLE }
    const browser = {
      state: { shownId: 's1', recording: idle, localAddress: null },
      store: { startRecording },
    }
    const { hook, options } = setup({
      source: { kind: 'website', url: 'https://acme.dev/' },
      name: 'Website',
      browser,
    })
    hook.result.current.bar.recording?.onRecord?.()
    expect(startRecording).toHaveBeenCalledOnce()
    hook.rerender({
      ...options,
      browser: {
        ...browser,
        state: { shownId: 's1', recording: { ...idle, capped: true }, localAddress: null },
      },
    })
    expect(hook.result.current.bar.recording?.notice).toBe(
      'Stopped at 10:00, the longest a recording runs.',
    )
    hook.rerender({ ...options, source: { kind: 'app', url: '/', title: 'Home' }, browser })
    expect(hook.result.current.bar.recording).toBeUndefined()
  })

  it('names the local address waiting to be allowed on a website’s bar, offering no Record', () => {
    const asked = { host: '192.168.1.20:8080', url: 'http://192.168.1.20:8080/' }
    const browser = {
      state: {
        shownId: 's1',
        recording: { ...REMOTE_BROWSER_RECORDING_IDLE },
        localAddress: asked,
      },
      store: { startRecording: vi.fn(() => Promise.resolve()) },
    }
    const { hook } = setup({
      source: { kind: 'website', url: 'https://acme.dev/' },
      name: 'Pricing - Acme',
      browser,
    })
    expect(hook.result.current.bar.name).toBe('192.168.1.20:8080')
    expect(hook.result.current.bar.recording?.onRecord).toBeUndefined()
  })

  it('starts in Browse on a page opened to be used, and each time one is', () => {
    const { hook, options } = setup({ opensToUse: 'run-1' })
    expect(hook.result.current.page.mode).toBe('browse')
    act(() => hook.result.current.bar.onModeChange('mark'))
    hook.rerender({ ...options })
    expect(hook.result.current.page.mode).toBe('mark')
    hook.rerender({ ...options, opensToUse: 'run-2' })
    expect(hook.result.current.page.mode).toBe('browse')
  })

  it('changes mode and options for the bar and the page alike', () => {
    const { hook } = setup()
    act(() => hook.result.current.bar.onModeChange('mark'))
    act(() =>
      hook.result.current.bar.onOptionsChange({ ...APP_POINTING_DEFAULT_OPTIONS, numbers: false }),
    )
    expect(hook.result.current.page.mode).toBe('mark')
    expect(hook.result.current.page.options.numbers).toBe(false)
  })

  it('adds a note through the shared helper, on its page, and keeps picking', () => {
    const { hook, onChangeNotes } = setup({ deepLink: { view: 'Billing', params: {} } })
    act(() => hook.result.current.page.onAddNote!(TARGET, 'Bigger'))
    expect(onChangeNotes).toHaveBeenCalledExactlyOnceWith([
      {
        id: expect.stringMatching(/^app-note-/),
        projectId: 'p',
        view: 'Billing',
        params: {},
        comment: 'Bigger',
        kind: 'pick',
        targets: [TARGET],
        source: { kind: 'app', url: '/settings/billing', title: 'Billing' },
      },
    ])
    expect(hook.result.current.page.mode).toBe('pick')
  })

  it('names the page a note is made on from what the view found, when the host cannot', () => {
    const { hook, onChangeNotes } = setup({ source: { kind: 'app' } })
    act(() => hook.result.current.page.onAddNote!(TARGET, '', { title: 'Invoices' }))
    expect(onChangeNotes.mock.calls[0]![0][0].source).toEqual({ kind: 'app', title: 'Invoices' })
  })

  it('goes back to Browse after a note when Keep picking is off', () => {
    const { hook } = setup()
    act(() =>
      hook.result.current.bar.onOptionsChange({
        ...APP_POINTING_DEFAULT_OPTIONS,
        keepPicking: false,
      }),
    )
    act(() => hook.result.current.page.onAddNote!(TARGET, ''))
    expect(hook.result.current.page.mode).toBe('browse')
    act(() => hook.result.current.bar.onModeChange('mark'))
    act(() => hook.result.current.page.onNoteAdded!())
    expect(hook.result.current.page.mode).toBe('browse')
  })

  it('adds to the newest notes, not the ones it started with', () => {
    const { hook, onChangeNotes, options } = setup()
    const first: AppNote = { id: 'app-note-1', projectId: 'p', comment: '', targets: [TARGET] }
    hook.rerender({ ...options, notes: [first] })
    act(() => hook.result.current.page.onAddNote!(TARGET, ''))
    const ids = onChangeNotes.mock.calls[0]![0].map((note: AppNote) => note.id)
    expect(ids).toHaveLength(2)
    expect(ids[0]).toBe('app-note-1')
    expect(ids[1]).not.toBe('app-note-1')
  })

  it('shows the composer’s notes, then the agent’s, on the page', () => {
    const mine: AppNote = { id: 'app-note-1', projectId: 'p', comment: '', targets: [TARGET] }
    const { hook } = setup({ notes: [mine], agentNotes: [AGENT] })
    expect(hook.result.current.page.notes).toEqual([mine, AGENT])
  })

  it('draws the agent’s notes as the socket tells, and flashes the one it shows', () => {
    vi.useFakeTimers()
    const { hook, emit } = setup({ agentNotes: [AGENT] })
    const next: AppNote = { ...AGENT, id: 'agent-2', comment: 'And here' }
    emit('added', next)
    emit('removed', AGENT)
    expect(hook.result.current.page.notes).toEqual([next])
    emit('shown', next)
    expect(hook.result.current.page.flashNoteId).toBe('agent-2')
    act(() => vi.advanceTimersByTime(APP_NOTE_FLASH_MS))
    expect(hook.result.current.page.flashNoteId).toBeNull()
  })

  it('switches the page beside the chat to the one a shown note is on, then flashes it', async () => {
    let switched!: () => void
    const onShowPage = vi.fn(() => new Promise<void>((resolve) => (switched = resolve)))
    const { hook, emit } = setup({ agentNotes: [AGENT], onShowPage })
    emit('shown', AGENT, { projectId: 'p2', sessionId: 's2' })
    expect(onShowPage).toHaveBeenCalledExactlyOnceWith({ projectId: 'p2', sessionId: 's2' })
    expect(hook.result.current.page.flashNoteId).toBeNull()
    await act(async () => switched())
    expect(hook.result.current.page.flashNoteId).toBe('agent-1')
  })

  it('flashes at once when the note names no page, or there is no page to switch', () => {
    const onShowPage = vi.fn()
    const { hook, emit } = setup({ agentNotes: [AGENT], onShowPage })
    emit('shown', AGENT)
    expect(onShowPage).not.toHaveBeenCalled()
    expect(hook.result.current.page.flashNoteId).toBe('agent-1')
    const without = setup({ agentNotes: [AGENT] })
    without.emit('shown', AGENT, { projectId: 'p2', sessionId: 's2' })
    expect(without.hook.result.current.page.flashNoteId).toBe('agent-1')
  })

  it('still flashes the note when the page did not switch', async () => {
    const onShowPage = vi.fn(async () => {
      throw new Error('gone')
    })
    const { hook, emit } = setup({ agentNotes: [AGENT], onShowPage })
    emit('shown', AGENT, { projectId: 'p2', sessionId: 's2' })
    await act(async () => {})
    expect(hook.result.current.page.flashNoteId).toBe('agent-1')
  })

  it('flashes nothing once gone before the page switched', async () => {
    vi.useFakeTimers()
    let switched!: () => void
    const onShowPage = vi.fn(() => new Promise<void>((resolve) => (switched = resolve)))
    const { hook, emit } = setup({ agentNotes: [AGENT], onShowPage })
    emit('shown', AGENT, { projectId: 'p2', sessionId: 's2' })
    hook.unmount()
    await act(async () => switched())
    expect(vi.getTimerCount()).toBe(0)
  })

  it('links a row and its badge both ways', () => {
    const { hook } = setup()
    act(() => hook.result.current.onLinkNote('app-note-1'))
    expect(hook.result.current.linkedNoteId).toBe('app-note-1')
    expect(hook.result.current.page.linkedNoteId).toBe('app-note-1')
    act(() => hook.result.current.page.onLinkNote!(null))
    expect(hook.result.current.linkedNoteId).toBeNull()
  })

  it('flashes a note shown on the page, then lets it rest', () => {
    vi.useFakeTimers()
    const { hook } = setup()
    act(() => hook.result.current.showNote('app-note-1'))
    expect(hook.result.current.page.flashNoteId).toBe('app-note-1')
    act(() => vi.advanceTimersByTime(APP_NOTE_FLASH_MS))
    expect(hook.result.current.page.flashNoteId).toBeNull()
  })

  it('a second show restarts the flash', () => {
    vi.useFakeTimers()
    const { hook } = setup()
    act(() => hook.result.current.showNote('a'))
    act(() => vi.advanceTimersByTime(APP_NOTE_FLASH_MS - 100))
    act(() => hook.result.current.showNote('b'))
    act(() => vi.advanceTimersByTime(200))
    expect(hook.result.current.page.flashNoteId).toBe('b')
    hook.unmount()
  })
})

describe('Capture in the pointing bar', () => {
  const KEPT = '.factory/attachments/chat/app-shot.png'

  function withCapture(overrides: Partial<UseAppPointingOptions> = {}) {
    const fake = fakeAdapter()
    const upload = vi.fn(async () => KEPT)
    const run = setup({ capture: { adapter: fake.adapter, upload }, ...overrides })
    return { ...run, fake, upload }
  }

  async function capture(run: ReturnType<typeof withCapture>) {
    act(() => run.hook.result.current.bar.onModeChange('capture'))
    await act(async () => {
      run.fake.captures.at(-1)!.resolve(appPixels())
      await flush()
    })
  }

  it('is offered to the bar and the page only when the host can take a picture', () => {
    const run = withCapture()
    expect(run.hook.result.current.bar.capture?.title).toBe('Capture 1')
    expect(run.hook.result.current.page.capture).toBe(run.hook.result.current.bar.capture)
    const none = setup()
    expect(none.hook.result.current.bar.capture).toBeUndefined()
    act(() => none.hook.result.current.bar.onModeChange('capture'))
    expect(none.hook.result.current.bar.mode).toBe('pick')
  })

  it('takes the picture on the press, and the note goes back to the mode before', async () => {
    const run = withCapture()
    act(() => run.hook.result.current.bar.onModeChange('mark'))
    await capture(run)
    expect(run.fake.adapter.capture).toHaveBeenCalledOnce()
    expect(run.hook.result.current.page.mode).toBe('capture')
    expect(run.hook.result.current.page.capture?.phase).toBe('preview')
    await act(async () => {
      run.hook.result.current.page.capture!.onAdd('Bolder')
      await flush()
    })
    const [notes] = run.onChangeNotes.mock.calls[0]! as [AppNote[]]
    expect(notes[0]).toMatchObject({ comment: 'Bolder', screenshotFile: KEPT })
    expect(notes[0]!.kind).toBe('capture')
    expect(run.hook.result.current.page.mode).toBe('mark')
  })

  it('goes to Browse after its note when Keep picking is off', async () => {
    const run = withCapture()
    act(() =>
      run.hook.result.current.bar.onOptionsChange({
        ...APP_POINTING_DEFAULT_OPTIONS,
        keepPicking: false,
      }),
    )
    await capture(run)
    await act(async () => {
      run.hook.result.current.page.capture!.onAdd('')
      await flush()
    })
    expect(run.hook.result.current.page.mode).toBe('browse')
  })

  it('Cancel goes back to the mode before with no note', async () => {
    const run = withCapture()
    await capture(run)
    act(() => run.hook.result.current.page.capture!.onCancel())
    expect(run.hook.result.current.page.mode).toBe('pick')
    expect(run.fake.released).toHaveLength(1)
    expect(run.onChangeNotes).not.toHaveBeenCalled()
  })

  it('another mode, or pressing Capture again, does not take a second picture', async () => {
    const run = withCapture()
    await capture(run)
    act(() => run.hook.result.current.bar.onModeChange('capture'))
    expect(run.fake.adapter.capture).toHaveBeenCalledOnce()
    act(() => run.hook.result.current.bar.onModeChange('browse'))
    expect(run.fake.released).toHaveLength(1)
    expect(run.hook.result.current.page.mode).toBe('browse')
  })

  it('Close drops the picture and leaves Capture', async () => {
    const run = withCapture()
    await capture(run)
    act(() => run.hook.result.current.bar.onClose())
    expect(run.onClose).toHaveBeenCalledOnce()
    expect(run.fake.released).toHaveLength(1)
    expect(run.hook.result.current.page.mode).toBe('pick')
  })

  it('a page that can no longer be captured drops the picture and leaves Capture', async () => {
    const run = withCapture()
    await capture(run)
    run.hook.rerender({ ...run.options, capture: undefined })
    expect(run.fake.released).toHaveLength(1)
    expect(run.hook.result.current.page.mode).toBe('pick')
    expect(run.hook.result.current.page.capture).toBeUndefined()
  })

  it('another page beside the chat drops the picture and leaves Capture', async () => {
    const run = withCapture()
    await capture(run)
    run.hook.rerender({ ...run.options, source: { kind: 'website', url: 'https://acme.dev' } })
    expect(run.fake.released).toHaveLength(1)
    expect(run.hook.result.current.page.mode).toBe('pick')
  })
})
