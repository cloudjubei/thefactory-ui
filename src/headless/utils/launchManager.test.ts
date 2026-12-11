import { describe, expect, it } from 'vitest'
import { DEFAULT_PROCESS_MANAGER_SETTINGS } from 'thefactory-tools/constants'
import type { ProcessManagerSettings } from 'thefactory-tools/types'

import {
  launchManagerAsked,
  launchManagerMetadata,
  launchManagerModelOf,
  launchManagerModelSlotOf,
  launchManagerView,
} from './launchManager'
import { NO_LAUNCH_MANAGER_PICK } from './launchManagerConstants'
import type { LaunchManagerPick } from './launchManagerTypes'
import type { LaunchModelChipSlot } from './launchAgentPickTypes'

const noop = () => {}

function slot(over: Partial<LaunchModelChipSlot> = {}): LaunchModelChipSlot {
  return {
    model: undefined,
    onPick: noop,
    cli: undefined,
    onPickCli: noop,
    api: false,
    onPickApi: noop,
    effort: undefined,
    onPickEffort: noop,
    ...over,
  }
}

const groupDefaults: ProcessManagerSettings = {
  model: { runner: 'cli', cli: 'codex', model: 'gpt-5.3-codex' },
  limits: { turns: 6, spendUsd: 3, wallClockMs: 30 * 60_000, questions: 2 },
  autonomy: 'recommend',
}

function pick(over: Partial<LaunchManagerPick> = {}): LaunchManagerPick {
  return { ...NO_LAUNCH_MANAGER_PICK, ...over }
}

describe('launchManagerAsked', () => {
  it('reads the manager settings an agent’s launch ask names', () => {
    expect(launchManagerAsked({ manager: { autonomy: 'act', limits: { turns: 3 } } })).toEqual({
      autonomy: 'act',
      limits: { turns: 3 },
    })
  })

  it('ignores an ask with none, or with what is not manager settings', () => {
    expect(launchManagerAsked(undefined)).toBeUndefined()
    expect(launchManagerAsked({ storyId: 's' })).toBeUndefined()
    expect(launchManagerAsked({ manager: { enabled: false } })).toBeUndefined()
    expect(launchManagerAsked({ manager: { autonomy: 'observe' } })).toBeUndefined()
    expect(launchManagerAsked({ manager: 'act' })).toBeUndefined()
  })
})

describe('launchManagerModelOf', () => {
  it('is nothing until a model is picked', () => {
    expect(launchManagerModelOf({ api: false })).toBeUndefined()
  })

  it('reads the API or a CLI with its model and effort', () => {
    expect(launchManagerModelOf({ api: true, effort: 'high' })).toEqual({
      runner: 'api',
      effort: 'high',
    })
    expect(launchManagerModelOf({ api: false, cli: 'claude-code', model: 'opus' })).toEqual({
      runner: 'cli',
      cli: 'claude-code',
      model: 'opus',
    })
  })
})

describe('launchManagerView', () => {
  it('names the run’s model and the defaults while nothing says otherwise', () => {
    const view = launchManagerView({
      defaults: DEFAULT_PROCESS_MANAGER_SETTINGS,
      pick: NO_LAUNCH_MANAGER_PICK,
      runModel: { runner: 'cli', cli: 'claude-code', model: 'claude-opus-5-5' },
    })
    expect(view.label).toBe('Manager · Opus 5.5')
    expect(view.autonomy).toBe('act')
    expect(view.summary).toBe('Act · 20 turns · $10 · 2h · 5 questions')
    expect(view.valid).toBe(true)
    expect(view.limits.map((field) => [field.key, field.text, field.placeholder])).toEqual([
      ['turns', '', 'Default: 20'],
      ['spendUsd', '', 'Default: 10'],
      ['wallClockMs', '', 'Default: 120'],
      ['questions', '', 'Default: 5'],
    ])
  })

  it('says the run’s model when the run names none', () => {
    expect(
      launchManagerView({ defaults: DEFAULT_PROCESS_MANAGER_SETTINGS, pick: pick() }).label,
    ).toBe('Manager · Run’s model')
  })

  it('starts from the scope’s defaults over the run’s model', () => {
    const view = launchManagerView({
      defaults: groupDefaults,
      pick: pick(),
      runModel: { runner: 'api' },
    })
    expect(view.label).toBe('Manager · gpt-5.3-codex')
    expect(view.model).toEqual(groupDefaults.model)
    expect(view.summary).toBe('Recommend · 6 turns · $3 · 30m · 2 questions')
    expect(view.limits[2].placeholder).toBe('Default: 30')
  })

  it('starts from what the agent asked over the defaults', () => {
    const view = launchManagerView({
      asked: { autonomy: 'fullAuto', limits: { spendUsd: 1.5 }, model: { runner: 'api' } },
      defaults: groupDefaults,
      pick: pick(),
    })
    expect(view.label).toBe('Manager · API')
    expect(view.autonomy).toBe('fullAuto')
    expect(view.limits[1]).toMatchObject({ text: '1.5', placeholder: 'Agent asked: 1.5' })
    expect(view.summary).toBe('Full auto · 6 turns · $1.5 · 30m · 2 questions')
  })

  it('shows the person’s picks over everything, and what cannot be a limit', () => {
    const view = launchManagerView({
      asked: { limits: { turns: 9 } },
      defaults: groupDefaults,
      pick: pick({
        model: { api: false, cli: 'claude-code', model: 'sonnet' },
        limits: { turns: '2', wallClockMs: '1.5', questions: '-1' },
        autonomy: 'act',
      }),
    })
    expect(view.label).toBe('Manager · Sonnet')
    expect(view.autonomy).toBe('act')
    expect(view.valid).toBe(false)
    expect(view.limits.map((field) => field.error)).toEqual([
      undefined,
      undefined,
      'Enter a whole number of minutes above 0.',
      'Enter a whole number above 0.',
    ])
  })
})

describe('launchManagerMetadata', () => {
  it('sends nothing while nothing was asked or picked, so the scope’s defaults apply', () => {
    expect(launchManagerMetadata({ pick: pick() })).toEqual({})
  })

  it('sends the agent’s ask as it was', () => {
    const asked = { autonomy: 'recommend' as const, limits: { turns: 3 } }
    expect(launchManagerMetadata({ asked, pick: pick() })).toEqual({ manager: asked })
  })

  it('sends the person’s picks over the ask, an emptied field dropping what was asked', () => {
    expect(
      launchManagerMetadata({
        asked: { limits: { turns: 3, questions: 1 }, model: { runner: 'api' } },
        pick: pick({
          model: { api: false, cli: 'codex' },
          limits: { turns: '', spendUsd: '4', wallClockMs: '45' },
          autonomy: 'fullAuto',
        }),
      }),
    ).toEqual({
      manager: {
        model: { runner: 'cli', cli: 'codex' },
        limits: { questions: 1, spendUsd: 4, wallClockMs: 45 * 60_000 },
        autonomy: 'fullAuto',
      },
    })
  })
})

describe('launchManagerModelSlotOf', () => {
  it('is the manager’s own slot once a model is picked for it', () => {
    const picked = slot({ cli: 'codex' })
    expect(launchManagerModelSlotOf(picked, groupDefaults.model, slot({ api: true }))).toBe(picked)
  })

  it('shows the model it starts from, keeping the manager’s pickers', () => {
    const own = slot()
    expect(launchManagerModelSlotOf(own, { runner: 'api', effort: 'low' }, slot())).toEqual({
      ...own,
      api: true,
      effort: 'low',
    })
    expect(launchManagerModelSlotOf(own, groupDefaults.model, slot())).toEqual({
      ...own,
      cli: 'codex',
      model: 'gpt-5.3-codex',
    })
  })

  it('shows the run’s chip while it starts from the run’s model', () => {
    const own = slot()
    const run = slot({ cli: 'claude-code', model: 'opus', effort: 'high' })
    expect(launchManagerModelSlotOf(own, undefined, run)).toEqual({
      ...own,
      cli: 'claude-code',
      model: 'opus',
      effort: 'high',
    })
  })
})
