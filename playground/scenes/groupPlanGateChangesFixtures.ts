import type { StoryPlanFeatureChange, StoryPlanView } from 'thefactory-tools/types'
import type { GroupPlanView } from 'thefactory-ui/headless'

import { PLAN_READY } from './planGateFixtures'

const AT_GATE = {
  reason: 'gate',
  stepId: 'plan-gate',
  parkedAt: 7,
  message: 'Approve the plan to start.',
}

const plan = (
  storyId: string,
  runId: string,
  features: StoryPlanView['features'],
  questions: StoryPlanView['questions'] = [],
): StoryPlanView => ({
  ...PLAN_READY.view,
  storyId,
  runId,
  spec: [],
  features,
  questions,
  changeRequests: [],
  notReady: [],
})

export const ZNR_861_PROJECT_NAMES = {
  'compass-be': 'compass-be',
  'compass-admin': 'compass-admin',
}

const SELECTOR = 'src/ai/core/ai-core-model-selector.ts'
const PRESETS = 'src/intelligence/llm-lineup-presets.ts'
const SELECTOR_SPEC = 'src/ai/core/ai-core-model-selector.spec.ts'
const PRESETS_SPEC = 'src/intelligence/llm-lineup-presets.spec.ts'

const ACCEPTANCE_BEFORE =
  'Each tier runs its new lineup: fast runs Claude Haiku 5.5 medium, then GPT 6.1 Terra low; standard runs GPT 6.2 Sol high, then Claude Sonnet 5.5 high; alternative runs Claude Sonnet 5.5 high, then GPT 6.2 Sol high; best runs GPT 6.2 Astra medium, then Claude Sonnet 5.5 medium. The onboarding arc goals.shape_arc stays pinned to Claude Sonnet 5.5 low.'

const ACCEPTANCE_AFTER = [
  'Each tier runs its new lineup:',
  '- fast runs Claude Haiku 5.5 medium, then GPT 6.1 Terra low;',
  '- standard runs GPT 6.2 Sol high, then Claude Sonnet 5.5 high;',
  '- alternative runs Claude Sonnet 5.5 high, then GPT 6.2 Sol high;',
  '- best runs GPT 6.2 Astra medium, then Claude Sonnet 5.5 medium.',
  '',
  'The onboarding arc goals.shape_arc stays pinned to Claude Sonnet 5.5 low.',
].join('\n')

const PLAN_BEFORE = [
  `1. Change the tier map in ${SELECTOR}.`,
  `2. Change the presets in ${PRESETS}.`,
  '3. Run the specs.',
].join('\n')

const PLAN_AFTER = [
  `1. In ${SELECTOR}, map each tier to its lineup: fast → Claude Haiku 5.5 medium, then GPT 6.1 Terra low; standard → GPT 6.2 Sol high, then Claude Sonnet 5.5 high; alternative → Claude Sonnet 5.5 high, then GPT 6.2 Sol high; best → GPT 6.2 Astra medium, then Claude Sonnet 5.5 medium.`,
  `2. In ${PRESETS}, replace the four preset lineups with the same models and reasoning levels, in the same order.`,
  '3. Keep goals.shape_arc pinned to Claude Sonnet 5.5 low, outside every tier.',
  `4. Update ai-core-model-selector.spec.ts and llm-lineup-presets.spec.ts: each tier resolves to its first model and falls back to its second; the onboarding arc keeps its pin.`,
  '5. Run the unit specs and the checks.',
].join('\n')

const TIER_LINEUPS: StoryPlanFeatureChange = {
  featureId: 'f-tier-lineups',
  title: 'Each tier runs its new model lineup',
  mark: 'changed',
  fields: [
    { field: 'acceptance', before: ACCEPTANCE_BEFORE, after: ACCEPTANCE_AFTER },
    { field: 'plan', before: PLAN_BEFORE, after: PLAN_AFTER },
    {
      field: 'context',
      before: [SELECTOR, PRESETS, 'docs/ai-models.md'],
      after: [SELECTOR, PRESETS, SELECTOR_SPEC, PRESETS_SPEC],
    },
    {
      field: 'proofPlan',
      before: { kinds: ['unit-tests', 'checks'], notes: 'The selector picks each tier’s model.' },
      after: {
        kinds: ['unit-tests', 'checks', 'code-review'],
        notes:
          'Each tier (fast, standard, alternative, best) resolves to its first model and falls back to its second; goals.shape_arc stays on Claude Sonnet 5.5 low.',
      },
    },
  ],
}

const BE_FEATURES = (change?: StoryPlanFeatureChange): StoryPlanView['features'] => [
  {
    id: TIER_LINEUPS.featureId,
    title: TIER_LINEUPS.title,
    mark: change ? 'changed' : 'unchanged',
    changed: change ? change.fields.map((f) => f.field) : [],
  },
  {
    id: 'f-shape-arc',
    title: 'The onboarding arc keeps its model',
    mark: 'unchanged',
    changed: [],
  },
]

const beLeg = {
  legId: 'leg-compass-be',
  projectId: 'compass-be',
  storyId: 'story-znr-861-be',
  title: 'ZNR-861 — Switch the tier models',
  runId: 'run-plan-znr-861-be',
  status: 'parked',
  standing: 'waiting' as const,
  park: AT_GATE,
}

const group = (legs: GroupPlanView['legs']): GroupPlanView => ({
  groupRunId: 'group-run-znr-861',
  groupId: 'osc',
  title: 'ZNR-861 — Switch the tier models',
  legs,
})

/** ZNR-861 in compass-be: one feature with its acceptance reformatted, a longer plan, context and proof plan changed. */
export const ZNR_861_ONE_LEG = group([
  {
    ...beLeg,
    plan: plan(beLeg.storyId, beLeg.runId, BE_FEATURES(TIER_LINEUPS)),
    featureChanges: [TIER_LINEUPS],
  },
])

const TIER_LINEUPS_SHORT: StoryPlanFeatureChange = {
  ...TIER_LINEUPS,
  fields: TIER_LINEUPS.fields.filter((f) => f.field === 'acceptance' || f.field === 'context'),
}

const ADMIN_LINEUPS: StoryPlanFeatureChange = {
  featureId: 'f-admin-lineups',
  title: 'The AI settings page shows each tier’s lineup',
  mark: 'new',
  fields: [
    {
      field: 'acceptance',
      after:
        'The AI settings page lists the four tiers — fast, standard, alternative, best — each with its first and second model and their reasoning levels, read from the backend.',
    },
    {
      field: 'plan',
      after:
        '1. Read the lineups from GET /ai/tiers.\n2. Show one row per tier: first model, then second, each with its reasoning level.\n3. Show goals.shape_arc on its own line, as pinned.',
    },
    { field: 'context', after: ['src/pages/ai/AiSettingsPage.tsx', 'src/api/aiTiers.ts'] },
    { field: 'proofPlan', after: { kinds: ['unit-tests', 'checks'] } },
  ],
}

/** ZNR-861 across two projects: compass-be's feature changed, a new one in compass-admin. */
export const ZNR_861_TWO_LEGS = group([
  {
    ...beLeg,
    plan: plan(beLeg.storyId, beLeg.runId, BE_FEATURES(TIER_LINEUPS_SHORT)),
    featureChanges: [TIER_LINEUPS_SHORT],
  },
  {
    legId: 'leg-compass-admin',
    projectId: 'compass-admin',
    storyId: 'story-znr-861-admin',
    title: 'ZNR-861 — Show the tier lineups',
    runId: 'run-plan-znr-861-admin',
    status: 'parked',
    standing: 'waiting',
    park: AT_GATE,
    plan: plan(
      'story-znr-861-admin',
      'run-plan-znr-861-admin',
      [{ id: ADMIN_LINEUPS.featureId, title: ADMIN_LINEUPS.title, mark: 'new', changed: [] }],
      [
        {
          id: 'q-pin',
          question: 'Show the pinned onboarding model with the tiers?',
          featureId: ADMIN_LINEUPS.featureId,
          answers: ['Yes, on its own line', 'No, leave it out'],
        },
      ],
    ),
    featureChanges: [ADMIN_LINEUPS],
  },
])

/** ZNR-861 planned again with nothing left to change. */
export const ZNR_861_NOTHING = group([
  {
    ...beLeg,
    plan: plan(beLeg.storyId, beLeg.runId, BE_FEATURES()),
    featureChanges: [],
  },
])
