import type { ProviderBillingProvider, ProviderBillingRowState } from './providerBillingTypes'

export const PROVIDER_BILLING_NAMES: Record<ProviderBillingProvider, string> = {
  cursor: 'Cursor',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
}

/** What one key of a provider belongs to. */
export const PROVIDER_BILLING_ACCOUNT_KIND: Record<ProviderBillingProvider, string> = {
  cursor: 'team',
  anthropic: 'account',
  openai: 'organisation',
}

export const PROVIDER_BILLING_KEY_LABELS: Record<ProviderBillingProvider, string> = {
  cursor: 'Team admin key',
  anthropic: 'Admin key',
  openai: 'Admin key',
}

/** How each provider's admin key starts: the key field's placeholder. */
export const PROVIDER_BILLING_KEY_PLACEHOLDERS: Record<ProviderBillingProvider, string> = {
  cursor: 'key_…',
  anthropic: 'sk-ant-admin…',
  openai: 'sk-admin-…',
}

/** Where each provider's admin key is made: the line under the key field. */
export const PROVIDER_BILLING_KEY_HINTS: Record<ProviderBillingProvider, string> = {
  cursor: 'From cursor.com › Team settings › Admin API',
  anthropic: 'From console.anthropic.com › Admin keys',
  openai: 'From platform.openai.com › Admin keys',
}

export const PROVIDER_BILLING_STATE_CHIPS: Record<ProviderBillingRowState, string> = {
  none: 'no key',
  checking: 'checking',
  refused: 'key refused',
  'stopped-working': 'key stopped working',
  pulled: 'pulled',
}

export const PROVIDER_BILLING_TEXT = {
  title: 'Provider billing',
  intro:
    'With an admin key, Overseer reads what the provider actually charged and shows it next to its own count. One key covers every sign-in and API key on that account.',
  saveAndPull: 'Save and pull',
  checkingSave: 'Checking…',
  replaceKey: 'Replace key',
  pullNow: 'Pull now',
  removeKey: 'Remove key',
  masked: '••••••••••••••••••••',
  noneNote: 'Only a team admin can make this key. Not one? Ask yours, or leave this empty.',
  checkingNote: (provider: string) => `Saved only if ${provider} accepts it.`,
  refusedNote: (provider: string) =>
    `${provider} refused this key: it may be revoked or not an admin key. Nothing was saved.`,
  stoppedNote: (day: string, provider: string) =>
    `The saved key stopped working on ${day} (refused by ${provider}). Paste a new one, or remove it.`,
  pulledAgo: (ago: string) => `Pulled ${ago}`,
  covers: (kind: string, count: string) => `${kind} · ${count}`,
  signIns: (n: number) => (n === 1 ? '1 sign-in' : `${n} sign-ins`),
  apiKeys: (n: number) => (n === 1 ? '1 API key' : `${n} API keys`),
  includedUsedMonth: (used: string, limit: string) =>
    `${used} of ${limit} included used this month`,
  billedVsCounted: (provider: string, billed: string, counted: string) =>
    `${provider} billed ${billed} this month · Overseer counted ${counted}`,
  countedMonth: (amount: string) => `${amount} this month, counted`,
  saveFailed: 'Could not save the key',
  pullFailed: 'Could not pull',
  removeFailed: 'Could not remove the key',
} as const

/** The "Usage from <provider>" line of a sign-in or API key a provider account covers, by the account's key state. */
export const PROVIDER_BILLING_LINE_TEXT: Record<
  ProviderBillingRowState,
  (provider: string, stoppedDay: string) => string
> = {
  none: (provider) =>
    `Counted from Overseer’s own calls. Add the team’s admin key to read what ${provider} actually billed.`,
  checking: (provider) => `Checking the key with ${provider}…`,
  refused: () => 'Counted from Overseer’s own calls.',
  'stopped-working': (_, day) =>
    `Counted from Overseer’s own calls since the key stopped working on ${day}.`,
  pulled: (provider) =>
    `Read from ${provider} with the team’s admin key: included spend used, and any overage.`,
}

export const PROVIDER_BILLING_OPEN = 'Provider billing in Usage'

/** The settings link query naming a spot inside Usage, and its Provider billing value. */
export const USAGE_AT_PARAM = 'at'
export const USAGE_AT_PROVIDER_BILLING = 'provider-billing'
