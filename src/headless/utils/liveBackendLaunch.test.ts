import { describe, expect, it } from 'vitest'
import {
  PROOF_LIVE_FOCUSED_SPEC_NOTES,
  PROOF_LIVE_RELATED_NOTES,
  PROOF_LIVE_RELATED_SPECS_MAX,
} from 'thefactory-tools/constants'

import {
  groupLaunchLiveTestsMetadata,
  groupLegLiveTestsRows,
  launchLiveBackendView,
  toggleGroupLiveTests,
  withLiveRelatedNotes,
  withoutLiveRelatedNotes,
} from './liveBackendLaunch'
import { LIVE_BACKEND_COPY } from './liveBackendLaunchConstants'
import type { LiveRelatedOffer } from './liveBackendLaunchTypes'

const ONE: LiveRelatedOffer = { specs: ['src/llm/chat.live.test.ts'], overCap: false }
const FOUR: LiveRelatedOffer = {
  specs: ['src/a.live.test.ts', 'src/b/c.live.spec.ts', 'e2e/d.live.ts', 'src/e.live.test.ts'],
  overCap: false,
}
const OVER: LiveRelatedOffer = {
  specs: Array.from({ length: PROOF_LIVE_RELATED_SPECS_MAX + 1 }, (_, i) => `src/p${i}.live.ts`),
  overCap: true,
}

describe('launchLiveBackendView', () => {
  it('lists the one live test it runs, with the cost', () => {
    expect(launchLiveBackendView(ONE, true)).toEqual({
      on: true,
      chip: 'Live backend: 1 test',
      specs: ONE.specs,
      overCap: false,
      cost: LIVE_BACKEND_COPY.cost,
    })
  })

  it('counts several live tests on the chip, listing each', () => {
    const view = launchLiveBackendView(FOUR, true)
    expect([view.chip, view.specs, view.line]).toEqual([
      'Live backend: 4 tests',
      FOUR.specs,
      undefined,
    ])
  })

  it('names one new focused test past the cap, listing none', () => {
    expect(launchLiveBackendView(OVER, true)).toEqual({
      on: true,
      chip: LIVE_BACKEND_COPY.chipOverCap,
      specs: [],
      overCap: true,
      line: LIVE_BACKEND_COPY.overCap,
      cost: LIVE_BACKEND_COPY.cost,
    })
  })

  it('says it is off, with no tests and no cost, whatever the offer', () => {
    for (const offer of [ONE, OVER]) {
      expect(launchLiveBackendView(offer, false)).toEqual({
        on: false,
        chip: LIVE_BACKEND_COPY.chipOff,
        specs: [],
        overCap: offer.overCap,
        line: LIVE_BACKEND_COPY.off,
      })
    }
  })
})

describe('live tests in the notes', () => {
  it('takes the live tests line out, keeping the rest in order', () => {
    const line = PROOF_LIVE_RELATED_NOTES(FOUR.specs)
    expect(withoutLiveRelatedNotes(`Show the retry.\n${line}\nOn both providers.`, FOUR)).toBe(
      'Show the retry.\nOn both providers.',
    )
    expect(withoutLiveRelatedNotes(line, FOUR)).toBe('')
    expect(withoutLiveRelatedNotes(PROOF_LIVE_FOCUSED_SPEC_NOTES, OVER)).toBe('')
  })

  it('leaves notes without the line as they are', () => {
    expect(withoutLiveRelatedNotes('Show the retry.', ONE)).toBe('Show the retry.')
    expect(withoutLiveRelatedNotes(PROOF_LIVE_RELATED_NOTES(ONE.specs), FOUR)).toBe(
      PROOF_LIVE_RELATED_NOTES(ONE.specs),
    )
  })

  it('puts the line back after the notes while on, never while off', () => {
    expect(withLiveRelatedNotes('Show the retry.', ONE, true)).toBe(
      `Show the retry.\n${PROOF_LIVE_RELATED_NOTES(ONE.specs)}`,
    )
    expect(withLiveRelatedNotes('', OVER, true)).toBe(PROOF_LIVE_FOCUSED_SPEC_NOTES)
    expect(withLiveRelatedNotes('Show the retry.', FOUR, false)).toBe('Show the retry.')
  })
})

describe('group launch live tests', () => {
  const legs = [
    {
      projectId: 'web',
      liveRelatedOffers: [
        { featureId: 'f1', title: 'Retry', liveRelated: FOUR },
        { featureId: 'f2', title: 'Core', liveRelated: OVER },
      ],
    },
    {
      projectId: 'api',
      liveRelatedOffers: [{ featureId: 'f9', title: 'Charge', liveRelated: ONE }],
    },
    { projectId: 'tools' },
  ]

  it('shows each offered feature of a leg on, with its chip', () => {
    expect(
      groupLegLiveTestsRows(legs[0]!, {}).map((r) => [r.featureId, r.title, r.view.chip]),
    ).toEqual([
      ['f1', 'Retry', 'Live backend: 4 tests'],
      ['f2', 'Core', LIVE_BACKEND_COPY.chipOverCap],
    ])
    expect(groupLegLiveTestsRows(legs[2]!, {})).toEqual([])
  })

  it('switches one feature off and on again, leaving the others', () => {
    const off = toggleGroupLiveTests({}, 'web', 'f1')
    expect(off).toEqual({ web: ['f1'] })
    expect(groupLegLiveTestsRows(legs[0]!, off).map((r) => r.view.on)).toEqual([false, true])
    expect(toggleGroupLiveTests(off, 'web', 'f1')).toEqual({ web: [] })
  })

  it('sends the features left on, by project, and an empty list for a project all off', () => {
    expect(groupLaunchLiveTestsMetadata(legs, {})).toEqual({
      liveTests: { web: ['f1', 'f2'], api: ['f9'] },
    })
    expect(groupLaunchLiveTestsMetadata(legs, { web: ['f1', 'f2'], api: ['f9'] })).toEqual({
      liveTests: { web: [], api: [] },
    })
  })

  it('sends nothing when no leg offers live tests', () => {
    expect(groupLaunchLiveTestsMetadata([{ projectId: 'tools' }], {})).toBeUndefined()
  })
})
