import { describe, expect, it } from 'vitest'
import { storyReadinessView } from './storyReadinessView'
import { STORY_READINESS_COPY } from './storyReadinessViewConstants'

const READY = {
  status: 'pending',
  description: 'The spec.',
  plan: '1. Build it.',
  blockers: [],
  features: [
    {
      id: 'f1',
      title: 'Queue panel',
      status: 'pending',
      acceptance: 'Moves work.',
      plan: '1. Hook.',
      context: ['src/headless'],
    },
  ],
}

describe('storyReadinessView', () => {
  it('reads a story with a spec, a plan and features ready to work as ready', () => {
    expect(storyReadinessView(READY as never)).toEqual({
      shown: true,
      ready: true,
      label: 'Ready',
      hint: STORY_READINESS_COPY.readyHint,
      tone: 'done',
      problems: [],
    })
  })

  it('explains what Not ready means on the badge’s hover', () => {
    const view = storyReadinessView({ ...READY, plan: '' } as never)
    expect(view.hint).toBe(STORY_READINESS_COPY.notReadyHint)
    expect(view.hint).not.toMatch(/\bland/)
    expect(STORY_READINESS_COPY.readyHint).not.toMatch(/\bland/)
  })

  it('shows no badge on a story that is done or deferred, as neither is run', () => {
    expect(storyReadinessView({ ...READY, status: 'done' } as never).shown).toBe(false)
    expect(storyReadinessView({ ...READY, status: 'deferred', plan: '' } as never).shown).toBe(
      false,
    )
    expect(storyReadinessView({ ...READY, status: 'in_progress' } as never).shown).toBe(true)
  })

  it('counts nothing a deferred feature lacks', () => {
    const view = storyReadinessView({
      ...READY,
      plan: '',
      features: [{ id: 'f2', title: 'Later', status: 'deferred', context: [] }],
    } as never)
    expect(view.label).toBe('Not ready · 1')
  })

  it('lists what a story lacks, each with its feature, and counts them on the badge', () => {
    const view = storyReadinessView({
      ...READY,
      plan: '',
      features: [{ ...READY.features[0], acceptance: '', context: [] }],
    } as never)
    expect(view.ready).toBe(false)
    expect(view.tone).toBe('on_hold')
    expect(view.label).toBe('Not ready · 3')
    expect(view.problems.map((p) => [p.kind, p.featureId])).toEqual([
      ['plan', undefined],
      ['acceptance', 'f1'],
      ['context', 'f1'],
    ])
    expect(view.problems[1]?.message).toMatch(/Queue panel/)
    expect(new Set(view.problems.map((p) => p.key)).size).toBe(3)
  })
})
