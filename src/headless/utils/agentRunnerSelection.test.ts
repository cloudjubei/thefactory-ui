import { describe, expect, it } from 'vitest'

import { agentRunCliPickBody, agentRunnerSelectionUpdate } from './agentRunnerSelection'

const NOTHING_PICKED = { runnerKind: false, llmConfig: false, cli: false, apiEffort: false }

describe('agentRunnerSelectionUpdate', () => {
  it('takes the runner and the config the server names', () => {
    expect(
      agentRunnerSelectionUpdate(
        { activeRunnerKind: 'cli', activeLlmConfigId: 'cfg-2' },
        NOTHING_PICKED,
      ),
    ).toEqual({ runnerKind: 'cli', llmConfigId: 'cfg-2', cliModel: null, apiEffort: null })
  })

  it('takes the CLI pick and the API effort the server keeps for every device', () => {
    expect(
      agentRunnerSelectionUpdate(
        {
          activeRunnerKind: 'cli',
          cli: { cli: 'claude-code', model: 'opus', credentialId: 'login-1', effort: 'medium' },
          apiEffort: 'high',
        },
        NOTHING_PICKED,
      ),
    ).toEqual({
      runnerKind: 'cli',
      llmConfigId: null,
      cliModel: { cli: 'claude-code', modelId: 'opus', credentialId: 'login-1', effort: 'medium' },
      apiEffort: 'high',
    })
    expect(agentRunnerSelectionUpdate({ cli: { cli: 'codex' } }, NOTHING_PICKED).cliModel).toEqual({
      cli: 'codex',
    })
  })

  it('keeps a CLI pick or an API effort the person picked while the read was out', () => {
    expect(
      agentRunnerSelectionUpdate(
        { cli: { cli: 'codex' }, apiEffort: 'low' },
        { runnerKind: false, llmConfig: false, cli: true, apiEffort: true },
      ),
    ).toEqual({ llmConfigId: null })
  })

  it('clears the config when the server names none — no config is stored', () => {
    expect(agentRunnerSelectionUpdate({}, NOTHING_PICKED)).toEqual({
      llmConfigId: null,
      cliModel: null,
      apiEffort: null,
    })
  })

  it('keeps a config the person picked while the read was out', () => {
    expect(
      agentRunnerSelectionUpdate(
        { activeRunnerKind: 'api', activeLlmConfigId: 'cfg-old' },
        { runnerKind: false, llmConfig: true, cli: true, apiEffort: true },
      ),
    ).toEqual({ runnerKind: 'api' })
  })

  it('keeps a runner the person picked while the read was out', () => {
    expect(
      agentRunnerSelectionUpdate(
        { activeRunnerKind: 'api', activeLlmConfigId: 'cfg-1' },
        { runnerKind: true, llmConfig: false, cli: true, apiEffort: true },
      ),
    ).toEqual({ llmConfigId: 'cfg-1' })
  })

  it('changes nothing when the read failed', () => {
    expect(agentRunnerSelectionUpdate(undefined, NOTHING_PICKED)).toEqual({})
  })
})

describe('agentRunCliPickBody', () => {
  it('sends a CLI pick as the server keeps it', () => {
    expect(
      agentRunCliPickBody({
        cli: 'claude-code',
        modelId: 'opus',
        credentialId: 'login-1',
        effort: 'medium',
      }),
    ).toEqual({ cli: 'claude-code', model: 'opus', credentialId: 'login-1', effort: 'medium' })
    expect(agentRunCliPickBody({ cli: 'codex' })).toEqual({ cli: 'codex' })
  })

  it('sends null to clear it', () => {
    expect(agentRunCliPickBody(null)).toBeNull()
  })
})
