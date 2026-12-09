import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APP_POINTING_DEFAULT_OPTIONS } from '../../../headless/utils/appNotesConstants'
import type { AppPointing } from '../../../headless/utils/appNotesTypes'
import type { UseReportIssue, UseReportIssueOptions } from '../../../headless/hooks/useReportIssue'
import { REPORT_ISSUE_IDLE } from '../../../headless/utils/reportIssueConstants'
import type {
  ReportIssueState,
  ScreenAccessHost,
  ScreenAccessStatus,
} from '../../../headless/utils/reportIssueTypes'
import type { BrowserRecorderSourcesOptions } from '../../utils/browserRecorder'
import ReportIssueFrame, { type ReportIssueFrameProps } from './ReportIssueFrame'

const seen = vi.hoisted(() => ({
  options: undefined as UseReportIssueOptions | undefined,
  report: undefined as UseReportIssue | undefined,
  sources: undefined as BrowserRecorderSourcesOptions | undefined,
  access: undefined as ScreenAccessHost | undefined,
}))

vi.mock('../../../headless/api/ApiContext', () => ({
  useApi: () => ({ wsState: 'open', client: 'desktop' }),
}))
vi.mock('../../../headless/contexts/createChatsContext', () => ({
  useChats: () => ({ uploadAttachment: async () => '.chat/clip.webm' }),
}))
vi.mock('../../../headless/hooks/useOpenAssistantWith', () => ({
  useOpenAssistantWith: () => async () => undefined,
}))
vi.mock('../../../headless/hooks/useReportIssue', () => ({
  useReportIssue: (options: UseReportIssueOptions) => {
    seen.options = options
    return seen.report
  },
}))
vi.mock('../../../headless/hooks/useAppPointing', () => ({
  useAppPointing: () => ({ bar: pointing(), page: {} }),
}))
vi.mock('./OverseerPointingLayer', () => ({ default: () => null }))
vi.mock('../shortcuts/ReportIssueShortcut', () => ({ ReportIssueShortcut: () => null }))
vi.mock('../../utils/browserRecorder', async (original) => {
  const actual = await original<typeof import('../../utils/browserRecorder')>()
  return {
    ...actual,
    browserRecorderSources: (options: BrowserRecorderSourcesOptions) => {
      seen.sources = options
      return []
    },
  }
})
vi.mock('../../utils/reportIssueHosts', async (original) => {
  const actual = await original<typeof import('../../utils/reportIssueHosts')>()
  return { ...actual, windowScreenAccess: () => seen.access }
})

function pointing(): AppPointing {
  return {
    source: { kind: 'overseer', path: '/projects/p', title: 'Stories' },
    name: 'Stories',
    mode: 'pick',
    onModeChange: () => {},
    options: APP_POINTING_DEFAULT_OPTIONS,
    onOptionsChange: () => {},
    onClose: () => {},
  }
}

function reportIn(state: Partial<ReportIssueState>): UseReportIssue {
  return {
    state: {
      ...REPORT_ISSUE_IDLE,
      context: { type: 'GENERAL', id: 'report' } as ReportIssueState['context'],
      ...state,
    },
    elapsedMs: 0,
    maxClipMs: 300_000,
    starting: false,
    toast: null,
    noteSource: { kind: 'overseer', path: '/projects/p', title: 'Stories' },
    open: vi.fn(),
    close: vi.fn(),
    setNotes: vi.fn(),
    record: vi.fn(),
    stop: vi.fn(),
    mark: vi.fn(),
    setMarkNote: vi.fn(),
    removeMark: vi.fn(),
    tick: vi.fn(),
    setProject: vi.fn(),
    setText: vi.fn(),
    openInAssistant: vi.fn(async () => {}),
  }
}

const reviewing: Partial<ReportIssueState> = {
  phase: 'review',
  recording: { startedAt: 0, durationMs: 4_000, streams: {}, clip: null } as never,
}

function frame(overrides: Partial<ReportIssueFrameProps> = {}) {
  const props: ReportIssueFrameProps = {
    children: <div>Overseer</div>,
    onOpenChat: vi.fn(),
    project: { id: 'p', title: 'TheFactory UI' },
    projects: [{ id: 'p', title: 'TheFactory UI' }],
    screen: 'Stories',
    ...overrides,
  }
  const view = render(<ReportIssueFrame {...props} />)
  return { view, rerender: () => view.rerender(<ReportIssueFrame {...props} />) }
}

function accessSaying(status: ScreenAccessStatus) {
  const access = {
    status: vi.fn(async () => status),
    openSettings: vi.fn(async () => {}),
  }
  seen.access = access
  return access
}

async function recordFails() {
  await act(async () => {
    seen.options?.onRecordFailed?.()
  })
}

class NoResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', NoResizeObserver)
  window.history.pushState({}, '', '/renderer/index.html?x=1#/elsewhere')
  seen.report = reportIn({ phase: 'pointing' })
  seen.access = undefined
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('ReportIssueFrame', () => {
  it('names the screen by the path the shell gives, in the recording, its notes and its page changes', () => {
    frame({ path: '/projects/p/stories' })
    expect(seen.options?.screen()).toEqual({ path: '/projects/p/stories', title: 'Stories' })
    expect(seen.sources?.route?.()).toBe('/projects/p/stories')
  })

  it('names the window’s address when the shell gives no path', () => {
    document.title = 'Overseer window'
    frame({ screen: undefined })
    expect(seen.options?.screen()).toEqual({
      path: '/renderer/index.html?x=1#/elsewhere',
      title: 'Overseer window',
    })
    expect(seen.sources?.route?.()).toBe('/renderer/index.html?x=1#/elsewhere')
  })

  it('follows the path as the shell moves on', () => {
    const view = render(
      <ReportIssueFrame onOpenChat={vi.fn()} projects={[]} path="/projects/p">
        <div />
      </ReportIssueFrame>,
    )
    view.rerender(
      <ReportIssueFrame onOpenChat={vi.fn()} projects={[]} path="/projects/p/runs">
        <div />
      </ReportIssueFrame>,
    )
    expect(seen.options?.screen().path).toBe('/projects/p/runs')
    expect(seen.sources?.route?.()).toBe('/projects/p/runs')
  })

  it('lets a first Record run so the desktop asks for the screen, without reading the setting', () => {
    const access = accessSaying('denied')
    frame()
    const record = screen.getByRole('button', { name: 'Record' }) as HTMLButtonElement
    expect(record.disabled).toBe(false)
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
    expect(access.status).not.toHaveBeenCalled()
    fireEvent.click(record)
    expect(seen.report?.record).toHaveBeenCalledOnce()
  })

  it('offers the setting once Record failed and the desktop may not record the screen', async () => {
    const access = accessSaying('denied')
    frame()
    await recordFails()
    expect(access.status).toHaveBeenCalledOnce()
    expect(screen.getByText('Overseer may not record the screen.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Record' }) as HTMLButtonElement).disabled).toBe(
      false,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Open settings' }))
    expect(access.openSettings).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
    await recordFails()
    expect(access.status).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeTruthy()
  })

  it('offers no setting when Record failed for another reason', async () => {
    const access = accessSaying('granted')
    seen.report = reportIn({ phase: 'pointing', error: 'Permission denied' })
    frame()
    await recordFails()
    expect(access.status).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
    expect(screen.getByRole('alert').textContent).toBe('Permission denied')
  })

  it('offers no setting when the setting cannot be read', async () => {
    seen.access = {
      status: vi.fn(async () => Promise.reject(new Error('no'))),
      openSettings: vi.fn(),
    }
    frame()
    await recordFails()
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
  })

  it('offers no setting on the web, which asks each time', async () => {
    frame()
    await recordFails()
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
  })

  it('offers the setting in the review when Record again failed', async () => {
    const access = accessSaying('denied')
    seen.report = reportIn(reviewing)
    frame()
    await recordFails()
    expect(screen.getByText('Overseer may not record the screen.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open settings' }))
    expect(access.openSettings).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Record again' }))
    expect(seen.report?.record).toHaveBeenCalledOnce()
  })

  it('puts the setting away once a recording starts or the report closes', async () => {
    accessSaying('denied')
    const { rerender } = frame()
    await recordFails()
    seen.report = reportIn({ phase: 'recording' })
    rerender()
    seen.report = reportIn({ phase: 'pointing' })
    rerender()
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
    await recordFails()
    seen.report = reportIn({ phase: 'idle', context: null })
    rerender()
    seen.report = reportIn({ phase: 'pointing' })
    rerender()
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
  })

  it('forgets a setting read after the report closed', async () => {
    let answer: (status: ScreenAccessStatus) => void = () => {}
    seen.access = {
      status: vi.fn(() => new Promise<ScreenAccessStatus>((done) => (answer = done))),
      openSettings: vi.fn(),
    }
    const { rerender } = frame()
    await recordFails()
    seen.report = reportIn({ phase: 'idle', context: null })
    rerender()
    seen.report = reportIn({ phase: 'pointing' })
    rerender()
    await act(async () => answer('denied'))
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull()
  })
})
