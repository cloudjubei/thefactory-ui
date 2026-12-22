/**
 * Usage's Provider billing block, worded once for web and native: one row per
 * provider account with its admin key's state and this month's figures, and
 * the "Usage from <provider>" line of each sign-in or API key an account
 * covers. A save on its way or refused is this device's; the rest is the
 * backend's. Pure.
 */

import { timeAgo } from './time'
import { usageDay, usageMoney } from './usagePage'
import { USAGE_ESTIMATE_MARK } from './usagePageConstants'
import {
  PROVIDER_BILLING_ACCOUNT_KIND,
  PROVIDER_BILLING_KEY_LABELS,
  PROVIDER_BILLING_KEY_HINTS,
  PROVIDER_BILLING_KEY_PLACEHOLDERS,
  PROVIDER_BILLING_LINE_TEXT,
  PROVIDER_BILLING_NAMES,
  PROVIDER_BILLING_STATE_CHIPS,
  PROVIDER_BILLING_TEXT,
} from './providerBillingConstants'
import type {
  ProviderBillingLineView,
  ProviderBillingLocalState,
  ProviderBillingProvider,
  ProviderBillingRow,
  ProviderBillingRowState,
  ProviderBillingRowView,
} from './providerBillingTypes'

/** This device's saves of each provider's key, on their way or refused. */
export type ProviderBillingLocal = Partial<
  Record<ProviderBillingProvider, ProviderBillingLocalState>
>

const MICRO_USD_PER_USD = 1_000_000

const TONES: Record<ProviderBillingRowState, ProviderBillingRowView['tone']> = {
  none: 'muted',
  checking: 'info',
  refused: 'stuck',
  'stopped-working': 'stuck',
  pulled: 'done',
}

function stateOf(row: ProviderBillingRow, local: ProviderBillingLocal): ProviderBillingRowState {
  const mine = local[row.provider]
  if (mine) return mine.kind === 'removed' ? 'none' : mine.kind
  if (row.state === 'saved') return 'pulled'
  return row.state
}

function coversOf(row: ProviderBillingRow): string {
  const parts = [
    ...(row.covers.signIns.length > 0
      ? [PROVIDER_BILLING_TEXT.signIns(row.covers.signIns.length)]
      : []),
    ...(row.covers.apiKeys.length > 0
      ? [PROVIDER_BILLING_TEXT.apiKeys(row.covers.apiKeys.length)]
      : []),
  ]
  return PROVIDER_BILLING_TEXT.covers(PROVIDER_BILLING_ACCOUNT_KIND[row.provider], parts.join(', '))
}

function figuresOf(row: ProviderBillingRow, state: ProviderBillingRowState, name: string): string {
  const counted = usageMoney(row.countedThisMonthMicroUSD)
  if (state === 'pulled') {
    if (row.includedMonthlyUSD !== undefined && row.includedUsedThisMonthMicroUSD !== undefined) {
      return PROVIDER_BILLING_TEXT.includedUsedMonth(
        usageMoney(row.includedUsedThisMonthMicroUSD),
        usageMoney(row.includedMonthlyUSD * MICRO_USD_PER_USD),
      )
    }
    if (row.billedThisMonthMicroUSD !== undefined) {
      return PROVIDER_BILLING_TEXT.billedVsCounted(
        name,
        usageMoney(row.billedThisMonthMicroUSD),
        counted,
      )
    }
  }
  const listValue = row.covers.apiKeys.length === 0
  return PROVIDER_BILLING_TEXT.countedMonth(
    listValue ? `${USAGE_ESTIMATE_MARK} ${counted}` : counted,
  )
}

const refusedMessage = (state: ProviderBillingLocalState | undefined): string | undefined =>
  state?.kind === 'refused' ? state.message : undefined

const stoppedDay = (row: ProviderBillingRow, today: string): string =>
  row.stoppedOn ? usageDay(row.stoppedOn, today) : ''

/** The Provider billing block's rows, in the backend's order. */
export function providerBillingRows(
  rows: readonly ProviderBillingRow[],
  local: ProviderBillingLocal,
  now: number,
  today: string,
): ProviderBillingRowView[] {
  return rows.map((row) => {
    const state = stateOf(row, local)
    const name = PROVIDER_BILLING_NAMES[row.provider]
    const notes: Record<ProviderBillingRowState, string> = {
      none: PROVIDER_BILLING_TEXT.noneNote,
      checking: PROVIDER_BILLING_TEXT.checkingNote(name),
      refused: refusedMessage(local[row.provider]) ?? PROVIDER_BILLING_TEXT.refusedNote(name),
      'stopped-working': PROVIDER_BILLING_TEXT.stoppedNote(stoppedDay(row, today), name),
      pulled: '',
    }
    return {
      key: row.provider,
      id: row.id,
      provider: row.provider,
      name: row.label ? `${name} · ${row.label}` : name,
      covers: coversOf(row),
      state,
      stateChip: PROVIDER_BILLING_STATE_CHIPS[state],
      tone: TONES[state],
      figures: figuresOf(row, state, name),
      askKey: state !== 'pulled',
      keyLabel: PROVIDER_BILLING_KEY_LABELS[row.provider],
      placeholder: PROVIDER_BILLING_KEY_PLACEHOLDERS[row.provider],
      hint: PROVIDER_BILLING_KEY_HINTS[row.provider],
      saveLabel:
        state === 'checking'
          ? PROVIDER_BILLING_TEXT.checkingSave
          : state === 'stopped-working'
            ? PROVIDER_BILLING_TEXT.replaceKey
            : PROVIDER_BILLING_TEXT.saveAndPull,
      saving: state === 'checking',
      note: notes[state],
      noteTone: state === 'refused' || state === 'stopped-working' ? 'stuck' : 'muted',
      canPull: state === 'pulled',
      canRemove: state === 'pulled' || state === 'stopped-working',
      pulled:
        state === 'pulled' && row.pulledAt
          ? PROVIDER_BILLING_TEXT.pulledAgo(timeAgo(now, Date.parse(row.pulledAt)))
          : '',
    }
  })
}

/** The "Usage from <provider>" line of a CLI sign-in or LLM API key, when an account covers it. */
export function providerBillingLine(
  rows: readonly ProviderBillingRow[] | undefined,
  credentialId: string,
  local: ProviderBillingLocal,
  today: string,
): ProviderBillingLineView | undefined {
  const row = rows?.find(
    (r) => r.covers.signIns.includes(credentialId) || r.covers.apiKeys.includes(credentialId),
  )
  if (!row) return undefined
  const state = stateOf(row, local)
  const provider = PROVIDER_BILLING_NAMES[row.provider]
  return {
    provider,
    state,
    stateChip: PROVIDER_BILLING_STATE_CHIPS[state],
    tone: TONES[state],
    text: PROVIDER_BILLING_LINE_TEXT[state](provider, stoppedDay(row, today)),
  }
}
