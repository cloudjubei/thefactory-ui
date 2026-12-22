import { describe, expect, it } from 'vitest'

import { providerBillingLine, providerBillingRows } from './providerBilling'
import type { ProviderBillingRow } from './providerBillingTypes'

const M = 1_000_000
const NOW = Date.parse('2026-12-21T12:00:00.000Z')
const today = '2026-12-21'

const cursor: ProviderBillingRow = {
  id: 'none:cursor',
  provider: 'cursor',
  covers: { signIns: ['cred-cursor'], apiKeys: [] },
  state: 'none',
  countedThisMonthMicroUSD: 1_302 * M,
}
const anthropic: ProviderBillingRow = {
  id: 'none:anthropic',
  provider: 'anthropic',
  covers: { signIns: [], apiKeys: ['llm-1', 'llm-2'] },
  state: 'none',
  countedThisMonthMicroUSD: 3_980 * M,
}
const openai: ProviderBillingRow = {
  id: 'key-openai',
  provider: 'openai',
  covers: { signIns: [], apiKeys: ['llm-3'] },
  state: 'saved',
  pulledAt: '2026-12-21T11:50:00.000Z',
  countedThisMonthMicroUSD: 1_120 * M,
  billedThisMonthMicroUSD: 1_120 * M,
}

describe('providerBillingRows', () => {
  it('words an account with no key: what it covers, Overseer’s count, and the key to add', () => {
    const [row] = providerBillingRows([cursor], {}, NOW, today)
    expect(row).toMatchObject({
      name: 'Cursor',
      covers: 'team · 1 sign-in',
      state: 'none',
      stateChip: 'no key',
      tone: 'muted',
      figures: '≈ $1,302 this month, counted',
      askKey: true,
      keyLabel: 'Team admin key',
      placeholder: 'key_…',
      hint: 'From cursor.com › Team settings › Admin API',
      saveLabel: 'Save and pull',
      saving: false,
      note: 'Only a team admin can make this key. Not one? Ask yours, or leave this empty.',
      noteTone: 'muted',
      canPull: false,
      canRemove: false,
    })
    expect(providerBillingRows([anthropic], {}, NOW, today)[0]).toMatchObject({
      covers: 'account · 2 API keys',
      figures: '$3,980 this month, counted',
      keyLabel: 'Admin key',
      placeholder: 'sk-ant-admin…',
      hint: 'From console.anthropic.com › Admin keys',
    })
  })

  it('words a key being checked, and one the provider refused', () => {
    const [checking] = providerBillingRows([cursor], { cursor: { kind: 'checking' } }, NOW, today)
    expect(checking).toMatchObject({
      state: 'checking',
      stateChip: 'checking',
      tone: 'info',
      saveLabel: 'Checking…',
      saving: true,
      note: 'Saved only if Cursor accepts it.',
    })
    const [refused] = providerBillingRows([cursor], { cursor: { kind: 'refused' } }, NOW, today)
    expect(refused).toMatchObject({
      state: 'refused',
      stateChip: 'key refused',
      tone: 'stuck',
      saveLabel: 'Save and pull',
      note: 'Cursor refused this key: it may be revoked or not an admin key. Nothing was saved.',
      noteTone: 'stuck',
    })
  })

  it('shows the provider’s own words for a refused key when the backend gave them', () => {
    const local = { cursor: { kind: 'refused' as const, message: 'Cursor refused this key: 401.' } }
    expect(providerBillingRows([cursor], local, NOW, today)[0]?.note).toBe(
      'Cursor refused this key: 401.',
    )
  })

  it('words a saved key that stopped working, to replace or remove', () => {
    const stopped = {
      ...cursor,
      id: 'key-cursor',
      state: 'stopped-working' as const,
      stoppedOn: '2026-12-19',
    }
    expect(providerBillingRows([stopped], {}, NOW, today)[0]).toMatchObject({
      state: 'stopped-working',
      stateChip: 'key stopped working',
      askKey: true,
      saveLabel: 'Replace key',
      note: 'The saved key stopped working on 19 Dec (refused by Cursor). Paste a new one, or remove it.',
      canRemove: true,
      canPull: false,
    })
  })

  it('words a pulled account: the provider’s figure beside Overseer’s, and when it was pulled', () => {
    const [row] = providerBillingRows([openai], {}, NOW, today)
    expect(row).toMatchObject({
      covers: 'organisation · 1 API key',
      state: 'pulled',
      stateChip: 'pulled',
      tone: 'done',
      figures: 'OpenAI billed $1,120 this month · Overseer counted $1,120',
      askKey: false,
      canPull: true,
      canRemove: true,
      pulled: 'Pulled 10 minutes ago',
    })
    const pulledCursor = {
      ...cursor,
      id: 'key-cursor',
      state: 'saved' as const,
      pulledAt: '2026-12-21T11:50:00.000Z',
      includedUsedThisMonthMicroUSD: 143 * M,
      includedMonthlyUSD: 200,
    }
    expect(providerBillingRows([pulledCursor], {}, NOW, today)[0]?.figures).toBe(
      '$143 of $200 included used this month',
    )
  })

  it('reads a key removed on this device as no key at once', () => {
    expect(
      providerBillingRows([openai], { openai: { kind: 'removed' } }, NOW, today)[0],
    ).toMatchObject({
      state: 'none',
      figures: '$1,120 this month, counted',
      askKey: true,
    })
  })

  it('lets the backend’s row win over a save it has answered', () => {
    expect(
      providerBillingRows([openai], { openai: { kind: 'checking' } }, NOW, today)[0]?.state,
    ).toBe('checking')
    expect(providerBillingRows([openai], {}, NOW, today)[0]?.state).toBe('pulled')
  })
})

describe('providerBillingLine', () => {
  it('words the line of a sign-in or API key an account covers, by its key’s state', () => {
    expect(providerBillingLine([cursor, anthropic], 'cred-cursor', {}, today)).toEqual({
      provider: 'Cursor',
      state: 'none',
      stateChip: 'no key',
      tone: 'muted',
      text: 'Counted from Overseer’s own calls. Add the team’s admin key to read what Cursor actually billed.',
    })
    expect(providerBillingLine([openai], 'llm-3', {}, today)?.text).toBe(
      'Read from OpenAI with the team’s admin key: included spend used, and any overage.',
    )
    const stopped = { ...anthropic, state: 'stopped-working' as const, stoppedOn: '2026-12-19' }
    expect(providerBillingLine([stopped], 'llm-2', {}, today)?.text).toBe(
      'Counted from Overseer’s own calls since the key stopped working on 19 Dec.',
    )
    expect(
      providerBillingLine([cursor], 'cred-cursor', { cursor: { kind: 'checking' } }, today)?.text,
    ).toBe('Checking the key with Cursor…')
  })

  it('is absent for a credential no account covers', () => {
    expect(providerBillingLine([cursor], 'cred-claude', {}, today)).toBeUndefined()
    expect(providerBillingLine(undefined, 'cred-claude', {}, today)).toBeUndefined()
  })
})
