import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_PAGE_RELOCATE_SETTLE_MS } from '../utils/appNotesConstants'
import type { AppNote, AppPageFound } from '../utils/appNotesTypes'
import { useAppPagePlaces, type UseAppPagePlacesOptions } from './useAppPagePlaces'

afterEach(() => {
  vi.useRealTimers()
})

const SERVED = 'https://host.test/api/v1/projects/p/view/index.html?viewToken=t'

const element = (id: string, selector: string, x: number): AppNote => ({
  id,
  projectId: 'p',
  comment: '',
  targets: [
    {
      kind: 'element',
      selector,
      outerHtml: '<b />',
      rect: { x, y: 10, width: 20, height: 20, space: 'app-viewport' },
    },
  ],
})

const AREA: AppNote = {
  id: 'area',
  projectId: 'p',
  comment: '',
  targets: [{ kind: 'area', rect: { x: 5, y: 5, width: 50, height: 50, space: 'app-viewport' } }],
}

function fakeApp() {
  const asked: string[][] = []
  const answers: ((found: AppPageFound) => void)[] = []
  const refusals: ((error: Error) => void)[] = []
  const requests = {
    locate: vi.fn(
      (selectors: readonly string[]) =>
        new Promise<AppPageFound>((resolve, reject) => {
          asked.push([...selectors])
          answers.push(resolve)
          refusals.push(reject)
        }),
    ),
  }
  const answer = async (found: AppPageFound, index = answers.length - 1) => {
    await act(async () => answers[index]!(found))
  }
  const refuse = async () => {
    await act(async () => refusals.at(-1)!(new Error('no bridge')))
  }
  return { requests, asked, answer, refuse }
}

function setup(app: ReturnType<typeof fakeApp>, overrides: Partial<UseAppPagePlacesOptions> = {}) {
  const options: UseAppPagePlacesOptions = {
    requests: app.requests,
    notes: [element('one', '#one', 1), element('two', '#two', 2), AREA],
    url: SERVED,
    mountKey: 'k1',
    ...overrides,
  }
  return renderHook((props: UseAppPagePlacesOptions) => useAppPagePlaces(props), {
    initialProps: options,
  })
}

describe('useAppPagePlaces', () => {
  it('draws notes where they were made until the app says where they sit now', async () => {
    const app = fakeApp()
    const hook = setup(app)
    expect(hook.result.current.marks.map((mark) => [mark.id, mark.box.x])).toEqual([
      ['one', 1],
      ['two', 2],
      ['area', 5],
    ])
    expect(app.asked).toEqual([['#one', '#two']])
    await app.answer({
      title: 'Acme',
      path: '/api/v1/projects/p/view/billing',
      rects: [{ x: 100, y: 200, width: 30, height: 30 }, null],
    })
    expect(hook.result.current.marks).toEqual([
      {
        id: 'one',
        badge: '1',
        agent: false,
        kind: 'element',
        box: { x: 100, y: 200, width: 30, height: 30 },
      },
      {
        id: 'area',
        badge: '3',
        agent: false,
        kind: 'area',
        box: { x: 5, y: 5, width: 50, height: 50 },
      },
    ])
    expect(hook.result.current.pageName()).toEqual({ title: 'Billing' })
  })

  it('numbers notes over the whole chat, drawing and asking only for those on this page', async () => {
    const app = fakeApp()
    const website: AppNote = {
      ...element('site', '#site', 9),
      source: { kind: 'website', url: 'https://acme.dev/' },
    }
    const hook = setup(app, {
      notes: [element('one', '#one', 1), website, AREA],
      onPage: (note) => note.source?.kind !== 'website',
    })
    expect(hook.result.current.marks.map((mark) => [mark.id, mark.badge])).toEqual([
      ['one', '1'],
      ['area', '3'],
    ])
    expect(app.asked).toEqual([['#one']])
  })

  it('asks again once a resize settles, for the size the page has now', async () => {
    vi.useFakeTimers()
    const app = fakeApp()
    const hook = setup(app)
    await app.answer({ title: '', path: '', rects: [null, null] })
    act(() => {
      hook.result.current.relocate()
      hook.result.current.relocate()
    })
    expect(app.asked).toHaveLength(1)
    await act(async () => vi.advanceTimersByTime(APP_PAGE_RELOCATE_SETTLE_MS))
    expect(app.asked).toEqual([
      ['#one', '#two'],
      ['#one', '#two'],
    ])
    await app.answer({
      title: '',
      path: '',
      rects: [
        { x: 7, y: 7, width: 7, height: 7 },
        { x: 8, y: 8, width: 8, height: 8 },
      ],
    })
    expect(hook.result.current.marks.map((mark) => mark.box.x)).toEqual([7, 8, 5])
  })

  it('asks when notes come or go, or the app loads again, and not for the same notes again', async () => {
    const app = fakeApp()
    const hook = setup(app)
    const options = {
      requests: app.requests,
      url: SERVED,
      mountKey: 'k1',
    }
    hook.rerender({
      ...options,
      notes: [element('one', '#one', 1), element('two', '#two', 2), AREA],
    })
    expect(app.asked).toHaveLength(1)
    hook.rerender({ ...options, notes: [element('one', '#one', 1)] })
    hook.rerender({ ...options, notes: [element('one', '#one', 1)], mountKey: 'k2' })
    expect(app.asked).toEqual([['#one', '#two'], ['#one'], ['#one']])
  })

  it('reads the page alone when asked before a note is written', async () => {
    const app = fakeApp()
    const hook = setup(app, { notes: [] })
    expect(app.asked).toEqual([[]])
    await app.answer({ title: 'Acme plans', path: '/api/v1/projects/p/view/index.html', rects: [] })
    act(() => hook.result.current.readPage())
    expect(app.asked).toEqual([[], []])
    expect(hook.result.current.pageName()).toEqual({ title: 'Acme plans' })
  })

  it('keeps what it drew when the app cannot answer, and names no page', async () => {
    const app = fakeApp()
    const hook = setup(app)
    await app.refuse()
    expect(hook.result.current.marks.map((mark) => mark.box.x)).toEqual([1, 2, 5])
    expect(hook.result.current.pageName()).toBeUndefined()
  })

  it('takes a late answer for notes that changed only for the notes it asked about', async () => {
    const app = fakeApp()
    const hook = setup(app)
    hook.rerender({
      requests: app.requests,
      url: SERVED,
      mountKey: 'k1',
      notes: [element('two', '#two', 2)],
    })
    await app.answer({ title: '', path: '', rects: [{ x: 50, y: 50, width: 5, height: 5 }] }, 1)
    await app.answer(
      {
        title: '',
        path: '',
        rects: [
          { x: 90, y: 90, width: 9, height: 9 },
          { x: 91, y: 91, width: 9, height: 9 },
        ],
      },
      0,
    )
    expect(hook.result.current.marks.map((mark) => mark.box.x)).toEqual([50])
  })

  it('stays quiet without an app, and once gone', async () => {
    vi.useFakeTimers()
    const app = fakeApp()
    const none = setup(app, { requests: null })
    act(() => none.result.current.relocate())
    await act(async () => vi.advanceTimersByTime(APP_PAGE_RELOCATE_SETTLE_MS))
    expect(app.asked).toEqual([])
    const hook = setup(app)
    act(() => hook.result.current.relocate())
    hook.unmount()
    await act(async () => vi.advanceTimersByTime(APP_PAGE_RELOCATE_SETTLE_MS))
    await app.answer({ title: 'Late', path: '', rects: [null, null] }, 0)
    expect(app.asked).toHaveLength(1)
  })
})
