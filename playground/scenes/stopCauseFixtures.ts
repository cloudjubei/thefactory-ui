import type {
  FeatureRequest,
  ProcessManagerCauseOffer,
  ProcessManagerHold,
  ProcessRun,
} from 'thefactory-tools/types'
import type { ProcessStopCauseInput } from 'thefactory-ui/headless'

const PARKED = Date.parse('2026-12-05T10:00:00Z')

const holder: Pick<ProcessRun, 'id' | 'park'> = {
  id: 'run-stop-cause',
  park: {
    reason: 'step-failed',
    stepId: 'verify',
    message: 'Checks failed: 3 type errors',
    parkedAt: PARKED,
  },
}

const offer: ProcessManagerCauseOffer = {
  runId: holder.id,
  parkedAt: PARKED,
  at: PARKED + 30_000,
  cause: {
    projectId: 'thefactory-ui',
    kind: 'file',
    missing: 'StatusChip must take a tone prop',
    evidence: "TS2322: Property 'tone' does not exist on type 'StatusChipProps'.",
    path: 'src/web/compound/chips/StatusChip.tsx',
  },
}

const hold: ProcessManagerHold = {
  runId: holder.id,
  parkedAt: PARKED,
  dependsOn: { kind: 'feature-request', requestId: 'fr-stop-cause', projectId: 'thefactory-ui' },
  resume: 'retry',
  why: 'You chose to fix it in thefactory-ui.',
  at: PARKED + 90_000,
}

type Request = NonNullable<ProcessStopCauseInput['request']>

const request = (status: FeatureRequest['status']): Request =>
  ({
    id: 'fr-stop-cause',
    title: 'Let StatusChip take a tone',
    status,
    targetProjectId: 'thefactory-ui',
    handling: {
      work: {
        mode: 'chat',
        chatContextId: '/projects/thefactory-ui/feature-requests/fr-stop-cause',
      },
    },
  }) as Request

const projectTitle = (id: string) => (id === 'thefactory-ui' ? 'Factory UI' : undefined)

/** The step the stop is at, as the stop card's chip names it. */
export const STOP_CAUSE_STEP = 'Verify'

/** The three states of a stop caused in another project, on fixed data. */
export const STOP_CAUSE_CASES = {
  offer: { root: { manager: { causeOffer: offer } }, holder, projectTitle },
  held: {
    root: { manager: { causeOffer: offer, hold } },
    holder,
    request: request('in_progress'),
    projectTitle,
  },
  delivered: {
    root: { manager: { causeOffer: offer, hold } },
    holder,
    request: request('completed'),
    projectTitle,
  },
} satisfies Record<string, ProcessStopCauseInput>

export type StopCauseCase = keyof typeof STOP_CAUSE_CASES
