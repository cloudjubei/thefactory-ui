import { describe, expect, it } from 'vitest'

import {
  signoffAskedDelivered,
  signoffFeatureScope,
  signoffFollowUpFile,
  signoffFollowUpsView,
  signoffSpecCriteria,
} from './signoffSpec'
import { SIGNOFF_SPEC_MOVED } from './signoffSpecConstants'

describe('signoffFeatureScope', () => {
  const asked = { id: '1', title: 'Progress', acceptance: '- Held-out leads' }
  const alsoAsked = { id: '2', title: 'In flight', acceptance: undefined }
  const followUp = {
    id: '3',
    title: 'Pins the next bump',
    acceptance: '- Bump-proof',
    followUp: 'code-review' as const,
  }

  it('tells what was asked from the follow-ups a review filed, each in the story’s order', () => {
    expect(signoffFeatureScope([asked, followUp, alsoAsked])).toEqual({
      asked: [asked, alsoAsked],
      followUps: [followUp],
    })
  })

  it('has every feature asked when none is a follow-up', () => {
    expect(signoffFeatureScope([asked, alsoAsked])).toEqual({
      asked: [asked, alsoAsked],
      followUps: [],
    })
  })
})

describe('signoffAskedDelivered', () => {
  const ran = (featureId: string, key: 'proven' | 'partly' | 'failed' | 'not-run') => ({
    featureId,
    verdict: { key },
  })

  it('counts the asked features that ran and did not fail, never a follow-up', () => {
    expect(
      signoffAskedDelivered(
        [ran('1', 'proven'), ran('2', 'failed'), ran('3', 'proven'), ran('4', 'not-run')],
        [{ id: '3' }],
      ),
    ).toEqual({ done: 1, total: 3 })
  })
})

describe('signoffSpecCriteria', () => {
  it('leaves out the follow-ups a review filed: only what was asked', () => {
    expect(
      signoffSpecCriteria('14', [
        { id: '1', title: 'Progress', acceptance: '- Held-out leads' },
        { id: '2', title: 'Bump', acceptance: '- Bump-proof', followUp: 'code-review' },
      ]).map((g) => g.key),
    ).toEqual(['1'])
  })

  it('groups each feature’s criteria under its chip, in the story’s order', () => {
    expect(
      signoffSpecCriteria('14', [
        { id: '1', title: 'Progress', acceptance: '- Held-out leads\n- Gaps listed' },
        { id: '2', title: 'In flight', acceptance: 'Empty state explains the gap' },
      ]),
    ).toEqual([
      {
        key: '1',
        dependency: '14.1',
        title: 'Progress',
        criteria: ['Held-out leads', 'Gaps listed'],
      },
      {
        key: '2',
        dependency: '14.2',
        title: 'In flight',
        criteria: ['Empty state explains the gap'],
      },
    ])
  })

  it('leaves out a feature that lists no criteria', () => {
    expect(
      signoffSpecCriteria('3', [
        { id: '1', title: 'A', acceptance: undefined },
        { id: '2', title: 'B', acceptance: '  \n ' },
        { id: '3', title: 'C', acceptance: '1. Works' },
      ]).map((g) => g.dependency),
    ).toEqual(['3.3'])
  })

  it("puts a qualified story's project before each feature's chip", () => {
    expect(
      signoffSpecCriteria('docs/s1', [{ id: 'f1', title: 'A', acceptance: '- Works' }]).map(
        (g) => g.dependency,
      ),
    ).toEqual(['docs/s1.f1'])
  })

  it('carries the points another project owns with the feature’s criteria', () => {
    const outside = [{ line: 'The app shows it', owner: 'app' }]
    const [withOutside, without] = signoffSpecCriteria('3', [
      {
        id: '1',
        title: 'A',
        acceptance: '- Works\n- The app shows it',
        acceptanceOutside: outside,
      },
      { id: '2', title: 'B', acceptance: '- Works', acceptanceOutside: [] },
    ])
    expect(withOutside.outside).toEqual(outside)
    expect(without).not.toHaveProperty('outside')
  })

  it('is empty for a story with no features', () => {
    expect(signoffSpecCriteria('3', [])).toEqual([])
  })
})

describe('signoffSpecCriteria — points moved into a follow-up', () => {
  const split = {
    runId: 'r1',
    entryId: 'e1',
    at: 1,
    featureId: 'f1',
    moved: ['Offline keeps the font', 'RTL keeps the font'],
    acceptance: '- Fonts load',
    followUp: { title: 'Font edges', featureId: 'f9' },
  }

  it('says under a feature what moved into which follow-up, each split once', () => {
    const groups = signoffSpecCriteria(
      's',
      [
        { id: 'f1', title: 'Fonts', acceptance: '- Fonts load' },
        { id: 'f2', title: 'Other', acceptance: '- Works' },
      ],
      [split, { ...split, at: 2, moved: ['Slow network'], followUp: { title: 'Network' } }],
    )
    expect(groups[0]!.moved).toEqual([
      SIGNOFF_SPEC_MOVED('Font edges', ['Offline keeps the font', 'RTL keeps the font']),
      SIGNOFF_SPEC_MOVED('Network', ['Slow network']),
    ])
    expect(groups[1]).not.toHaveProperty('moved')
  })

  it('keeps a feature whose every point is gone when something moved out of it', () => {
    expect(
      signoffSpecCriteria('s', [{ id: 'f1', title: 'Fonts', acceptance: undefined }], [split]),
    ).toEqual([
      {
        key: 'f1',
        dependency: 's.f1',
        title: 'Fonts',
        criteria: [],
        moved: [SIGNOFF_SPEC_MOVED('Font edges', split.moved)],
      },
    ])
  })
})

describe('signoffFollowUpFile', () => {
  it('reads the file a review’s follow-up is filed for from its title', () => {
    expect(signoffFollowUpFile('Code review follow-ups: src/index.test.ts')).toBe(
      'src/index.test.ts',
    )
    expect(signoffFollowUpFile('Code quality follow-ups declined: docs/FILE_ORGANISATION.md')).toBe(
      'docs/FILE_ORGANISATION.md',
    )
  })

  it('has no file for a follow-up about findings naming none, or a title of another shape', () => {
    expect(signoffFollowUpFile('Code review follow-ups')).toBeUndefined()
    expect(signoffFollowUpFile('Code review follow-ups declined')).toBeUndefined()
    expect(signoffFollowUpFile('Pins the next bump')).toBeUndefined()
  })
})

describe('signoffFollowUpsView', () => {
  const followUp = (
    id: string,
    status: 'pending' | 'deferred' | 'done' | 'in_progress',
    over: { title?: string; description?: string; findings?: { title: string }[] } = {},
  ) => ({
    id,
    title: over.title ?? `Code review follow-ups: src/${id}.ts`,
    status,
    description: over.description ?? 'Accepted with these findings still open:',
    ...(over.findings ? { findings: over.findings } : {}),
  })

  it('is nothing when no follow-up was filed', () => {
    expect(signoffFollowUpsView('168', [])).toBeUndefined()
  })

  it('counts the follow-ups filed and those not done, by status in the app’s own words', () => {
    const view = signoffFollowUpsView('168', [
      followUp('3', 'deferred'),
      followUp('4', 'deferred'),
      followUp('5', 'done'),
      followUp('6', 'deferred'),
    ])
    expect(view?.summary).toBe('4 review follow-ups filed · 3 deferred')
  })

  it('names each open status in the order the app lists statuses', () => {
    const view = signoffFollowUpsView('168', [
      followUp('3', 'deferred'),
      followUp('4', 'in_progress'),
      followUp('5', 'pending'),
    ])
    expect(view?.summary).toBe('3 review follow-ups filed · 1 pending · 1 working · 1 deferred')
  })

  it('says a single follow-up in the singular, with nothing more when it is done', () => {
    expect(signoffFollowUpsView('168', [followUp('3', 'done')])?.summary).toBe(
      '1 review follow-up filed',
    )
  })

  it('lists each with its chip, its file, its first finding and its status badge', () => {
    const view = signoffFollowUpsView('p/168', [
      followUp('3', 'deferred', {
        title: 'Code review follow-ups: scripts/video-text-engines.mjs',
        findings: [{ title: 'Existing raw benchmark spawns' }, { title: 'Second' }],
      }),
      followUp('5', 'done', {
        title: 'Code quality follow-ups declined',
        description: '\n- Finding declined\nmore',
      }),
    ])
    expect(view?.rows).toEqual([
      {
        key: '3',
        dependency: 'p/168.3',
        file: 'scripts/video-text-engines.mjs',
        finding: 'Existing raw benchmark spawns',
        status: { label: 'Deferred', tone: 'on_hold' },
      },
      {
        key: '5',
        dependency: 'p/168.5',
        file: undefined,
        finding: 'Finding declined',
        status: { label: 'Done', tone: 'done' },
      },
    ])
  })
})
