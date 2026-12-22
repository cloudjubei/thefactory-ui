import type { CliPlan } from 'thefactory-tools/types'

import { FixtureRefusal, type FixtureRoutes } from './onFixtures'
import {
  USAGE_MONTH,
  USAGE_PULLED_VIEW,
  USAGE_SCOPE_ROUTES,
  usageFixtureView,
} from './usagePageFixtures'

import type {
  ProviderBillingKeyState,
  ProviderBillingRow,
} from '../../src/headless/utils/providerBillingTypes'

const M = 1_000_000

/** The moment every Provider billing state is read at: ten minutes after the last pull. */
export const PROVIDER_BILLING_NOW = Date.parse('2026-12-21T09:00:00.000Z')
export const PROVIDER_BILLING_TODAY = '2026-12-21'

/** One fixed state of the Provider billing block: every account's key in it. */
export type ProviderBillingState = {
  id: string
  title: string
  description: string
  rows: ProviderBillingRow[]
  /** A Cursor key is saved as the state opens: still being checked, or refused by Cursor. */
  save?: 'checking' | 'refused'
  /** What-it-was carries what Anthropic billed past Overseer's own calls. */
  outside?: boolean
}

function accounts(state: ProviderBillingKeyState, pulled: boolean): ProviderBillingRow[] {
  const keyed = (provider: string) => (state === 'none' ? `none:${provider}` : `key-${provider}`)
  const at = pulled ? { pulledAt: '2026-12-21T08:50:00.000Z' } : {}
  const stopped = state === 'stopped-working' ? { stoppedOn: '2026-12-19' } : {}
  return [
    {
      id: keyed('cursor'),
      provider: 'cursor',
      covers: { signIns: ['cred-cursor'], apiKeys: [] },
      state,
      ...at,
      ...stopped,
      countedThisMonthMicroUSD: USAGE_MONTH.cursorIncludedUsedUSD * M,
      ...(pulled
        ? {
            includedUsedThisMonthMicroUSD: USAGE_MONTH.cursorIncludedUsedUSD * M,
            includedMonthlyUSD: 200,
          }
        : {}),
    },
    {
      id: keyed('anthropic'),
      provider: 'anthropic',
      covers: { signIns: [], apiKeys: ['llm-anthropic-1', 'llm-anthropic-2'] },
      state,
      ...at,
      ...stopped,
      countedThisMonthMicroUSD: USAGE_MONTH.anthropicCountedUSD * M,
      ...(pulled ? { billedThisMonthMicroUSD: USAGE_MONTH.anthropicBilledUSD * M } : {}),
    },
    {
      id: keyed('openai'),
      provider: 'openai',
      covers: { signIns: [], apiKeys: ['llm-openai-1'] },
      state,
      ...at,
      ...stopped,
      countedThisMonthMicroUSD: USAGE_MONTH.openaiCountedUSD * M,
      ...(pulled ? { billedThisMonthMicroUSD: USAGE_MONTH.openaiCountedUSD * M } : {}),
    },
  ]
}

const NONE = accounts('none', false)

export const PROVIDER_BILLING_STATES: readonly ProviderBillingState[] = [
  {
    id: 'none',
    title: 'No key',
    description:
      'Counted from Overseer’s own calls; each account asks for its admin key, which only an admin can make.',
    rows: NONE,
  },
  {
    id: 'checking',
    title: 'Checking the key',
    description:
      'Cursor’s key just saved: it is saved only if Cursor accepts it, checked with one cheap call first.',
    rows: NONE,
    save: 'checking',
  },
  {
    id: 'refused',
    title: 'Key refused',
    description:
      'Cursor refused the key just saved: the backend’s words (422) show under the field, and nothing was saved.',
    rows: NONE,
    save: 'refused',
  },
  {
    id: 'stopped',
    title: 'Key stopped working',
    description:
      'A saved key that later failed keeps its row; the figures fall back to Overseer’s count until it is replaced or removed.',
    rows: accounts('stopped-working', false),
  },
  {
    id: 'pulled',
    title: 'Pulled',
    description:
      'What each provider billed this month beside Overseer’s own count, with Pull now and Remove key. Anthropic billed $50 past Overseer’s calls: the table gets a row for it, and it counts in Billed per token and Spent.',
    rows: accounts('saved', true),
    outside: true,
  },
]

/** The Cursor sign-in whose "Usage from Cursor" line links to the block. */
export const CURSOR_PLAN: CliPlan = {
  presetId: 'teams',
  billing: 'subscription',
  includedMonthlyUSD: 200,
  paidBy: 'company',
}

/** The key Cursor's row is saved with as a checking or refused state opens. */
export const PROVIDER_BILLING_SAVED_KEY = 'key_playground'

/** Cursor's refusal, word for word as the backend answers it (422 `{ error }`). */
export const PROVIDER_BILLING_REFUSAL =
  'Cursor refused this key: it may be revoked or not an admin key. Nothing was saved.'

/** The reads and writes Usage makes in a state, answered as the backend answers them. */
export function providerBillingRoutes(state: ProviderBillingState): FixtureRoutes {
  return {
    ...USAGE_SCOPE_ROUTES,
    '/api/v1/usage': () => ({
      ...(state.outside ? USAGE_PULLED_VIEW : usageFixtureView('all', '30d')),
      providerBilling: state.rows,
    }),
    'POST /api/v1/usage/provider-billing-keys': () => {
      if (state.save === 'refused')
        throw new FixtureRefusal(422, { error: PROVIDER_BILLING_REFUSAL })
      return new Promise(() => {})
    },
    'POST /api/v1/usage/provider-billing-keys/{id}/pull': ({ id }) => ({ id }),
    'DELETE /api/v1/usage/provider-billing-keys/{id}': () => undefined,
  }
}
