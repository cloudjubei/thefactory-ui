import type { ProcessNeedsYouResolution } from 'thefactory-tools/types'
import { processNeedsYouItemId } from 'thefactory-tools/utils'

/** A sign-off's "Needs you" items as on ZNR-861: the agent deferred two itself, a person settled one. */
export const AGENT_DEFERRED_NEEDS_YOU_ITEMS = [
  'Staging pass — run the tier switch once on staging after merge and check the model shown per tier.',
  'Colleague review — the pricing copy on the tier sheet needs a product owner’s eye.',
  'Feature flag — keep the switch behind the flag for one release.',
]

const resolution = (
  text: string,
  over: Omit<ProcessNeedsYouResolution, 'itemId' | 'text' | 'at'>,
): ProcessNeedsYouResolution => ({ itemId: processNeedsYouItemId(text), text, at: 0, ...over })

const [STAGING, REVIEW, FLAG] = AGENT_DEFERRED_NEEDS_YOU_ITEMS as [string, string, string]

/** Two deferred by the agent on its own, one marked fine by a person. */
export const AGENT_DEFERRED_NEEDS_YOU_RESOLUTIONS: Record<string, ProcessNeedsYouResolution> =
  Object.fromEntries(
    [
      resolution(STAGING, {
        kind: 'deferred',
        summary: 'a staging pass after merge',
        decidedBy: 'agent',
      }),
      resolution(REVIEW, {
        kind: 'deferred',
        summary: 'a colleague’s review of the pull request',
        decidedBy: 'agent',
      }),
      resolution(FLAG, { kind: 'resolved', summary: 'Fine as it is', decidedBy: 'person' }),
    ].map((r) => [r.itemId, r]),
  )

export const AGENT_DEFERRED_NEEDS_YOU_PROJECT_ID = 'thefactory-tools'
