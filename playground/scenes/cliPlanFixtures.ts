import type { CliPlan, UsageViewPlan } from 'thefactory-tools/types'

import type { ProviderBillingRow } from '../../src/headless/utils/providerBillingTypes'
import { cliAgentName } from '../../src/headless/utils/cliAgentCardUtils'
import { expandSteps } from './cliAgentCardSteps'
import type { FixtureRoutes, SceneStep } from './onFixtures'
import { USAGE_MONTH, usageFixtureView } from './usagePageFixtures'

const M = 1_000_000

/** One sign-in as Settings › CLIs lists it, with its plan. */
export type CliPlanSignIn = {
  id: string
  cli: string
  cliName: string
  name: string
  plan?: CliPlan
  usedThisMonthMicroUSD?: number
  /** A Cursor team admin key reads its usage. */
  pulled?: boolean
  /** `YYYY-MM-DD`: the day its plan period began. */
  since?: string
  /** Its runs no plan covers, and its first use. */
  uncovered?: { calls: number; firstDay: string; beforeDay?: string }
}

/** The day every plan state is read against. */
export const CLI_PLAN_TODAY = '2026-12-21'

const CLAUDE_SINCE_OFFER: CliPlanSignIn = {
  id: 'cred-claude',
  cli: 'claude-code',
  cliName: 'Claude Code',
  name: 'Personal',
  plan: {
    presetId: 'ultra',
    billing: 'subscription',
    feeMonthlyUSD: 200,
    paidBy: 'me',
    since: '2026-12-21',
    renewDay: 27,
  },
  usedThisMonthMicroUSD: 1_480 * M,
  since: '2026-12-21',
  uncovered: { calls: 1_775, firstDay: '2026-09-24', beforeDay: '2026-12-21' },
}

const CLAUDE_SINCE_SET: CliPlanSignIn = {
  ...CLAUDE_SINCE_OFFER,
  plan: { ...CLAUDE_SINCE_OFFER.plan!, since: '2026-09-24' },
  since: '2026-09-24',
  uncovered: undefined,
}

const CLAUDE_COVERED: CliPlanSignIn = {
  ...CLAUDE_SINCE_OFFER,
  plan: { ...CLAUDE_SINCE_OFFER.plan!, coveredFrom: '2026-09-24' },
  uncovered: undefined,
}

const CLAUDE_AFTER_CHANGE: CliPlanSignIn = {
  ...CLAUDE_SINCE_OFFER,
  plan: { ...CLAUDE_SINCE_OFFER.plan!, since: '2026-12-10', renewDay: 10 },
  since: '2026-12-10',
  uncovered: { calls: 300, firstDay: '2026-09-01', beforeDay: '2026-10-01' },
}

const CLAUDE_ENDING: CliPlanSignIn = {
  ...CLAUDE_SINCE_SET,
  plan: { ...CLAUDE_SINCE_SET.plan!, endsOn: '2026-12-27' },
}

const CLAUDE_PAUSED: CliPlanSignIn = {
  ...CLAUDE_SINCE_SET,
  plan: { ...CLAUDE_SINCE_SET.plan!, endsOn: '2026-12-27', resumesOn: '2027-01-27' },
}

const CLAUDE_ULTRA: CliPlanSignIn = {
  id: 'cred-claude',
  cli: 'claude-code',
  cliName: 'Claude Code',
  name: 'Personal',
  plan: { presetId: 'ultra', billing: 'subscription', feeMonthlyUSD: 200, paidBy: 'me' },
  usedThisMonthMicroUSD: 1_480 * M,
}

const CODEX_FREE: CliPlanSignIn = {
  id: 'cred-codex',
  cli: 'codex',
  cliName: 'Codex',
  name: 'ChatGPT sign-in',
  plan: { presetId: 'free', billing: 'subscription', feeMonthlyUSD: 0, paidBy: 'me' },
  usedThisMonthMicroUSD: 210 * M,
}

const CODEX_API_KEY: CliPlanSignIn = {
  id: 'cred-codex-key',
  cli: 'codex',
  cliName: 'Codex',
  name: 'API key',
  plan: { presetId: 'api-key', billing: 'metered', paidBy: 'me' },
}

const CURSOR_TEAMS: CliPlanSignIn = {
  id: 'cred-cursor',
  cli: 'cursor-agent',
  cliName: 'Cursor',
  name: 'Work account',
  plan: { presetId: 'teams', billing: 'subscription', includedMonthlyUSD: 200, paidBy: 'company' },
  usedThisMonthMicroUSD: USAGE_MONTH.cursorIncludedUsedUSD * M,
}

const ANTIGRAVITY_PRO: CliPlanSignIn = {
  id: 'cred-antigravity',
  cli: 'antigravity',
  cliName: 'Antigravity',
  name: 'Google account',
  plan: { presetId: 'ai-pro', billing: 'subscription', feeMonthlyUSD: 20, paidBy: 'me' },
  usedThisMonthMicroUSD: 64 * M,
}

const CLAUDE_UNSET: CliPlanSignIn = {
  id: 'cred-claude-new',
  cli: 'claude-code',
  cliName: 'Claude Code',
  name: 'Personal',
}

/** One fixed state of the plan rows. */
export type CliPlanState = {
  id: string
  title: string
  description: string
  signIns: CliPlanSignIn[]
}

export const CLI_PLAN_STATES: readonly CliPlanState[] = [
  {
    id: 'since-offer',
    title: 'Earlier runs with no plan',
    description:
      'Ultra picked on 21 Dec, its first plan, renewing on the 27th, with 1,775 earlier runs on the sign-in back to its first use: one click counts them from 24 Sep, or the since date is set by hand.',
    signIns: [CLAUDE_SINCE_OFFER],
  },
  {
    id: 'since-covered',
    title: 'Earlier runs counted',
    description:
      'After Count them from 24 Sep: since still reads 21 Dec, the plan’s own start; the line under the fields says runs from 24 Sep, before the plan began, count under it too, and the note says the 27 Nov charge covers 21 Dec.',
    signIns: [CLAUDE_COVERED],
  },
  {
    id: 'since-offer-changed',
    title: 'Earlier runs before an earlier plan',
    description:
      'On Ultra since 10 Dec after Max from 1 Oct: the offer counts the 300 runs before 1 Oct, when the first plan began, and its button moves only Max’s start back to the first use on 1 Sep; since keeps editing Ultra.',
    signIns: [CLAUDE_AFTER_CHANGE],
  },
  {
    id: 'since-set',
    title: 'On the plan since its first use',
    description:
      'Since set by hand to 24 Sep, the first use, renewing on the 27th: the offer is gone, and the note says what each renewal charges and that the 27 Aug charge covers 24 Sep.',
    signIns: [CLAUDE_SINCE_SET],
  },
  {
    id: 'ending',
    title: 'Cancelled',
    description:
      'On Ultra since 24 Sep, cancelled: the last renewal was 27 Nov, so the plan runs to 27 Dec, then no plan. Resumes on is left empty.',
    signIns: [CLAUDE_ENDING],
  },
  {
    id: 'paused',
    title: 'Paused',
    description:
      'On Ultra since 24 Sep, paused from 27 Dec to 27 Jan: no renewal on 27 Dec, renewing again from 27 Jan.',
    signIns: [CLAUDE_PAUSED],
  },
  {
    id: 'preset-chosen',
    title: 'A preset chosen',
    description:
      'Claude Code on Ultra since 1 Oct: the fee filled in from the preset, renewing on the 1st, and this month’s use at list price.',
    signIns: [CLAUDE_ULTRA],
  },
  {
    id: 'company-included',
    title: 'A company plan with included spend',
    description:
      'Cursor Teams since 1 Oct asks for the included spend a month and who pays; its use reads against it, and it renews on the 1st with no fee of yours.',
    signIns: [CURSOR_TEAMS],
  },
  {
    id: 'provider-pulled',
    title: 'Usage pulled from the provider',
    description:
      'The team’s usage was read from Cursor with its admin key: the line says so and links to Provider billing in Usage.',
    signIns: [{ ...CURSOR_TEAMS, pulled: true }],
  },
  {
    id: 'provider-not-offered',
    title: 'No usage offered by the provider',
    description: 'Paid personal plans: no usage API, so use is counted from Overseer’s own calls.',
    signIns: [CLAUDE_ULTRA, ANTIGRAVITY_PRO],
  },
  {
    id: 'provider-nothing-to-pull',
    title: 'Nothing to pull',
    description:
      'A free plan, with no renewal day and no pause or end since nothing is charged; an API key billed per token; and a sign-in with no plan set yet.',
    signIns: [CODEX_FREE, CODEX_API_KEY, CLAUDE_UNSET],
  },
  {
    id: 'three-outcomes',
    title: 'Pulled, not offered, nothing to pull',
    description:
      'The three sign-ins of the accepted design side by side: Ultra not offered, Codex Free with nothing to pull, Cursor Teams pulled.',
    signIns: [CLAUDE_ULTRA, CODEX_FREE, { ...CURSOR_TEAMS, pulled: true }],
  },
]

/** Opens the card of every CLI a state lists: a plan's fields show in the open card. */
export function cliPlanSteps({ signIns }: CliPlanState): SceneStep[] {
  return expandSteps([...new Set(signIns.map((signIn) => cliAgentName(signIn.cli)))])
}

const STAMP = `${CLI_PLAN_TODAY}T09:00:00.000Z`

const model = (cli: string, id: string, label: string, isDefault = false) => ({
  id,
  label,
  cli,
  ...(isDefault ? { isDefault } : {}),
})

/** What each CLI lists when its models are read. */
const CLI_PLAN_MODELS: Readonly<Record<string, ReturnType<typeof model>[]>> = {
  'claude-code': [
    model('claude-code', 'claude-opus-5-5', 'Claude Opus 5.5', true),
    model('claude-code', 'claude-sonnet-5-5', 'Claude Sonnet 5.5'),
    model('claude-code', 'claude-haiku-5-5', 'Claude Haiku 5.5'),
  ],
  codex: [
    model('codex', 'gpt-5-codex', 'GPT-5 Codex', true),
    model('codex', 'gpt-5.3-codex', 'GPT-5.3 Codex'),
    model('codex', 'gpt-5-mini', 'GPT-5 mini'),
  ],
  'cursor-agent': [
    model('cursor-agent', 'auto', 'Auto', true),
    model('cursor-agent', 'composer-2.5', 'Composer 2.5'),
    model('cursor-agent', 'claude-sonnet-5-5', 'Claude Sonnet 5.5'),
    model('cursor-agent', 'gpt-5-codex', 'GPT-5 Codex'),
  ],
  antigravity: [
    model('antigravity', 'gemini-3-pro', 'Gemini 3 Pro', true),
    model('antigravity', 'gemini-3-flash', 'Gemini 3 Flash'),
  ],
}

function viewPlan(signIn: CliPlanSignIn): UsageViewPlan[] {
  if (!signIn.plan) return []
  const { plan } = signIn
  return [
    {
      credentialId: signIn.id,
      cli: signIn.cli,
      label: signIn.name,
      ...(plan.presetId !== undefined ? { presetId: plan.presetId } : {}),
      billing: plan.billing,
      ...(plan.feeMonthlyUSD !== undefined ? { feeMonthlyUSD: plan.feeMonthlyUSD } : {}),
      ...(plan.includedMonthlyUSD !== undefined
        ? { includedMonthlyUSD: plan.includedMonthlyUSD }
        : {}),
      paidBy: plan.paidBy,
      ...(plan.renewDay !== undefined ? { renewDay: plan.renewDay } : {}),
      ...(plan.endsOn !== undefined ? { endsOn: plan.endsOn, activeTo: plan.endsOn } : {}),
      ...(plan.resumesOn !== undefined ? { resumesOn: plan.resumesOn } : {}),
      activeFrom: signIn.since ?? '2026-10-01',
      includedUsedThisMonthMicroUSD: signIn.usedThisMonthMicroUSD ?? 0,
      source: 'set-by-you',
    },
  ]
}

function billingRow(signIn: CliPlanSignIn): ProviderBillingRow[] {
  if (!signIn.pulled) return []
  return [
    {
      id: 'key-cursor',
      provider: 'cursor',
      covers: { signIns: [signIn.id], apiKeys: [] },
      state: 'saved',
      pulledAt: '2026-12-21T08:50:00.000Z',
      countedThisMonthMicroUSD: USAGE_MONTH.cursorIncludedUsedUSD * M,
      includedUsedThisMonthMicroUSD: signIn.usedThisMonthMicroUSD ?? 0,
      includedMonthlyUSD: 200,
    },
  ]
}

/** The reads Settings › CLIs makes, answered with this state's sign-ins; a plan saved is echoed back. */
export function cliPlanRoutes(state: CliPlanState): FixtureRoutes {
  return {
    '/api/v1/cli-auth-caches': () =>
      state.signIns.map((signIn) => ({
        id: signIn.id,
        cli: signIn.cli,
        name: signIn.name,
        fileNames: [],
        authStatus: { authenticated: true, checkedAt: STAMP, source: 'probe' },
        ...(signIn.plan ? { plan: signIn.plan } : {}),
        createdAt: STAMP,
        updatedAt: STAMP,
      })),
    'PATCH /api/v1/cli-auth-caches/{id}': ({ id }, _, body) => ({ id, ...(body as object) }),
    '/api/v1/usage': () => ({
      ...usageFixtureView('all', '30d'),
      plans: state.signIns.flatMap(viewPlan),
      providerBilling: state.signIns.flatMap(billingRow),
    }),
    '/api/v1/usage/uncovered-sign-ins': () =>
      state.signIns.flatMap((signIn) =>
        signIn.uncovered
          ? [{ credentialId: signIn.id, cli: signIn.cli, label: signIn.name, ...signIn.uncovered }]
          : [],
      ),
    '/api/v1/cli-runs/subscription-windows': () => [],
    '/api/v1/cli-configs/active': () => ({}),
    '/api/v1/cli-runs/probe/models': (_, query) => ({
      models: CLI_PLAN_MODELS[query.get('cli') ?? ''] ?? [],
      efforts: [],
    }),
    '/api/v1/cli-runs/probe/capability': () => [],
    '/api/v1/cli-images': () => ({ images: [], docker: 'missing' }),
  }
}
