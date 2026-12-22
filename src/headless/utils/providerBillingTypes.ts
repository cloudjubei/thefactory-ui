import type { UsageScopeView } from 'thefactory-tools/types'

import type { BillingKeyProvider, GetUsageViewResponse } from '../api/generated'

/** The provider accounts whose billing an admin key reads. */
export type ProviderBillingProvider = BillingKeyProvider

/** One provider account of Usage's view: its key's state, what it covers, and this month's figures. */
export type ProviderBillingRow = GetUsageViewResponse['providerBilling'][number]

/** A provider account's key as the backend holds it. */
export type ProviderBillingKeyState = ProviderBillingRow['state']

/** What a provider account's row shows: the backend's state, or a save on its way or refused. */
export type ProviderBillingRowState = 'none' | 'checking' | 'refused' | 'stopped-working' | 'pulled'

/** Usage's view as the backend answers it: the scope's figures and one row per provider account. */
export type UsageView = UsageScopeView & { providerBilling: ProviderBillingRow[] }

/** A save in flight or refused, or a key removed, kept on this device until the backend's row says otherwise. */
export type ProviderBillingLocalState =
  | { kind: 'checking' }
  | { kind: 'refused'; message?: string }
  | { kind: 'removed' }

/** One provider account's row, every line worded: web and native only lay it out. */
export interface ProviderBillingRowView {
  key: string
  id: string
  provider: ProviderBillingProvider
  name: string
  covers: string
  state: ProviderBillingRowState
  stateChip: string
  tone: 'muted' | 'info' | 'stuck' | 'done'
  figures: string
  /** Show the key field and its save button. */
  askKey: boolean
  keyLabel: string
  /** How the key starts, `sk-ant-admin…`. */
  placeholder: string
  /** Where the key is made, the line under the field. */
  hint: string
  saveLabel: string
  saving: boolean
  note: string
  noteTone: 'muted' | 'stuck'
  /** Show Pull now and Remove key. */
  canPull: boolean
  canRemove: boolean
  pulled: string
}

/** The "Usage from <provider>" line of a sign-in or API key, when a provider account covers it. */
export interface ProviderBillingLineView {
  provider: string
  state: ProviderBillingRowState
  stateChip: string
  tone: ProviderBillingRowView['tone']
  text: string
}
