import type { CliPlan, UsageViewPlan } from 'thefactory-tools/types'

import type { FixtureRoutes } from './onFixtures'
import { usageFixtureView } from './usagePageFixtures'

const M = 1_000_000

/** One sign-in as Settings › CLIs lists it, with its plan. */
export type CliPlanSignIn = {
  id: string
  cli: string
  cliName: string
  name: string
  plan?: CliPlan
  usedThisMonthMicroUSD?: number
  pulled?: boolean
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
  usedThisMonthMicroUSD: 143 * M,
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
    id: 'preset-chosen',
    title: 'A preset chosen',
    description:
      'Claude Code on Ultra: the fee filled in from the preset, this month’s use at list price.',
    signIns: [CLAUDE_ULTRA],
  },
  {
    id: 'company-included',
    title: 'A company plan with included spend',
    description:
      'Cursor Teams asks for the included spend a month and who pays; its use reads against it.',
    signIns: [CURSOR_TEAMS],
  },
  {
    id: 'provider-pulled',
    title: 'Usage pulled from the provider',
    description: 'The team’s usage was read from Cursor, with Pull now to read it again.',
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
    description: 'A free plan, an API key billed per token, and a sign-in with no plan set yet.',
    signIns: [CODEX_FREE, CODEX_API_KEY, CLAUDE_UNSET],
  },
  {
    id: 'three-outcomes',
    title: 'Pulled, not offered, nothing to pull',
    description: 'The three sign-ins of the accepted design side by side.',
    signIns: [CLAUDE_ULTRA, CODEX_FREE, { ...CURSOR_TEAMS, pulled: true }],
  },
]

const STAMP = '2026-12-21T09:00:00.000Z'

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
      activeFrom: '2026-10-01',
      includedUsedThisMonthMicroUSD: signIn.usedThisMonthMicroUSD ?? 0,
      source: 'set-by-you',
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
    }),
    '/api/v1/cli-runs/subscription-windows': () => [],
    '/api/v1/cli-configs/active': () => ({}),
    '/api/v1/cli-runs/probe/models': () => ({ models: [], efforts: [] }),
    '/api/v1/cli-runs/probe/capability': () => [],
    '/api/v1/cli-images': () => ({ images: [], docker: 'missing' }),
  }
}
