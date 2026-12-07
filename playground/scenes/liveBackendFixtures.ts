import {
  PROOF_LIVE_FOCUSED_SPEC_NOTES,
  PROOF_LIVE_RELATED_NOTES,
  PROOF_LIVE_RELATED_SPECS_MAX,
} from 'thefactory-tools/constants'
import type { LaunchProofPlan, ProcessProposal } from 'thefactory-tools/types'
import type { GroupStoryRunPreview, LiveRelatedOffer } from 'thefactory-ui/headless'
import { FAKE_GROUP_ID } from '../../src/fakeBackend/fixtures/projects'

/** The story the launch works: the fake project's "Agent-to-agent chat messaging". */
export const LIVE_BACKEND_STORY_ID = 's7'

/** The cases the scenes show: what the preview names, and whether the person switched it off. */
export type LiveBackendCase = 'one' | 'several' | 'over-cap' | 'off' | 'none'

export const LIVE_BACKEND_CASES: readonly {
  id: LiveBackendCase
  title: string
  description: string
}[] = [
  {
    id: 'one',
    title: '1 live test',
    description: 'One live test reaches the change: the chip counts it, the box names it.',
  },
  {
    id: 'several',
    title: '4 live tests',
    description: 'Four live tests reach the change: each is listed by path, with the cost note.',
  },
  {
    id: 'over-cap',
    title: 'Over the cap',
    description: `More than ${PROOF_LIVE_RELATED_SPECS_MAX} live tests reach it: the run writes one focused live test instead, and lists none.`,
  },
  {
    id: 'off',
    title: 'Switched off',
    description: 'The person switched it off: the chip says Off, no tests run and none are sent.',
  },
  {
    id: 'none',
    title: 'No live tests',
    description: 'No live tier, or no live test reaches the change: no chip, no box, nothing sent.',
  },
]

const ONE = ['src/llm/providers/anthropicChat.live.test.ts']
const SEVERAL = [
  'src/llm/providers/anthropicChat.live.test.ts',
  'src/llm/providers/openaiChat.live.test.ts',
  'src/chat/toolLoop/retryOnOverload.live.test.ts',
  'src/tools/processRuns/verification/liveBackendProofCollector.live.test.ts',
]
const OVER = Array.from(
  { length: PROOF_LIVE_RELATED_SPECS_MAX + 3 },
  (_, i) => `src/core/providers/part${i + 1}.live.test.ts`,
)

/** What the preview names for each case; none for `none`. */
export function liveBackendOffer(c: LiveBackendCase): LiveRelatedOffer | undefined {
  if (c === 'none') return undefined
  if (c === 'one') return { specs: ONE, overCap: false }
  if (c === 'over-cap') return { specs: OVER, overCap: true }
  return { specs: SEVERAL, overCap: false }
}

const CHAIN: ProcessProposal['steps'][number]['children'] = [
  { id: 'implement', name: 'Implement', kind: 'agent', agent: true, agentRole: 'developer' },
  { id: 'verify', name: 'Verify', kind: 'agent', agent: true, agentRole: 'verifier' },
  { id: 'report', name: 'Report', kind: 'report', agent: true },
]

const nodeOf = (id: string, title: string): ProcessProposal['steps'][number] => ({
  id: `features:${id}`,
  name: title,
  kind: 'process',
  agent: false,
  subject: { kind: 'feature', id, title },
  maxIterations: 2,
  children: CHAIN,
})

function offeredPlan(c: LiveBackendCase): LaunchProofPlan {
  const related = liveBackendOffer(c)
  const base = {
    featureId: 'f2',
    title: 'Retry provider calls that fail with an overload',
    source: 'suggested' as const,
  }
  if (!related) return { ...base, plan: { kinds: ['unit-tests', 'checks', 'code-review'] } }
  const line = related.overCap
    ? PROOF_LIVE_FOCUSED_SPEC_NOTES
    : PROOF_LIVE_RELATED_NOTES(related.specs)
  return {
    ...base,
    plan: { kinds: ['unit-tests', 'checks', 'code-review', 'live-backend'], notes: line },
    liveRelated: related,
  }
}

/** A launch preview: "Retry provider calls…" names the live tests the case does, "Show the retry count…" none. */
export function liveBackendLaunchProposal(c: LiveBackendCase): ProcessProposal {
  return {
    processId: 'story',
    name: 'Story: feature by feature',
    steps: [
      nodeOf('f2', 'Retry provider calls that fail with an overload'),
      nodeOf('f3', 'Show the retry count in the run header'),
      { id: 'sign-off', name: 'Sign-off', kind: 'gate', agent: false },
    ],
    proofPlans: [
      offeredPlan(c),
      {
        featureId: 'f3',
        title: 'Show the retry count in the run header',
        plan: { kinds: ['checks', 'ui-before-after'] },
        source: 'feature',
      },
    ],
    captureTarget: 'web',
    defaultCaps: { spendUsdCap: 10, maxIterations: 2 },
  }
}

type GroupLeg = GroupStoryRunPreview['legs'][number]

/**
 * A group launch across the fake group: the backend leg offers live tests on two
 * features (four tests, and over the cap), Overseer Web none.
 */
export function liveBackendGroupPreview(): GroupStoryRunPreview {
  const leg = (projectId: string, projectTitle: string, dependsOn: string[]): GroupLeg => ({
    projectId,
    projectTitle,
    storyId: `retry-${projectId}`,
    storyTitle: 'Retry on overload',
    dependsOn,
    features: 2,
    isPrerequisite: dependsOn.length === 0,
    defaultCaps: { spendUsdCap: 10, maxIterations: 2 },
  })
  return {
    groupId: FAKE_GROUP_ID,
    groupTitle: 'Overseer',
    legs: [
      {
        ...leg('thefactory-backend', 'TheFactory Backend', []),
        liveRelatedOffers: [
          {
            featureId: 'b1',
            title: 'Retry provider calls that fail with an overload',
            liveRelated: liveBackendOffer('several')!,
          },
          {
            featureId: 'b2',
            title: 'Share the retry policy across providers',
            liveRelated: liveBackendOffer('over-cap')!,
          },
        ],
      },
      leg('thefactory-overseer-web', 'Overseer Web', ['retry-thefactory-backend']),
    ],
    waves: [['retry-thefactory-backend'], ['retry-thefactory-overseer-web']],
    problems: [],
  }
}
