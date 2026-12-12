import { describe, expect, it } from 'vitest'

import { NO_LAUNCH_AGENT_PICK } from './launchAgentPickConstants'
import { pickLaunchCli } from './launchAgentPick'
import { scopeManagerDefaultsBody, scopeManagerFallbackLabel } from './scopeManagerDefaults'
import { SCOPE_MANAGER_DEFAULTS_COPY } from './scopeManagerDefaultsConstants'

const nothing = { model: NO_LAUNCH_AGENT_PICK, limits: {} }

describe('scopeManagerDefaultsBody', () => {
  it('keeps what the scope has when nothing is picked', () => {
    const own = { autonomy: 'act' as const, limits: { turns: 3 } }
    expect(scopeManagerDefaultsBody(own, nothing)).toEqual(own)
  })

  it('puts each pick over what the scope has, an emptied limit dropping it', () => {
    const own = { autonomy: 'act' as const, limits: { turns: 3, spendUsd: 2 } }
    expect(
      scopeManagerDefaultsBody(own, {
        model: pickLaunchCli('codex', undefined, 'gpt-5'),
        limits: { turns: '', questions: '4' },
        autonomy: 'recommend',
      }),
    ).toEqual({
      model: { runner: 'cli', cli: 'codex', model: 'gpt-5' },
      limits: { spendUsd: 2, questions: 4 },
      autonomy: 'recommend',
    })
  })

  it('sets the fallback model picked, and clears it for null', () => {
    const fallbackModel = { runner: 'api' as const }
    expect(scopeManagerDefaultsBody({}, { ...nothing, fallbackModel })).toEqual({ fallbackModel })
    expect(
      scopeManagerDefaultsBody(
        { fallbackModel, autonomy: 'act' },
        { ...nothing, fallbackModel: null },
      ),
    ).toEqual({ autonomy: 'act' })
  })
})

describe('scopeManagerFallbackLabel', () => {
  it('names the fallback model, or says none is set', () => {
    expect(scopeManagerFallbackLabel({ runner: 'cli', cli: 'codex', model: 'gpt-5' })).toContain(
      'gpt-5',
    )
    expect(scopeManagerFallbackLabel(undefined)).toBe(SCOPE_MANAGER_DEFAULTS_COPY.noFallback)
  })
})
