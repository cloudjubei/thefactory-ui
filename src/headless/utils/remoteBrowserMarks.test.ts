import { describe, expect, it } from 'vitest'
import type { AppNote } from './appNotesTypes'
import { REMOTE_BROWSER_EMPTY_STATE } from './remoteBrowserConstants'
import { remoteBrowserMarks } from './remoteBrowserMarks'
import type { RemoteBrowserNote, RemoteBrowserState } from './remoteBrowserTypes'

const METADATA = {
  deviceWidth: 1000,
  deviceHeight: 800,
  pageScaleFactor: 1,
  offsetTop: 0,
  scrollOffsetX: 0,
  scrollOffsetY: 100,
}
const FIT = { x: 0, y: 0, width: 500, height: 400 }
const PLACED: RemoteBrowserNote = {
  id: 'placed',
  kind: 'pick',
  box: { x: 100, y: 300, width: 200, height: 40 },
  scroll: { x: 0, y: 0 },
  url: 'https://acme.dev/',
  comment: '',
}
const note = (id: string, patch: Partial<AppNote> = {}): AppNote => ({
  id,
  projectId: 'p',
  comment: '',
  targets: [{ kind: 'element', selector: '#a', outerHtml: '<a>A</a>' }],
  source: { kind: 'website', url: 'https://acme.dev/' },
  ...patch,
})

describe('remoteBrowserMarks', () => {
  const state: RemoteBrowserState = {
    ...REMOTE_BROWSER_EMPTY_STATE,
    frame: { data: '', metadata: METADATA },
    placed: [PLACED],
    address: 'https://acme.dev/',
  }

  it('draws a placed note where it was taken, scrolled as the page is now', () => {
    expect(remoteBrowserMarks(state, [note('placed')], FIT)).toEqual([
      {
        id: 'placed',
        badge: '1',
        agent: false,
        kind: 'element',
        box: { x: 50, y: 100, width: 100, height: 20 },
      },
    ])
  })

  it('draws an agent’s note at its own place in the page as it is now', () => {
    const rect = { x: 10, y: 20, width: 30, height: 40, space: 'app-viewport' as const }
    expect(
      remoteBrowserMarks(
        state,
        [note('agent', { author: 'agent', targets: [{ kind: 'area', rect }] })],
        FIT,
      ),
    ).toEqual([
      {
        id: 'agent',
        badge: 'A1',
        agent: true,
        kind: 'area',
        box: { x: 5, y: 10, width: 15, height: 20 },
      },
    ])
  })

  it('leaves off notes made on the app, ones with no place, and everything before a frame', () => {
    const app = note('app', { source: { kind: 'app' } })
    expect(remoteBrowserMarks(state, [app, note('nowhere')], FIT)).toEqual([])
    expect(remoteBrowserMarks({ ...state, frame: null }, [note('placed')], FIT)).toEqual([])
  })

  it('draws only notes taken on the shown page, ignoring query, hash and a trailing slash', () => {
    const at = (id: string, url?: string) =>
      note(id, {
        author: 'agent',
        source: { kind: 'website', ...(url ? { url } : {}) },
        targets: [
          { kind: 'area', rect: { x: 0, y: 0, width: 10, height: 10, space: 'app-viewport' } },
        ],
      })
    const shown = { ...state, address: 'https://acme.dev/pricing/' }
    expect(
      remoteBrowserMarks(
        shown,
        [
          at('same', 'https://acme.dev/pricing?plan=team#top'),
          at('other-path', 'https://acme.dev/billing'),
          at('other-host', 'https://billing.acme.dev/pricing'),
          at('unknown'),
        ],
        FIT,
      ).map((mark) => mark.id),
    ).toEqual(['same', 'unknown'])
  })

  it('numbers each note as its row in the whole chat, notes on other pages included', () => {
    const rect = { x: 0, y: 0, width: 10, height: 10, space: 'app-viewport' as const }
    const at = (id: string, url: string) =>
      note(id, { source: { kind: 'website', url }, targets: [{ kind: 'area', rect }] })
    const shown = { ...state, placed: [], address: 'https://acme.dev/pricing' }
    expect(
      remoteBrowserMarks(
        shown,
        [
          at('first', 'https://acme.dev/billing'),
          note('app', { source: { kind: 'app' }, targets: [{ kind: 'area', rect }] }),
          at('third', 'https://acme.dev/pricing'),
        ],
        FIT,
      ).map((mark) => [mark.id, mark.badge]),
    ).toEqual([['third', '3']])
  })
})
