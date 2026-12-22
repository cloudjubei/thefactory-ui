import { useState } from 'react'

import type { UseProviderBilling } from '../../../headless/hooks/useProviderBilling'
import { PROVIDER_BILLING_TEXT } from '../../../headless/utils/providerBillingConstants'
import type { ProviderBillingRowView } from '../../../headless/utils/providerBillingTypes'
import { Button } from '../../primitives/Button'
import { CHIP_PILL_NEUTRAL } from '../chips/pillStyles'
import { SecretInput } from '../SecretInput'

/** The anchor the "Usage from <provider>" lines of sign-ins and API keys link to. */
export const PROVIDER_BILLING_ANCHOR = 'provider-billing'

export const PROVIDER_BILLING_DOT: Record<ProviderBillingRowView['tone'], string> = {
  muted: 'bg-(--text-muted)',
  info: 'bg-(--status-running-bg)',
  stuck: 'bg-(--status-stuck-bg)',
  done: 'bg-(--status-done-soft-fg)',
}

function ProviderRow({
  row,
  pulling,
  error,
  onSave,
  onPull,
  onRemove,
}: {
  row: ProviderBillingRowView
  pulling: boolean
  error?: string
  onSave: (key: string) => void
  onPull: () => void
  onRemove: () => void
}) {
  const [key, setKey] = useState('')
  const save = () => {
    if (!key.trim() || row.saving) return
    onSave(key.trim())
    setKey('')
  }
  return (
    <div className="flex flex-col gap-2.5 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="text-sm text-(--text-primary)">{row.name}</strong>
        <span className={CHIP_PILL_NEUTRAL}>{row.covers}</span>
        <span className={CHIP_PILL_NEUTRAL}>
          <span className={`size-1.5 rounded-full ${PROVIDER_BILLING_DOT[row.tone]}`} aria-hidden />
          {row.stateChip}
        </span>
        <span className="ml-auto text-xs text-(--text-secondary)">{row.figures}</span>
      </div>
      {row.askKey ? (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-xs text-(--text-secondary)">
              {row.keyLabel}
              <SecretInput
                size="sm"
                wrapperClassName="w-[320px] max-w-full"
                value={row.saving ? PROVIDER_BILLING_TEXT.masked : key}
                disabled={row.saving}
                placeholder={row.placeholder}
                aria-label={row.keyLabel}
                autoComplete="off"
                onChange={(e) => setKey(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') save()
                }}
              />
            </label>
            <Button type="button" size="sm" disabled={row.saving || !key.trim()} onClick={save}>
              {row.saveLabel}
            </Button>
            {row.canRemove ? (
              <Button type="button" size="sm" variant="outline" onClick={onRemove}>
                {PROVIDER_BILLING_TEXT.removeKey}
              </Button>
            ) : null}
          </div>
          <span className="-mt-1 text-xs text-(--text-muted)">{row.hint}</span>
          <span
            className={`text-xs ${row.noteTone === 'stuck' ? 'text-(--status-stuck-soft-fg)' : 'text-(--text-secondary)'}`}
          >
            {row.note}
          </span>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-(--text-secondary)">{row.pulled}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="ml-auto"
            loading={pulling}
            onClick={onPull}
          >
            {PROVIDER_BILLING_TEXT.pullNow}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={onRemove}>
            {PROVIDER_BILLING_TEXT.removeKey}
          </Button>
        </div>
      )}
      {error ? <span className="text-xs text-(--status-stuck-soft-fg)">{error}</span> : null}
    </div>
  )
}

/**
 * Usage's Provider billing block: one row per provider account, its admin
 * key's state, and what the provider billed beside Overseer's own count.
 */
export function ProviderBillingBlock({
  billing,
}: {
  billing: Pick<UseProviderBilling, 'rows' | 'pulling' | 'errors' | 'save' | 'pull' | 'remove'>
}) {
  if (billing.rows.length === 0) return null
  return (
    <section id={PROVIDER_BILLING_ANCHOR} className="flex flex-col gap-2.5">
      <h3 className="m-0 mt-1 text-[15px] font-semibold text-(--text-primary)">
        {PROVIDER_BILLING_TEXT.title}
      </h3>
      <p className="m-0 max-w-[760px] text-xs text-(--text-secondary)">
        {PROVIDER_BILLING_TEXT.intro}
      </p>
      {billing.rows.map((row) => (
        <ProviderRow
          key={row.key}
          row={row}
          pulling={!!billing.pulling[row.provider]}
          error={billing.errors[row.provider]}
          onSave={(key) => void billing.save(row.provider, key)}
          onPull={() => void billing.pull(row.provider, row.id)}
          onRemove={() => void billing.remove(row.provider, row.id)}
        />
      ))}
    </section>
  )
}
