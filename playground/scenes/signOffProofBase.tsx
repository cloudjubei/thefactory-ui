import { signOffBaseStandingRow, type SignOffBaseStandingSource } from 'thefactory-ui/headless'
import SignOffBaseNote from '../../src/web/compound/process/signoff/SignOffBaseNote'
import type { Scene } from '../showcase/types'
import { PROOF_BASE_STATES, PROOF_FRESH, PROOF_STALE } from './signOffProofBaseFixtures'

const noop = () => {}

const note = (source: SignOffBaseStandingSource, resolving = false) => {
  const view = signOffBaseStandingRow(source, 'dev', resolving)
  return (
    <div className="max-w-[560px] rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-3">
      {view ? <SignOffBaseNote view={view} onBringIn={noop} /> : null}
    </div>
  )
}

/**
 * The base a repo's proof ran on, on a sign-off's repo row: "Proven on <sha>",
 * and — once the base moved on since — "Proof older than <base>" with bringing
 * the base in offered while the branch lacks it.
 */
export const SIGN_OFF_PROOF_BASE_SCENES: Scene[] = [
  {
    id: 'sign-off-proof-base',
    title: 'The base a sign-off’s proof ran on',
    component: 'SignOffBaseNote (GroupSignOff, PrFirstDelivery)',
    group: 'Process',
    description:
      'Before its proof and again before its publish, a run whose base moved on brings it in and checks again. Its sign-off says which base the proof ran on, and flags a proof older than the base once the base moved on since, offering to bring it in when the branch lacks it.',
    states: [
      {
        id: 'fresh',
        title: 'Proven on the base it holds',
        description: 'The proof ran on the base’s tip: the line names it, nothing flagged.',
        render: () => note(PROOF_FRESH),
      },
      {
        id: 'held',
        title: 'Proof kept on a base that touched none of the work',
        description:
          'A base brought in before the publish changed none of the work’s files, so the proof was kept: it names the base it ran on and the one it holds on.',
        render: () => note(PROOF_BASE_STATES.held!),
      },
      {
        id: 'stale',
        title: 'Proof older than the base',
        description:
          'The base moved on since the proof ran: flagged, with Bring in dev — the checks and the proof run again and the work comes back here.',
        render: () => note(PROOF_STALE),
      },
      {
        id: 'stale-bringing-in',
        title: 'Bring in dev, pressed',
        description: 'Shown at once while the host takes it: the button working, the flag kept.',
        render: () => note(PROOF_STALE, true),
      },
      {
        id: 'stale-published',
        title: 'Published onto a newer base than proven',
        description:
          'The pull request sits on a newer base than the proof ran on: flagged, with nothing to bring in on the branch.',
        render: () => note(PROOF_BASE_STATES['stale-published']!),
      },
    ],
  },
]
