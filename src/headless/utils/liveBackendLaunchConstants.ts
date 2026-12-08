import { PROOF_LIVE_RELATED_SPECS_MAX } from 'thefactory-tools/constants'
import type { ProofKind } from 'thefactory-tools/types'

/** The kind the launch card's "Live backend" box switches on and off. */
export const LIVE_BACKEND_PROOF_KIND: ProofKind = 'live-backend'

/** What the launch card's "Live backend" box says. */
export const LIVE_BACKEND_COPY = {
  title: 'Live backend',
  toggle: 'Run live tests',
  cost: 'Calls real providers, so it costs money. The run asks you once before it runs them.',
  overCap: `More than ${PROOF_LIVE_RELATED_SPECS_MAX} live tests cover this change. The run writes one focused live test instead.`,
  off: 'Off. No live tests run for this feature.',
  chipOff: 'Live backend: Off',
  chipOverCap: 'Live backend: 1 new test',
  chip: (specs: number) => `Live backend: ${specs} ${specs === 1 ? 'test' : 'tests'}`,
} as const
