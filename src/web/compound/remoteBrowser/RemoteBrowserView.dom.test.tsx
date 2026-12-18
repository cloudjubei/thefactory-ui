import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppNote, AppPagePointing } from '../../../headless/utils/appNotesTypes'
import { REMOTE_BROWSER_EMPTY_STATE } from '../../../headless/utils/remoteBrowserConstants'
import type { RemoteBrowserStore } from '../../../headless/utils/remoteBrowserStore'
import type { RemoteBrowserState } from '../../../headless/utils/remoteBrowserTypes'
import RemoteBrowserView from './RemoteBrowserView'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
  },
)
afterEach(cleanup)

const STATE: RemoteBrowserState = {
  ...REMOTE_BROWSER_EMPTY_STATE,
  sessions: [
    {
      sessionId: 's',
      scope: 'p1',
      url: 'https://acme.dev/',
      title: 'Acme',
      holder: { kind: 'person' },
      createdAt: 1,
    },
  ],
  shownId: 's',
  address: 'https://acme.dev/',
  status: 'live',
  mode: 'browse',
  frame: {
    data: 'iVBOR',
    metadata: {
      deviceWidth: 1000,
      deviceHeight: 800,
      pageScaleFactor: 1,
      offsetTop: 0,
      scrollOffsetX: 0,
      scrollOffsetY: 0,
    },
  },
}

function fakeStore() {
  return {
    resize: vi.fn(),
    addDraft: vi.fn(),
    cancelDraft: vi.fn(),
    pick: vi.fn(),
    mark: vi.fn(),
    send: vi.fn(),
    setMode: vi.fn(),
    dismissError: vi.fn(),
  } as unknown as RemoteBrowserStore
}

function pointing(overrides: Partial<AppPagePointing> = {}): AppPagePointing {
  return {
    mode: 'pick',
    options: APP_POINTING_DEFAULT_OPTIONS,
    notes: [],
    onNoteAdded: vi.fn(),
    ...overrides,
  }
}

const AGENT: AppNote = {
  id: 'g',
  projectId: 'p',
  comment: '',
  author: 'agent',
  targets: [{ kind: 'area', rect: { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' } }],
  source: { kind: 'website', url: 'https://acme.dev/' },
}

describe('RemoteBrowserView pointing from outside', () => {
  it('has no modes or Close of its own', () => {
    render(<RemoteBrowserView state={STATE} store={fakeStore()} pointing={pointing()} />)
    expect(screen.queryByRole('radiogroup')).toBeNull()
    expect(screen.queryByLabelText('Close browser')).toBeNull()
    expect(screen.getByLabelText('Address')).toBeTruthy()
  })

  it('picks in the bar’s mode, not the browser’s own', () => {
    const store = fakeStore()
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500)
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    render(<RemoteBrowserView state={STATE} store={store} pointing={pointing()} />)
    const page = screen.getByRole('application')
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 500, 400))
    fireEvent.click(page, { clientX: 250, clientY: 200 })
    width.mockRestore()
    height.mockRestore()
    expect(store.pick).toHaveBeenCalledOnce()
    expect(store.send).not.toHaveBeenCalled()
  })

  it('numbers the next pick after the chat’s notes and says when one is added', () => {
    const store = fakeStore()
    const bar = pointing({
      notes: [{ ...AGENT, id: 'mine', author: 'person' }, AGENT],
    })
    render(
      <RemoteBrowserView
        state={{
          ...STATE,
          draft: {
            id: 'd',
            kind: 'pick',
            box: { x: 1, y: 1, width: 10, height: 10 },
            scroll: { x: 0, y: 0 },
            url: 'https://acme.dev/',
            comment: '',
            target: { kind: 'element', selector: 'a', outerHtml: '<a>Go</a>' },
          },
        }}
        store={store}
        pointing={bar}
      />,
    )
    expect(screen.getByText('Pick 2')).toBeTruthy()
    expect(screen.getAllByText('“Go” link').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Add to message' }))
    expect(store.addDraft).toHaveBeenCalledExactlyOnceWith('')
    expect(bar.onNoteAdded).toHaveBeenCalledOnce()
  })
})

describe('RemoteBrowserView watching the agent', () => {
  it('draws the agent’s pointer on what it picks, mapped onto the frame as drawn', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500)
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    const view = render(
      <RemoteBrowserView
        state={{
          ...STATE,
          agentActivity: {
            sessionId: 's',
            action: 'picking',
            phase: 'start',
            rect: { x: 100, y: 200, width: 80, height: 40 },
          },
        }}
        store={fakeStore()}
      />,
    )
    width.mockRestore()
    height.mockRestore()
    const pointer = view.container.querySelector<HTMLElement>('[data-agent-pointer]')!
    expect(pointer.style.left).toBe('70px')
    expect(pointer.style.top).toBe('110px')
  })

  it('draws no agent on the page while it does nothing', () => {
    const view = render(<RemoteBrowserView state={STATE} store={fakeStore()} />)
    expect(view.container.querySelector('[data-agent-pointer]')).toBeNull()
  })
})

describe('RemoteBrowserView badge of who drives', () => {
  const agentPage: RemoteBrowserState = {
    ...STATE,
    sessions: [{ ...STATE.sessions[0], holder: { kind: 'agent', runId: 'r' } }],
  }

  it('says Agent driving while the agent drives its page now', () => {
    render(<RemoteBrowserView state={agentPage} store={fakeStore()} agentDriving />)
    expect(screen.getByText('Agent driving')).toBeTruthy()
    expect(screen.queryByText('Agent’s page')).toBeNull()
    expect(screen.getByRole('button', { name: 'Take over' })).toBeTruthy()
  })

  it('names the agent’s page quietly once it is idle there', () => {
    render(<RemoteBrowserView state={agentPage} store={fakeStore()} />)
    expect(screen.getByText('Agent’s page')).toBeTruthy()
    expect(screen.queryByText('Agent driving')).toBeNull()
    expect(screen.getByRole('button', { name: 'Take over' })).toBeTruthy()
  })

  it('says the person drives their own page', () => {
    render(<RemoteBrowserView state={STATE} store={fakeStore()} agentDriving />)
    expect(screen.getByText('You’re driving')).toBeTruthy()
  })
})
