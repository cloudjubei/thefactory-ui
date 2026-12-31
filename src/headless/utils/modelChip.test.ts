import { describe, expect, it } from 'vitest'

import {
  activeLlmConfig,
  chatChipApiSide,
  chatChipCliSelection,
  modelChipLabel,
  modelChipProviderLabel,
} from './modelChip'

describe('modelChipProviderLabel', () => {
  it('names a known provider as a person reads it, whatever its case', () => {
    expect(modelChipProviderLabel('OpenAI')).toBe('OpenAI')
    expect(modelChipProviderLabel('xai')).toBe('xAI')
  })

  it('keeps an unknown provider as given, and nothing as nothing', () => {
    expect(modelChipProviderLabel('mistral')).toBe('mistral')
    expect(modelChipProviderLabel(undefined)).toBe('')
  })
})

describe('modelChipLabel', () => {
  it('shows the active config of an API chat', () => {
    expect(
      modelChipLabel({
        activeConfig: { provider: 'openai', model: 'gpt-6.1-sol' },
        editable: true,
      }),
    ).toEqual({ provider: 'OpenAI', model: 'gpt-6.1-sol', title: 'OpenAI · gpt-6.1-sol' })
  })

  it('says Off for a chip switched off, whatever it was on before', () => {
    expect(
      modelChipLabel({
        off: true,
        activeConfig: { provider: 'openai', model: 'gpt-6.1-sol' },
        useCli: true,
        activeCli: 'codex',
        editable: true,
      }),
    ).toEqual({ provider: '', model: 'Off', title: 'Off' })
  })

  it('prefers the provider and model the caller names', () => {
    expect(
      modelChipLabel({
        provider: 'anthropic',
        model: 'claude-x',
        activeConfig: { provider: 'openai', model: 'gpt' },
      }),
    ).toMatchObject({ provider: 'Anthropic', model: 'claude-x' })
  })

  it('names a CLI chat by its CLI and the short label of its model', () => {
    expect(
      modelChipLabel({
        useCli: true,
        activeCli: 'claude-code',
        model: 'opus',
        cliModels: [{ id: 'opus', label: 'Claude Opus (alias for latest)' }],
        activeConfig: { provider: 'openai', model: 'gpt' },
      }),
    ).toEqual({ provider: 'Claude Code', model: 'Opus latest', title: 'Claude Code · Opus latest' })
  })

  it('names an API model by its display name, keeping the provider', () => {
    expect(
      modelChipLabel({ activeConfig: { provider: 'anthropic', model: 'claude-opus-5-5' } }),
    ).toEqual({ provider: 'Anthropic', model: 'Opus 5.5', title: 'Anthropic · Opus 5.5' })
  })

  it('names an API model by the catalogue label when one lists its id', () => {
    expect(
      modelChipLabel({
        model: 'claude-sonnet-5-5',
        provider: 'anthropic',
        cliModels: [{ id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (fast)' }],
      }).model,
    ).toBe('Sonnet 5.5')
  })

  it('names a CLI model the catalogue does not list by its display name', () => {
    expect(
      modelChipLabel({ useCli: true, activeCli: 'claude-code', model: 'claude-opus-5-5' }).model,
    ).toBe('Opus 5.5')
  })

  it('names a CLI model the catalogue does not list by its id', () => {
    expect(modelChipLabel({ useCli: true, activeCli: 'codex', model: 'gpt-5.5' }).model).toBe(
      'gpt-5.5',
    )
  })

  it('names Antigravity and keeps the Gemini 4 Hydrogen label', () => {
    expect(
      modelChipLabel({
        useCli: true,
        activeCli: 'antigravity',
        model: 'gemini-4-hydrogen-medium',
        cliModels: [{ id: 'gemini-4-hydrogen-medium', label: 'Gemini 4 Hydrogen' }],
      }),
    ).toEqual({
      provider: 'Antigravity',
      model: 'Gemini 4 Hydrogen',
      title: 'Antigravity · Gemini 4 Hydrogen',
    })
  })

  it('invites a choice when an editable chip has nothing to show', () => {
    expect(modelChipLabel({ editable: true })).toEqual({
      provider: 'Select',
      model: 'model…',
      title: 'Select model',
    })
  })

  it('says unknown when a read-only chip has nothing to show', () => {
    expect(modelChipLabel({})).toEqual({ provider: '—', model: '', title: 'Unknown model' })
  })

  it('says in the title that the sign-in needs renewing', () => {
    expect(
      modelChipLabel({
        useCli: true,
        activeCli: 'codex',
        model: 'm',
        reauthMessage: 'token expired',
      }).title,
    ).toBe('Codex · m — token expired; re-authenticate in Settings')
    expect(
      modelChipLabel({ useCli: true, activeCli: 'codex', model: 'm', reauthMessage: '' }).title,
    ).toBe('Codex · m — sign-in expired; re-authenticate in Settings')
  })
})

describe('activeLlmConfig', () => {
  const configs = [
    { id: 'a', provider: 'openai', model: 'gpt-6.1-sol' },
    { id: 'b', provider: 'anthropic', model: 'claude' },
  ]

  it('is the chosen config while it exists', () => {
    expect(activeLlmConfig(configs, 'b')?.id).toBe('b')
  })

  it('is the first config when the chosen one is gone — what a send runs on', () => {
    expect(activeLlmConfig(configs, 'deleted')?.id).toBe('a')
  })

  it('is the first config when none was chosen on this device', () => {
    expect(activeLlmConfig(configs, null)?.id).toBe('a')
  })

  it('is nothing with no configs', () => {
    expect(activeLlmConfig([], 'a')).toBeNull()
  })
})

describe('chatChipCliSelection', () => {
  const clis = {
    activeCli: 'claude',
    activeCliCredentialId: 'cred-active',
    defaultModel: { claude: 'sonnet', codex: 'gpt-5' } as Record<string, string | undefined>,
  }

  it('shows an API chat as API, seeded on the active CLI', () => {
    expect(chatChipCliSelection({ ...clis })).toEqual({
      useCli: false,
      selectedCli: 'claude',
      selectedCliModelId: 'sonnet',
      credentialId: 'cred-active',
    })
  })

  it('shows the chat’s own CLI binding', () => {
    expect(
      chatChipCliSelection({
        ...clis,
        cliRunner: { tool: 'codex', model: 'gpt-5-mini', credentialId: 'cred-codex' },
      }),
    ).toEqual({
      useCli: true,
      selectedCli: 'codex',
      selectedCliModelId: 'gpt-5-mini',
      credentialId: 'cred-codex',
    })
  })

  it('shows the CLI chosen for a run over the chat’s, at that CLI’s default model', () => {
    expect(
      chatChipCliSelection({
        ...clis,
        cliRunner: { tool: 'claude', model: 'opus' },
        overrideCli: 'codex',
      }),
    ).toMatchObject({ useCli: true, selectedCli: 'codex', selectedCliModelId: 'gpt-5' })
  })

  it('shows the model chosen for a run over everything else', () => {
    expect(
      chatChipCliSelection({
        ...clis,
        cliRunner: { tool: 'claude', model: 'opus' },
        overrideModel: 'haiku',
      }),
    ).toMatchObject({ useCli: true, selectedCli: 'claude', selectedCliModelId: 'haiku' })
  })

  it('shows the API side when the API was chosen for a run, over the chat’s CLI', () => {
    expect(
      chatChipCliSelection({
        ...clis,
        cliRunner: { tool: 'codex', model: 'gpt-5-mini' },
        overrideApi: true,
      }),
    ).toMatchObject({ useCli: false, selectedCli: 'codex' })
  })

  it('has no CLI to show when none is active, bound or chosen', () => {
    expect(
      chatChipCliSelection({ activeCli: null, activeCliCredentialId: null, defaultModel: {} }),
    ).toEqual({
      useCli: false,
      selectedCli: null,
      selectedCliModelId: undefined,
      credentialId: undefined,
    })
  })

  it('works on the login an agent keeps for itself, over the chat’s and the picked one', () => {
    const chat = { tool: 'codex', credentialId: 'chat-login' }
    const own = { ...clis, cliRunner: chat, overrideCli: 'codex', overrideLogin: 'own-login' }
    expect(chatChipCliSelection(own).credentialId).toBe('own-login')
    const { overrideLogin: _own, ...without } = own
    expect(chatChipCliSelection(without).credentialId).toBe('chat-login')
  })

  it('picks Antigravity at the server default Hydrogen model', () => {
    expect(
      chatChipCliSelection({
        ...clis,
        overrideCli: 'antigravity',
        defaultModel: {
          ...clis.defaultModel,
          antigravity: 'gemini-4-hydrogen-medium',
        },
      }),
    ).toMatchObject({
      useCli: true,
      selectedCli: 'antigravity',
      selectedCliModelId: 'gemini-4-hydrogen-medium',
    })
  })
})

describe('chatChipApiSide', () => {
  const chat = { id: 'chat-cfg', name: 'Chat', provider: 'openai', model: 'gpt' }
  const run = { id: 'run-cfg', name: 'Run', provider: 'gemini', model: 'gemini-4' }
  const recent = { id: 'recent-cfg', name: 'Recent', provider: 'anthropic', model: 'claude' }
  const all = [chat, run, recent]

  function wiring() {
    const calls: string[] = []
    return {
      calls,
      input: {
        activeConfig: chat,
        recents: [chat],
        configs: all,
        onPick: (id: string) => calls.push(`chat:${id}`),
        runConfig: run,
        runRecents: [run, recent],
        onPickRunConfig: (id: string) => calls.push(`run:${id}`),
        onOverrideApi: () => calls.push('api'),
      },
    }
  }

  it('shows the chat its own model, and a pick changes the chat', () => {
    const { calls, input } = wiring()
    const side = chatChipApiSide(input, false)
    expect(side.activeConfig).toBe(chat)
    expect(side.recents).toEqual([chat])
    expect(side.configs).toBe(all)
    side.onPick('recent-cfg')
    expect(calls).toEqual(['chat:recent-cfg'])
  })

  it('offers a run the API models runs work on, and a pick sets that model and the API for the run, never the chat', () => {
    const { calls, input } = wiring()
    const side = chatChipApiSide(input, true)
    expect(side.activeConfig).toBe(run)
    expect(side.recents).toEqual([run, recent])
    expect(side.configs).toBe(all)
    side.onPick('recent-cfg')
    expect(calls).toEqual(['run:recent-cfg', 'api'])
  })

  it('still sets the model runs use when nothing reports the API for the run', () => {
    const { calls, input } = wiring()
    const { onOverrideApi: _onOverrideApi, ...withoutReport } = input
    chatChipApiSide(withoutReport, true).onPick('run-cfg')
    expect(calls).toEqual(['run:run-cfg'])
  })

  it('offers an agent that keeps its own model every stored one, and a pick changes that agent alone', () => {
    const { calls, input } = wiring()
    const own = { picked: 'recent-cfg', onPick: (id: string) => calls.push(`own:${id}`) }
    const side = chatChipApiSide({ ...input, own }, true)
    expect(side.activeConfig).toBe(recent)
    expect(side.recents).toBe(all)
    side.onPick('run-cfg')
    expect(calls).toEqual(['own:run-cfg'])
    expect(chatChipApiSide({ ...input, own: { ...own, picked: 'gone' } }, true).activeConfig).toBe(
      null,
    )
  })
})
