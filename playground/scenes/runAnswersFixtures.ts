import type { ProcessRun } from 'thefactory-tools/types'
import { processRunAnswers } from 'thefactory-ui/headless'

const DAY = 86_400_000
const HOUR = 3_600_000
const AT = Date.UTC(2026, 11, 20, 9, 30)
const ON_WEB = { decidedBy: 'person', decidedVia: 'web' } as const

const attempt = (id: string, stepId: string, override: object) => ({
  id,
  stepId,
  iteration: 1,
  status: 'done',
  startedAt: AT,
  override,
})

const RUN = {
  id: 'run-units',
  scope: { kind: 'project', projectId: 'recipes-web' },
  plan: {
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent' },
      { id: 'checks', name: 'Checks', kind: 'check' },
      { id: 'code-review', name: 'Code review', kind: 'agent' },
      { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    ],
  },
  ledger: [
    attempt('implement-1', 'implement', {
      choice: 'more-info',
      at: AT,
      note: 'Use the grams the person typed, not the converted ones.',
      ...ON_WEB,
    }),
    attempt('review-1', 'code-review', {
      choice: 'accept-with-follow-ups',
      at: AT + DAY + 4 * HOUR,
      note: 'Both findings are about names only.',
      decidedBy: 'manager',
      decidedVia: 'manager',
    }),
    attempt('sign-off-1', 'sign-off', {
      choice: 'request-changes',
      at: AT + 2 * DAY,
      note: 'Keep the amounts as they are typed. Rounding 1/3 cup to 0.33 made the recipe hard to read.',
      decidedBy: 'person',
      decidedVia: 'mobile',
    }),
    attempt('sign-off-2', 'sign-off', {
      choice: 'approve',
      at: AT + 3 * DAY,
      note: 'Good now.',
      ...ON_WEB,
    }),
  ],
  stopAnswers: [
    {
      reason: 'budget-spent',
      stepId: 'checks',
      choice: 'retry',
      note: 'The test server is up again.',
      at: AT + DAY,
      decision: ON_WEB,
    },
  ],
} as unknown as ProcessRun

/** Every answer given in a run, at four of its steps. */
export const RUN_ANSWERS = processRunAnswers(RUN)!

/** What was added to the same run. */
export const RUN_ANSWERS_WORK_ADDED = [
  'Asked for on Dec 21: also show the oven temperature in both units.',
]

export const RUN_ANSWERS_STATES = [
  {
    id: 'folded',
    title: 'Folded',
    description: 'One line under More about this run, with how many answers were given.',
  },
  {
    id: 'opened',
    title: 'Opened',
    description:
      'Newest first: what each answer was, at which step, who gave it and where, when, and all its words.',
  },
] as const
