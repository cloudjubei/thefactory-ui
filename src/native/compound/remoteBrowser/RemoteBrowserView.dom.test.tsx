import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppNote, AppPagePointing } from '../../../headless/utils/appNotesTypes'
import { REMOTE_BROWSER_EMPTY_STATE } from '../../../headless/utils/remoteBrowserConstants'
import type { RemoteBrowserStore } from '../../../headless/utils/remoteBrowserStore'
import type { RemoteBrowserState } from '../../../headless/utils/remoteBrowserTypes'
import RemoteBrowserView from './RemoteBrowserView'

vi.mock(
  'react-native',
  async () => (await import('../chat/appNoteTestMocks')).appNoteReactNativeMock,
)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({ IconChevronLeft: () => null, IconRefresh: () => null }))
vi.mock('../../primitives/Alert', () => ({ default: () => null }))
vi.mock('../../primitives/Button', () => ({ Button: () => null }))
vi.mock('../../primitives/IconButton', () => ({
  default: ({ accessibilityLabel }: { accessibilityLabel: string }) => (
    <button aria-label={accessibilityLabel} />
  ),
}))
vi.mock('../../primitives/Input', () => ({
  Input: ({ accessibilityLabel }: { accessibilityLabel: string }) => (
    <input aria-label={accessibilityLabel} />
  ),
}))
vi.mock('../../primitives/Skeleton', () => ({ default: () => null }))
vi.mock('../../primitives/Spinner', () => ({ default: () => null }))
vi.mock('../chips/ToneBadge', () => ({
  default: ({ label }: { label: string }) => <span>{label}</span>,
}))
vi.mock('../chat/NoteForAgentSheet', () => ({
  default: ({
    isOpen,
    title,
    where,
    onAdd,
  }: {
    isOpen: boolean
    title: string
    where: string
    onAdd: (note: string) => void
  }): ReactNode =>
    isOpen ? (
      <div>
        <span>{title}</span>
        <span>{where}</span>
        <button onClick={() => onAdd('Bigger')}>Add</button>
      </div>
    ) : null,
}))

vi.mock('./PageTypeRow', () => ({
  default: ({ live, onSend }: { live: boolean; onSend: (input: unknown) => void }) => (
    <button
      data-testid="type-row"
      disabled={!live}
      onClick={() => onSend({ kind: 'text', text: 'hi' })}
    />
  ),
}))
vi.mock('./AgentOnPage', () => ({
  default: ({ mark }: { mark: { action: string } | null }) =>
    mark ? <div data-testid="agent-on-page">{mark.action}</div> : null,
}))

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
  draft: {
    id: 'd',
    kind: 'pick',
    box: { x: 1, y: 1, width: 10, height: 10 },
    scroll: { x: 0, y: 0 },
    url: 'https://acme.dev/',
    comment: '',
    target: { kind: 'element', selector: 'a', outerHtml: '<a>Go</a>' },
  },
}

const MINE: AppNote = {
  id: 'mine',
  projectId: 'p',
  comment: '',
  targets: [{ kind: 'element', selector: 'a', outerHtml: '<a>Go</a>' }],
  source: { kind: 'website', url: 'https://acme.dev/' },
}

describe('native RemoteBrowserView pointing from outside', () => {
  it('has no modes or Close, numbers the next pick after the chat’s notes, and says when one is added', () => {
    const store = {
      resize: vi.fn(),
      addDraft: vi.fn(),
      cancelDraft: vi.fn(),
    } as unknown as RemoteBrowserStore
    const pointing: AppPagePointing = {
      mode: 'pick',
      options: APP_POINTING_DEFAULT_OPTIONS,
      notes: [MINE, { ...MINE, id: 'agent', author: 'agent' }],
      onNoteAdded: vi.fn(),
    }
    render(<RemoteBrowserView state={STATE} store={store} pointing={pointing} />)
    expect(screen.queryByLabelText('Close browser')).toBeNull()
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.getByText('Pick 2')).toBeTruthy()
    expect(screen.getByText('“Go” link · acme.dev')).toBeTruthy()
    fireEvent.click(screen.getByText('Add'))
    expect(store.addDraft).toHaveBeenCalledExactlyOnceWith('Bigger')
    expect(pointing.onNoteAdded).toHaveBeenCalledOnce()
  })
})

describe('native RemoteBrowserView watching the agent', () => {
  const store = { resize: vi.fn(), cancelDraft: vi.fn() } as unknown as RemoteBrowserStore
  const live: RemoteBrowserState = {
    ...STATE,
    draft: null,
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

  it('draws what the agent does on the page shown', () => {
    render(
      <RemoteBrowserView
        state={{
          ...live,
          agentActivity: { sessionId: 's', action: 'reading', phase: 'start' },
        }}
        store={store}
      />,
    )
    expect(screen.getByTestId('agent-on-page').textContent).toBe('reading')
  })

  it('draws no agent while it does nothing', () => {
    render(<RemoteBrowserView state={live} store={store} />)
    expect(screen.queryByTestId('agent-on-page')).toBeNull()
  })

  it('says Agent driving only while the agent drives its page, else names it quietly', () => {
    const agentPage: RemoteBrowserState = {
      ...live,
      sessions: [{ ...live.sessions[0], holder: { kind: 'agent', runId: 'r' } }],
    }
    const view = render(<RemoteBrowserView state={agentPage} store={store} agentDriving />)
    expect(screen.getByText('Agent driving')).toBeTruthy()
    view.rerender(<RemoteBrowserView state={agentPage} store={store} />)
    expect(screen.getByText('Agent’s page')).toBeTruthy()
    expect(screen.queryByText('Agent driving')).toBeNull()
    view.rerender(<RemoteBrowserView state={live} store={store} agentDriving />)
    expect(screen.getByText('You’re driving')).toBeTruthy()
  })
})

describe('typing on the page', () => {
  const show = (state: Partial<RemoteBrowserState>, props: { toolbar?: boolean } = {}) => {
    const send = vi.fn()
    render(
      <RemoteBrowserView
        state={{ ...STATE, draft: null, ...state }}
        store={{ send } as unknown as RemoteBrowserStore}
        {...props}
      />,
    )
    return send
  }

  it('sends what is typed under the page to it while the person browses', () => {
    const send = show({})
    fireEvent.click(screen.getByTestId('type-row'))
    expect(send).toHaveBeenCalledWith({ kind: 'text', text: 'hi' })
  })

  it('waits for the page to be live', () => {
    show({ status: 'opening' })
    expect((screen.getByTestId('type-row') as HTMLButtonElement).disabled).toBe(true)
  })

  it('is away while picking, while the agent drives, with no page, and on a page with no bar', () => {
    show({ mode: 'pick' })
    show({
      sessions: [{ ...STATE.sessions[0]!, holder: { kind: 'agent' } }],
      takenOver: false,
    })
    show({ sessions: [], shownId: null, status: 'idle' })
    show({}, { toolbar: false })
    expect(screen.queryByTestId('type-row')).toBeNull()
  })
})
