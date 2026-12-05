import { describe, expect, it } from 'vitest'
import type {
  FeatureRequest,
  ProcessManagerCauseOffer,
  ProcessManagerHold,
  ProcessRun,
} from 'thefactory-tools/types'

import { processStopCauseRequestId, processStopCauseView } from './processStopCause'
import type { ProcessStopCauseInput, ProcessStopCausePending } from './processStopCauseTypes'

const PARKED = 1_700_000_000_000

const offer = (over: Partial<ProcessManagerCauseOffer> = {}): ProcessManagerCauseOffer => ({
  runId: 'r1',
  parkedAt: PARKED,
  at: PARKED + 10,
  cause: {
    projectId: 'ui',
    kind: 'file',
    missing: 'StatusChip must accept a tone prop',
    evidence: "TS2322: Property 'tone' does not exist on StatusChip",
    path: 'src/web/StatusChip.tsx',
  },
  ...over,
})

const hold = (over: Partial<ProcessManagerHold> = {}): ProcessManagerHold => ({
  runId: 'r1',
  parkedAt: PARKED,
  dependsOn: { kind: 'feature-request', requestId: 'fr1', projectId: 'ui' },
  resume: 'retry',
  why: 'Waits on the fix in ui',
  at: PARKED + 20,
  ...over,
})

const parked = (id: string, parkedAt = PARKED): Pick<ProcessRun, 'id' | 'park'> => ({
  id,
  park: { reason: 'step-failed', stepId: 'verify', message: 'Checks failed', parkedAt },
})

type Request = NonNullable<ProcessStopCauseInput['request']>

const request = (over: Partial<FeatureRequest> = {}): Request =>
  ({
    id: 'fr1',
    title: 'Let StatusChip take a tone',
    status: 'in_progress',
    targetProjectId: 'ui',
    ...over,
  }) as Request

const titles: Record<string, string> = { ui: 'Factory UI' }
const projectTitle = (id: string) => titles[id]

const requestChat = {
  type: 'FEATURE_REQUEST',
  projectId: 'ui',
  featureRequestId: 'fr1',
} as const

describe('processStopCauseView', () => {
  it('offers both moves while the run waits at the stop the cause was found on', () => {
    const view = processStopCauseView({
      root: { manager: { causeOffer: offer() } },
      holder: parked('r1'),
      projectTitle,
    })
    expect(view).toEqual({
      state: 'offer',
      projectId: 'ui',
      projectTitle: 'Factory UI',
      heading: 'Caused in Factory UI',
      missing: 'StatusChip must accept a tone prop',
      evidence: "TS2322: Property 'tone' does not exist on StatusChip",
      moves: [
        {
          move: 'fix-inline',
          label: 'Fix it here',
          detail:
            'Work it now in a Factory UI chat. Every change asks you; its sign-off merges it.',
        },
        {
          move: 'request-from-project',
          label: 'Ask Factory UI',
          detail: 'Send Factory UI a request; it works it its own way.',
        },
      ],
      footnote: 'Either way the run waits and goes on by itself once it is delivered.',
    })
  })

  it('offers it on a nested run’s stop, the project named by id without a title', () => {
    const view = processStopCauseView({
      root: {
        manager: {
          causeOffer: offer({ runId: 'child', cause: { ...offer().cause, projectId: 'docs' } }),
        },
      },
      holder: parked('child'),
    })
    expect(view).toMatchObject({ state: 'offer', projectTitle: 'docs', heading: 'Caused in docs' })
  })

  it('is nothing for an offer made on an older stop or another run’s', () => {
    const root = { manager: { causeOffer: offer() } }
    expect(processStopCauseView({ root, holder: parked('r1', PARKED + 99) })).toBeUndefined()
    expect(processStopCauseView({ root, holder: parked('other') })).toBeUndefined()
    expect(processStopCauseView({ root, holder: { id: 'r1' } })).toBeUndefined()
    expect(processStopCauseView({ root: { manager: {} }, holder: parked('r1') })).toBeUndefined()
    expect(processStopCauseView({ root: undefined, holder: undefined })).toBeUndefined()
  })

  it('waits on the request that fixes it here, with its chat', () => {
    const view = processStopCauseView({
      root: { manager: { causeOffer: offer(), hold: hold() } },
      holder: parked('r1'),
      request: request({
        handling: { work: { mode: 'chat', chatContextId: '/projects/ui/feature-requests/fr1' } },
      } as Partial<FeatureRequest>),
      projectTitle,
    })
    expect(view).toEqual({
      state: 'waiting',
      projectId: 'ui',
      projectTitle: 'Factory UI',
      heading: 'Waiting on Factory UI',
      detail: 'Goes on by itself once the request is delivered.',
      pending: false,
      request: {
        title: 'Let StatusChip take a tone',
        status: { label: expect.any(String), tone: expect.any(String) },
        opens: requestChat,
      },
      chat: {
        label: 'Open Factory UI chat',
        opens: requestChat,
      },
    })
  })

  it('waits on a request the project works its own way, with no chat', () => {
    const view = processStopCauseView({
      root: { manager: { causeOffer: offer(), hold: hold() } },
      holder: parked('r1'),
      request: request({ status: 'accepted' }),
      projectTitle,
    })
    expect(view).toMatchObject({ state: 'waiting', request: { opens: requestChat } })
    expect(view && 'chat' in view).toBe(false)
  })

  it('names the request by what the run needs until its record is read', () => {
    const view = processStopCauseView({
      root: { manager: { causeOffer: offer(), hold: hold() } },
      holder: parked('r1'),
    })
    expect(view).toMatchObject({
      state: 'waiting',
      request: { title: 'StatusChip must accept a tone prop', opens: requestChat },
    })
    expect(view?.state === 'waiting' && view.request.status).toBeUndefined()
  })

  it('reads a delivered request as carrying on', () => {
    const view = processStopCauseView({
      root: { manager: { causeOffer: offer(), hold: hold() } },
      holder: parked('r1'),
      request: request({ status: 'completed' }),
      projectTitle,
    })
    expect(view).toMatchObject({
      state: 'delivered',
      heading: 'Delivered — carrying on',
      detail: 'Factory UI delivered it. The run goes on in a few minutes.',
    })
  })

  it('offers the moves again once the request was declined or failed', () => {
    for (const status of ['rejected', 'failed'] as const) {
      const view = processStopCauseView({
        root: { manager: { causeOffer: offer(), hold: hold() } },
        holder: parked('r1'),
        request: request({ status }),
      })
      expect(view?.state).toBe('offer')
    }
  })

  it('ignores a hold on another stop', () => {
    const view = processStopCauseView({
      root: { manager: { causeOffer: offer(), hold: hold({ parkedAt: PARKED - 5 }) } },
      holder: parked('r1'),
    })
    expect(view?.state).toBe('offer')
  })

  describe('a move just taken', () => {
    const pending = (over: Partial<ProcessStopCausePending> = {}): ProcessStopCausePending => ({
      runId: 'r1',
      parkedAt: PARKED,
      move: 'fix-inline',
      ...over,
    })

    it('waits at once while the move is on its way, the request not opened yet', () => {
      const view = processStopCauseView({
        root: { manager: { causeOffer: offer() } },
        holder: parked('r1'),
        pending: pending(),
        projectTitle,
      })
      expect(view).toEqual({
        state: 'waiting',
        projectId: 'ui',
        projectTitle: 'Factory UI',
        heading: 'Waiting on Factory UI',
        detail: 'Goes on by itself once the request is delivered.',
        pending: true,
        request: {
          title: 'StatusChip must accept a tone prop',
          status: { label: 'Sending', tone: 'queued' },
        },
      })
    })

    it('opens the request and the chat the move answered with before the hold is read', () => {
      const view = processStopCauseView({
        root: { manager: { causeOffer: offer() } },
        holder: parked('r1'),
        pending: pending({
          taken: {
            runId: 'r1',
            requestId: 'fr1',
            projectId: 'ui',
            chatContextId: '/projects/ui/feature-requests/fr1',
            message: 'Fixing it in ui',
          },
        }),
      })
      expect(view).toMatchObject({
        state: 'waiting',
        pending: true,
        request: { opens: requestChat },
        chat: { label: 'Open ui chat' },
      })
    })

    it('is ignored once the run stopped somewhere else', () => {
      const view = processStopCauseView({
        root: { manager: { causeOffer: offer() } },
        holder: parked('r1'),
        pending: pending({ parkedAt: PARKED - 1 }),
      })
      expect(view?.state).toBe('offer')
    })
  })
})

describe('processStopCauseRequestId', () => {
  const root = { manager: { causeOffer: offer(), hold: hold() } }

  it('is the request the hold on the stop waits on', () => {
    expect(processStopCauseRequestId(root, parked('r1'))).toBe('fr1')
  })

  it('is the request a move just took when nothing holds yet', () => {
    const pending: ProcessStopCausePending = {
      runId: 'r1',
      parkedAt: PARKED,
      move: 'request-from-project',
      taken: { runId: 'r1', requestId: 'fr2', projectId: 'ui', message: 'Asked ui' },
    }
    expect(
      processStopCauseRequestId({ manager: { causeOffer: offer() } }, parked('r1'), pending),
    ).toBe('fr2')
  })

  it('is nothing for a hold on another stop or a hold on another kind of work', () => {
    expect(processStopCauseRequestId(root, parked('r1', PARKED + 1))).toBeUndefined()
    const onRun = { manager: { hold: hold({ dependsOn: { kind: 'run', runId: 'x' } }) } }
    expect(processStopCauseRequestId(onRun, parked('r1'))).toBeUndefined()
  })
})
