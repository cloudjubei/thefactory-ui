import { describe, expect, it } from 'vitest'

import { testSessionDisplay } from './testSessionView'
import { TEST_SESSION_COPY, TEST_SESSION_SHOWN_LINES } from './testSessionViewConstants'
import type {
  TestSession,
  TestSessionPart,
  TestSessionState,
  TestSessionView,
} from './testSessionViewTypes'

const session = (over: Partial<TestSession> = {}): TestSession => ({
  key: 'run-1',
  runId: 'run-1',
  status: 'running',
  startedAt: 1,
  url: 'http://127.0.0.1:4100',
  parts: [],
  environment: 'dev',
  terms: [],
  log: { lines: [], errors: 0, warnings: 0, feature: 0, read: 0 },
  proof: [],
  ...over,
})

const view = (over: Partial<TestSessionView> = {}): TestSessionView => ({
  runId: 'run-1',
  key: 'run-1',
  offered: true,
  ...over,
})

const URL_OF_APP = 'http://127.0.0.1:4100'
const appPart = (over: Partial<TestSessionPart> = {}): TestSessionPart => ({
  role: 'app',
  project: 'demo-app',
  url: URL_OF_APP,
  ref: 'abc',
  sha: 'abc',
  fakeData: 'app-fixture:tests/app-fixture.json#0123456789ab',
  ...over,
})

const state = (over: Partial<TestSessionState> = {}): TestSessionState => ({
  view: view(),
  ...over,
})

describe('testSessionDisplay', () => {
  it('shows nothing before the session is read', () => {
    expect(testSessionDisplay({ view: undefined })).toBeUndefined()
  })

  it('offers a start before any session, with nothing found yet', () => {
    const display = testSessionDisplay(state())
    expect(display).toMatchObject({
      title: TEST_SESSION_COPY.title,
      headline: TEST_SESSION_COPY.idle,
      tone: 'empty',
      action: { kind: 'start', label: TEST_SESSION_COPY.start, busy: false },
      counts: [],
      showsFindings: false,
    })
    expect(display?.open).toBeUndefined()
    expect(display?.detail).toBeUndefined()
  })

  it('shows nothing for a run with nothing to serve and no session', () => {
    expect(
      testSessionDisplay(state({ view: view({ offered: false, reason: 'No serve stack.' }) })),
    ).toBeUndefined()
  })

  it('shows starting at once when the person pressed start, before the backend answers', () => {
    const display = testSessionDisplay(state({ pending: 'start' }))
    expect(display).toMatchObject({
      headline: TEST_SESSION_COPY.starting,
      tone: 'working',
      action: { kind: 'stop', busy: true },
    })
  })

  it('shows a running session: the app to open, the data, the counts, the latest lines and the proof newest first', () => {
    const lines = Array.from({ length: TEST_SESSION_SHOWN_LINES + 3 }, (_, i) => ({
      role: i % 2 ? 'backend' : 'web',
      kind: (['error', 'warning', 'feature'] as const)[i % 3] ?? 'error',
      text: `line ${i}`,
      at: i,
    }))
    const display = testSessionDisplay(
      state({
        view: view({
          session: session({
            log: { lines, errors: 5, warnings: 5, feature: 5, read: 90 },
            proof: [
              {
                id: 'p1',
                kind: 'record',
                label: 'reminders 42',
                source: 'Data · getItem',
                environment: 'dev',
                at: 1,
              },
              {
                id: 'p2',
                kind: 'event',
                label: 'reminder.sent',
                detail: '{"id":42}',
                source: 'backend trail',
                at: 2,
              },
            ],
          }),
        }),
      }),
    )
    expect(display).toMatchObject({
      headline: TEST_SESSION_COPY.running,
      tone: 'done',
      detail: TEST_SESSION_COPY.data('dev'),
      open: { href: 'http://127.0.0.1:4100', label: TEST_SESSION_COPY.open },
      action: { kind: 'stop', label: TEST_SESSION_COPY.stop, busy: false },
      showsFindings: true,
      linesHidden: 3,
    })
    expect(display?.counts).toEqual([
      { key: 'error', label: TEST_SESSION_COPY.errors, value: 5, tone: 'stuck' },
      { key: 'warning', label: TEST_SESSION_COPY.warnings, value: 5, tone: 'blocked' },
      { key: 'feature', label: TEST_SESSION_COPY.feature, value: 5, tone: 'done' },
    ])
    expect(display?.lines).toHaveLength(TEST_SESSION_SHOWN_LINES)
    expect(display?.lines.at(-1)).toMatchObject({
      text: `line ${TEST_SESSION_SHOWN_LINES + 2}`,
      role: 'web',
      kindLabel: 'Change',
      tone: 'done',
    })
    expect(display?.lines[0]?.key).not.toBe(display?.lines[1]?.key)
    expect(display?.proof).toEqual([
      {
        key: 'p2',
        kindLabel: TEST_SESSION_COPY.event,
        label: 'reminder.sent',
        detail: '{"id":42}',
        meta: `backend trail · ${TEST_SESSION_COPY.noEnvironment}`,
      },
      {
        key: 'p1',
        kindLabel: TEST_SESSION_COPY.record,
        label: 'reminders 42',
        meta: 'Data · getItem · dev',
      },
    ])
  })

  it('shows a session still starting as the backend says, with no app to open yet', () => {
    const display = testSessionDisplay(
      state({ view: view({ session: session({ status: 'starting', url: undefined }) }) }),
    )
    expect(display).toMatchObject({
      headline: TEST_SESSION_COPY.starting,
      action: { kind: 'stop', busy: false },
    })
    expect(display?.open).toBeUndefined()
  })

  it('shows stopping at once when the person confirmed a stop', () => {
    const display = testSessionDisplay(
      state({ pending: 'stop', view: view({ session: session() }) }),
    )
    expect(display).toMatchObject({
      headline: TEST_SESSION_COPY.stopping,
      tone: 'working',
      action: { kind: 'stop', busy: true },
    })
    expect(display?.open).toBeUndefined()
  })

  it('offers a start again once stopped, saying why when nobody asked', () => {
    const display = testSessionDisplay(
      state({
        view: view({
          session: session({
            status: 'stopped',
            problem: 'The run ended.',
            environment: undefined,
          }),
        }),
      }),
    )
    expect(display).toMatchObject({
      headline: TEST_SESSION_COPY.stopped,
      tone: 'empty',
      detail: 'The run ended.',
      action: { kind: 'start', label: TEST_SESSION_COPY.startAgain },
      showsFindings: true,
    })
  })

  it('names no data environment when the session has none', () => {
    const display = testSessionDisplay(
      state({ view: view({ session: session({ status: 'stopped', environment: undefined }) }) }),
    )
    expect(display?.detail).toBe(TEST_SESSION_COPY.noData)
  })

  it('says why it failed, and offers to start again', () => {
    const display = testSessionDisplay(
      state({ view: view({ session: session({ status: 'failed', problem: 'build broke' }) }) }),
    )
    expect(display).toMatchObject({
      headline: TEST_SESSION_COPY.failed,
      tone: 'stuck',
      detail: 'build broke',
      action: { kind: 'start' },
    })
  })

  it('keeps a session of a run that ended on view, with no start, and the error of the last ask', () => {
    const display = testSessionDisplay(
      state({
        view: view({
          offered: false,
          reason: 'This run has ended.',
          session: session({ status: 'stopped' }),
        }),
        error: TEST_SESSION_COPY.startFailed,
      }),
    )
    expect(display?.action).toBeUndefined()
    expect(display?.error).toBe(TEST_SESSION_COPY.startFailed)
    expect(display?.showsFindings).toBe(true)
  })

  it('shows the helper gathering, with the way to its chat', () => {
    const chatContext = {
      type: 'PROJECT_TOPIC',
      projectId: 'be',
      topicId: 'test-session-run-1',
    } as never
    const display = testSessionDisplay(
      state({
        view: view({
          session: session({ helper: { chatContext, chatContextId: 'c', status: 'gathering' } }),
        }),
      }),
    )
    expect(display?.helper).toEqual({
      label: TEST_SESSION_COPY.helperGathering,
      tone: 'working',
      chat: { context: chatContext, chatContextId: 'c' },
      openLabel: TEST_SESSION_COPY.openChat,
    })
  })

  it.each([
    ['stopped', TEST_SESSION_COPY.helperStopped, 'empty', undefined],
    ['not-started', TEST_SESSION_COPY.helperNotStarted, 'stuck', 'No agent to start.'],
  ] as const)('shows a helper %s, with why', (status, label, tone, problem) => {
    const chatContext = { type: 'PROJECT_TOPIC', projectId: 'be', topicId: 't' } as never
    const display = testSessionDisplay(
      state({
        view: view({
          session: session({
            status: 'stopped',
            helper: { chatContext, chatContextId: 'c', status, ...(problem ? { problem } : {}) },
          }),
        }),
      }),
    )
    expect(display?.helper).toEqual({
      label,
      tone,
      chat: { context: chatContext, chatContextId: 'c' },
      openLabel: TEST_SESSION_COPY.openChat,
      ...(problem ? { detail: problem } : {}),
    })
  })

  it('shows no helper before one was started', () => {
    expect(
      testSessionDisplay(state({ view: view({ session: session() }) }))?.helper,
    ).toBeUndefined()
  })

  it('offers the helper’s model chip only beside a start', () => {
    expect(testSessionDisplay(state())?.picksAgent).toBe(true)
    expect(
      testSessionDisplay(state({ view: view({ session: session({ status: 'failed' }) }) }))
        ?.picksAgent,
    ).toBe(true)
    expect(testSessionDisplay(state({ view: view({ session: session() }) }))?.picksAgent).toBe(
      false,
    )
    expect(testSessionDisplay(state({ pending: 'start' }))?.picksAgent).toBe(false)
    expect(
      testSessionDisplay(
        state({ view: view({ offered: false, session: session({ status: 'stopped' }) }) }),
      )?.picksAgent,
    ).toBe(false)
  })

  it('lets a session of a run that ended still be stopped', () => {
    const display = testSessionDisplay(
      state({ view: view({ offered: false, session: session() }) }),
    )
    expect(display?.action).toMatchObject({ kind: 'stop' })
  })

  describe('an app served on its project’s own fake backend', () => {
    const served = (over: Partial<TestSessionPart> = {}, on: Partial<TestSession> = {}) =>
      testSessionDisplay({
        view: view({
          session: session({
            parts: [appPart({ role: 'web', fakeData: 'routes:tests/fake.json#0123', ...over })],
            ...on,
          }),
        }),
      })

    it('says its data is fake, on any fake backend, and never names the environment', () => {
      for (const fakeData of ['routes:tests/fake.json#0123', 'fake:serve'])
        expect(served({ fakeData })?.detail).toBe('Data: fake — the project’s own fake backend')
    })

    it('names the state its fake data is in', () => {
      expect(served({ fakeDataState: 'crowded' })?.detail).toBe(
        'Data: fake — the project’s own fake backend · crowded',
      )
    })

    it('says so still once stopped, with its helper and the pick of its agent as ever', () => {
      const display = served({}, { status: 'stopped' })
      expect(display?.detail).toBe('Data: fake — the project’s own fake backend')
      expect(display?.picksAgent).toBe(true)
    })

    it('never says it of data the served part does not call fake', () => {
      expect(served({ fakeData: undefined })?.detail).toBe('Data: dev')
      expect(served({}, { status: 'starting', url: undefined, parts: [] })?.detail).toBe(
        'Data: dev',
      )
      const other = appPart({ role: 'backend', url: 'http://127.0.0.1:4101', fakeData: 'fake' })
      expect(
        served({}, { parts: [other, appPart({ role: 'web', fakeData: undefined })] })?.detail,
      ).toBe('Data: dev')
    })
  })

  describe('an App build on its fixtures', () => {
    const appDisplay = (part: Partial<TestSessionPart>, over: Partial<TestSession> = {}) =>
      testSessionDisplay(
        state({
          view: view({
            session: session({ environment: undefined, parts: [appPart(part)], ...over }),
          }),
        }),
      )

    it('says its data is fake', () => {
      expect(appDisplay({})?.detail).toBe('Data: fake — App fixtures')
    })

    it('names the state its fixtures are in, and never the base one', () => {
      expect(appDisplay({ fakeDataState: 'crowded' })?.detail).toBe(
        'Data: fake — App fixtures · crowded',
      )
      expect(appDisplay({ fakeDataState: 'base' })?.detail).toBe('Data: fake — App fixtures')
    })

    it('never calls the data fake when the App declares no fixture', () => {
      const detail = appDisplay({ fakeData: 'app-fixture:none' })?.detail
      expect(detail).toBe(TEST_SESSION_COPY.noFixture)
      expect(detail).not.toContain('fake')
    })

    it('says so of a stopped one too, and still says why one was stopped', () => {
      expect(appDisplay({}, { status: 'stopped' })?.detail).toBe('Data: fake — App fixtures')
      expect(appDisplay({}, { status: 'stopped', problem: 'The run ended.' })?.detail).toBe(
        'The run ended.',
      )
    })

    it('reads the part a person opens, not another part of the product', () => {
      const web = appPart({ role: 'web', fakeData: undefined })
      const other = appPart({ url: 'http://127.0.0.1:4101' })
      const display = testSessionDisplay(
        state({ view: view({ session: session({ parts: [other, web] }) }) }),
      )
      expect(display?.detail).toBe(TEST_SESSION_COPY.data('dev'))
    })

    it.each(['app-fixture:tests/app-fixture.json#0123456789ab', 'app-fixture:none'])(
      'shows no helper and offers no agent for one, on %s',
      (fakeData) => {
        const helper = {
          chatContext: { type: 'PROJECT_TOPIC', projectId: 'p', topicId: 't' } as never,
          chatContextId: 'c',
          status: 'stopped' as const,
        }
        const display = appDisplay({ fakeData }, { status: 'stopped', helper })
        expect(display?.helper).toBeUndefined()
        expect(display?.picksAgent).toBe(false)
        expect(display?.action).toMatchObject({
          kind: 'start',
          label: TEST_SESSION_COPY.startAgain,
        })
      },
    )

    it('keeps Open app and Stop as they are', () => {
      expect(appDisplay({})).toMatchObject({
        open: { href: URL_OF_APP, label: TEST_SESSION_COPY.open },
        action: { kind: 'stop', label: TEST_SESSION_COPY.stop, busy: false },
      })
    })
  })

  describe('an App build the view names before any part is up', () => {
    const FIXTURE = 'app-fixture:tests/app-fixture.json#0123456789ab'
    const named = (
      appBuild: TestSessionView['appBuild'],
      over: Partial<TestSessionState> = {},
      kept?: Partial<TestSession>,
    ) =>
      testSessionDisplay(
        state({
          view: view({
            ...(appBuild ? { appBuild } : {}),
            ...(kept
              ? {
                  session: session({ url: undefined, parts: [], environment: undefined, ...kept }),
                }
              : {}),
          }),
          ...over,
        }),
      )

    it('says what its data would be before the first start, with no agent to pick', () => {
      expect(named({ fakeData: FIXTURE, fakeDataState: 'crowded' })).toMatchObject({
        headline: TEST_SESSION_COPY.idle,
        detail: 'Data: fake — App fixtures · crowded',
        picksAgent: false,
        action: { kind: 'start', label: TEST_SESSION_COPY.start },
      })
      expect(named({ fakeData: 'app-fixture:none' })?.detail).toBe(TEST_SESSION_COPY.noFixture)
    })

    it('says it while starting: on the press, and as the backend builds it', () => {
      expect(named({ fakeData: FIXTURE }, { pending: 'start' })?.detail).toBe(
        TEST_SESSION_COPY.fakeData,
      )
      expect(named({ fakeData: FIXTURE }, {}, { status: 'starting' })?.detail).toBe(
        TEST_SESSION_COPY.fakeData,
      )
    })

    it('offers no agent and shows no helper after a failed start, and says why it failed', () => {
      expect(
        named({ fakeData: FIXTURE }, {}, { status: 'failed', problem: 'Could not serve it.' }),
      ).toMatchObject({ detail: 'Could not serve it.', picksAgent: false })
    })

    it('says why the fixture it declares would refuse a start', () => {
      expect(named({ problem: 'states.crowded is no map.' })?.detail).toBe(
        'states.crowded is no map.',
      )
    })

    it('says nothing of data it was not told of', () => {
      expect(named({})?.detail).toBeUndefined()
      expect(named({})?.picksAgent).toBe(false)
    })

    it('goes by the part that is served once one is up', () => {
      const up = { status: 'running' as const, url: URL_OF_APP }
      expect(
        named({ fakeData: FIXTURE }, {}, { ...up, parts: [appPart({ fakeDataState: 'empty' })] })
          ?.detail,
      ).toBe('Data: fake — App fixtures · empty')
    })
  })
})
