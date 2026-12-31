import type { ProcessDefinition } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'
import { oneShotProcessOf, oneShotStartView, withProcessOneShot } from './oneShotStart'
import { ONE_SHOT_START_COPY } from './oneShotStartConstants'

const definition: ProcessDefinition = {
  id: 'sum-up',
  name: 'Sum up',
  description: 'Reads the notes and sums them up.',
  steps: [],
  loops: [],
  version: 1,
  updatedAt: 0,
}

describe('oneShotProcessOf', () => {
  it('says what a one-shot process does, and nothing of any other', () => {
    expect(oneShotProcessOf({ ...definition, oneShot: true })).toEqual({
      name: 'Sum up',
      description: 'Reads the notes and sums them up.',
    })
    expect(oneShotProcessOf({ name: 'Bare', oneShot: true })).toEqual({ name: 'Bare' })
    expect(oneShotProcessOf(definition)).toBeUndefined()
    expect(oneShotProcessOf(undefined)).toBeUndefined()
  })
})

describe('oneShotStartView', () => {
  it('is headed by the process, and says when an agent asks, with its reason', () => {
    const own = oneShotStartView({ name: 'Sum up' })
    expect(own).toMatchObject({ ask: ONE_SHOT_START_COPY.ask, headline: 'Sum up', verb: 'Start' })
    expect(own).not.toHaveProperty('why')
    expect(
      oneShotStartView({ name: 'Sum up' }, { byAgent: true, why: 'You asked.' }),
    ).toMatchObject({ ask: ONE_SHOT_START_COPY.agentAsk, why: 'You asked.' })
  })
})

describe('withProcessOneShot', () => {
  it('switches it on, and off leaves nothing on the definition', () => {
    const on = withProcessOneShot(definition, true)
    expect(on).toEqual({ ...definition, oneShot: true })
    expect(withProcessOneShot(on, false)).toEqual(definition)
  })
})
