import { describe, expect, it } from 'vitest'

import type {
  ProcessGroupLeg,
  ProcessGroupRun,
  ProcessPlan,
  ProcessRun,
} from 'thefactory-tools/types'

import type { CheckMethodRow, ReviewTab } from './checkMethodTypes'
import {
  acceptanceCriteriaLines,
  evidenceChipForTab,
  evidenceChipToggle,
  isEvidenceChipSelected,
  openEvidenceChip,
  signoffAttentionItems,
  signoffEvidenceChips,
  signoffFeatureRow,
  signoffFixSentByLine,
  signoffFeaturesDelivered,
  signoffGroupHold,
  signoffMergeHold,
  signoffRunHold,
  signoffProofChips,
  signoffRequestOutcome,
  signoffProofRecordings,
  signoffRecordingsProofLine,
  signoffRowsWithRecordings,
  signoffRunThrough,
  signoffStoryRowOrder,
  signoffTryIt,
} from './signoffPage'
import type { ScreenPair } from './reviewEvidenceViewTypes'

const row = (overrides: Partial<CheckMethodRow> & Pick<CheckMethodRow, 'id'>): CheckMethodRow => ({
  label: overrides.id,
  noun: overrides.id,
  setupVerb: 'set it up',
  state: 'passed',
  tone: 'positive',
  detail: `${overrides.id} detail`,
  durationLabel: undefined,
  output: undefined,
  fill: 'run',
  action: { kind: 'open-proof', tab: 'build' },
  checkIds: [],
  ...overrides,
})

const tab = (id: ReviewTab['id']): ReviewTab => ({ id, label: id, count: undefined })

describe('acceptanceCriteriaLines', () => {
  it('reads one criterion per line, bullets and numbering dropped', () => {
    expect(acceptanceCriteriaLines('- reads PDFs\n2. caches\n* [x] flags binaries\n\n')).toEqual([
      'reads PDFs',
      'caches',
      'flags binaries',
    ])
  })

  it('keeps a single paragraph as one criterion', () => {
    expect(acceptanceCriteriaLines('Works offline.')).toEqual(['Works offline.'])
  })

  it('has none without text', () => {
    expect(acceptanceCriteriaLines(undefined)).toEqual([])
  })
})

describe('signoffAttentionItems', () => {
  it('names a section accepted over its gate, with where to see what Verify said', () => {
    expect(
      signoffAttentionItems([
        { id: 'f1', dependency: 's.f1', label: 'f1', mode: 'live', standing: 'accepted' },
      ]),
    ).toEqual([
      {
        key: 'f1-0',
        sectionId: 'f1',
        dependency: 's.f1',
        label: 'f1',
        text: 'was accepted by you without its Verify step passing.',
        action: 'See what Verify said',
      },
    ])
  })

  it('names the manager when it accepted the section', () => {
    const [item] = signoffAttentionItems([
      {
        id: 'fix-430fd523',
        dependency: undefined,
        label: 'Fix · pass 3',
        mode: 'unknown',
        standing: 'accepted',
        acceptedBy: 'the manager',
      },
    ])
    expect(item?.text).toBe('was accepted by the manager without its Verify step passing.')
  })

  it('names a section verified dry', () => {
    const items = signoffAttentionItems([
      { id: 'f2', dependency: undefined, label: 'Fix · pass 1', mode: 'dry', standing: 'passed' },
    ])
    expect(items.map((i) => i.text)).toEqual(['was verified dry — not against the live backend.'])
  })

  it('gives both lines for an accepted, dry section', () => {
    expect(
      signoffAttentionItems([
        { id: 'f', dependency: undefined, label: 'f', mode: 'dry', standing: 'accepted' },
      ]),
    ).toHaveLength(2)
  })

  it('leaves out a passed live section and one that did not stand', () => {
    expect(
      signoffAttentionItems([
        { id: 'a', dependency: undefined, label: 'a', mode: 'live', standing: 'passed' },
        { id: 'b', dependency: undefined, label: 'b', mode: 'dry', standing: 'failed' },
      ]),
    ).toEqual([])
  })
})

describe('signoffEvidenceChips', () => {
  const order = [
    'report',
    'screens',
    'walkthrough',
    'tests',
    'build',
    'code-review',
    'changes',
  ] as const

  it('opens a checked method on its tab and puts what was not checked last', () => {
    const chips = signoffEvidenceChips(
      [
        row({
          id: 'lint',
          state: 'unconfigured',
          action: { kind: 'request', purpose: 'setup', approachId: undefined },
        }),
        row({ id: 'tests', action: { kind: 'open-proof', tab: 'tests' } }),
        row({ id: 'build' }),
        row({ id: 'report', action: { kind: 'open-proof', tab: 'report' } }),
      ],
      [tab('report'), tab('tests'), tab('build')],
      order,
    )
    expect(chips.map((c) => [c.key, c.target.kind])).toEqual([
      ['report', 'tab'],
      ['tests', 'tab'],
      ['build', 'tab'],
      ['lint', 'missing'],
    ])
  })

  it('opens the code review from its chip even when the run’s changes have a tab of their own', () => {
    const chips = signoffEvidenceChips(
      [row({ id: 'diff', label: 'Code review', action: { kind: 'open-proof', tab: 'changes' } })],
      [tab('code-review'), tab('changes')],
      order,
    )
    expect(chips.map((c) => [c.key, c.target])).toEqual([
      ['diff', { kind: 'tab', tab: 'code-review' }],
      ['tab-changes', { kind: 'tab', tab: 'changes' }],
    ])
  })

  it('explains a missing method in its own words', () => {
    const [chip] = signoffEvidenceChips(
      [row({ id: 'uitests', label: 'UI tests', state: 'unconfigured', detail: 'No UI tests.' })],
      [],
      order,
    )
    expect(chip.target).toEqual({
      kind: 'missing',
      title: 'UI tests — not set up',
      text: 'No UI tests.',
    })
  })

  it('gives a tab that has its own chip words and state, and opens it', () => {
    const left = {
      label: 'Loom walkthrough · 2 to record',
      state: 'unchecked' as const,
      available: { commands: [] },
    }
    const chips = signoffEvidenceChips(
      [row({ id: 'tests', action: { kind: 'open-proof', tab: 'tests' } })],
      [{ ...tab('loom'), chip: left }, tab('tests')],
      ['loom', 'tests'],
    )
    expect(chips.map((c) => c.key)).toEqual(['tab-loom', 'tests'])
    expect(chips[0]).toEqual({
      key: 'tab-loom',
      row: { id: 'walkthrough', ...left },
      target: { kind: 'tab', tab: 'loom' },
    })
  })

  it('still reads a tab with no chip of its own as passed', () => {
    const [chip] = signoffEvidenceChips([], [tab('report')], ['report'])
    expect(chip?.row).toEqual({ id: 'report', label: 'Report', state: 'passed' })
  })

  it('opens the code review for a reviewed change when there is a Code review tab', () => {
    const chips = signoffEvidenceChips(
      [row({ id: 'diff', action: { kind: 'open-proof', tab: 'changes' } })],
      [tab('code-review')],
      order,
    )
    expect(chips[0].target).toEqual({ kind: 'tab', tab: 'code-review' })
  })

  it('explains a reviewed change when no tab holds it', () => {
    const chips = signoffEvidenceChips(
      [row({ id: 'diff', action: { kind: 'open-proof', tab: 'changes' } })],
      [],
      order,
    )
    expect(chips[0].target.kind).toBe('missing')
  })

  it('does not send an unreviewed change to the Code review tab', () => {
    const chips = signoffEvidenceChips(
      [row({ id: 'diff', state: 'unchecked', action: { kind: 'run' } })],
      [tab('code-review')],
      order,
    )
    expect(chips.map((c) => c.key)).toEqual(['tab-code-review', 'diff'])
  })

  it('gives a tab no check stands for a chip of its own, in tab order', () => {
    const chips = signoffEvidenceChips(
      [row({ id: 'tests', action: { kind: 'open-proof', tab: 'tests' } })],
      [tab('tests'), tab('report')],
      order,
    )
    expect(chips.map((c) => [c.key, c.row.id, c.row.label])).toEqual([
      ['tab-report', 'report', 'Report'],
      ['tests', 'tests', 'tests'],
    ])
  })

  it('folds the build, type, lint and format checks into one Checks chip at their worst state', () => {
    const chips = signoffEvidenceChips(
      [
        row({ id: 'report', action: { kind: 'open-proof', tab: 'report' } }),
        row({ id: 'types' }),
        row({ id: 'lint', state: 'flagged' }),
        row({ id: 'format' }),
        row({ id: 'build' }),
        row({ id: 'uitests' }),
      ],
      [tab('report'), tab('build')],
      order,
    )
    expect(chips.map((c) => [c.key, c.row.id, c.row.label, c.row.state])).toEqual([
      ['report', 'report', 'report', 'passed'],
      ['checks', 'build', 'Checks', 'flagged'],
      ['uitests', 'uitests', 'uitests', 'passed'],
    ])
    expect(chips[1].target).toEqual({ kind: 'tab', tab: 'build' })
  })

  it('takes a failed check over an unfinished one when folding', () => {
    const chips = signoffEvidenceChips(
      [row({ id: 'build', state: 'unfinished' }), row({ id: 'types', state: 'failed' })],
      [tab('build')],
      order,
    )
    expect(chips.map((c) => [c.key, c.row.state])).toEqual([['checks', 'failed']])
  })

  it('keeps a lone build check under its own name', () => {
    const chips = signoffEvidenceChips([row({ id: 'lint' })], [tab('build')], order)
    expect(chips.map((c) => [c.key, c.row.label])).toEqual([['lint', 'lint']])
  })

  it('leaves a build check that did not run as its own missing chip', () => {
    const chips = signoffEvidenceChips(
      [
        row({ id: 'types' }),
        row({ id: 'build' }),
        row({
          id: 'lint',
          state: 'unconfigured',
          action: { kind: 'request', purpose: 'setup', approachId: undefined },
        }),
      ],
      [tab('build')],
      order,
    )
    expect(chips.map((c) => [c.key, c.target.kind])).toEqual([
      ['checks', 'tab'],
      ['lint', 'missing'],
    ])
  })
})

describe('signoffProofRecordings', () => {
  const tile = (id: string, over: Record<string, unknown> = {}) =>
    ({ caption: id, ref: { id, kind: 'recording', ...over } }) as never

  it('gathers what counts from every section, once each', () => {
    const shared = tile('a')
    const sections = new Map([
      ['', { recordings: [shared, tile('b', { unvouchedReason: 'Seal lost' })] }],
      ['feature', { recordings: [shared, tile('c')] }],
    ])
    expect(signoffProofRecordings(sections).map((t) => t.ref.id)).toEqual(['a', 'c'])
  })

  it('counts no typed note as a recording', () => {
    const sections = new Map([['', { recordings: [tile('a', { inline: true })] }]])
    expect(signoffProofRecordings(sections)).toEqual([])
  })
})

describe('signoffTryIt', () => {
  const page = (id: string, createdAt: number) =>
    ({
      caption: id,
      ref: { id, runId: 'dev', createdAt, kind: 'try-it', mediaType: 'text/html', label: id },
    }) as never

  it('reads every section’s pages once, newest first', () => {
    const shared = page('shared', 1)
    const sections = new Map([
      ['', { tryIt: [shared] }],
      ['feature', { tryIt: [shared, page('newer', 2)] }],
    ])
    expect(signoffTryIt(sections)?.pages.map((p) => p.id)).toEqual(['newer', 'shared'])
  })

  it('is absent when no page to try was filed', () => {
    expect(signoffTryIt(new Map([['', { tryIt: [] }]]))).toBeUndefined()
  })
})

describe('signoffRunThrough', () => {
  const tile = (id: string, over: Record<string, unknown> = {}) =>
    ({ caption: id, ref: { id, runId: 'tester', createdAt: 1, kind: 'report', ...over } }) as never
  const record = tile('rt', {
    runThroughSections: { scenario: 'Play', reachedEnd: true, summary: 'Fine' },
  })

  it('reads one run-through from every section’s filings and recordings', () => {
    const sections = new Map([
      ['', { runThrough: [record], recordings: [] }],
      [
        'feature',
        {
          runThrough: [tile('issue', { issue: { severity: 'minor', title: 'T', happened: 'H' } })],
          recordings: [tile('video', { kind: 'recording' })],
        },
      ],
    ])
    const view = signoffRunThrough(sections)
    expect(view?.record?.scenario).toBe('Play')
    expect(view?.issues.map((i) => i.key)).toEqual(['issue'])
    expect(view?.recording?.ref.id).toBe('video')
  })

  it('is absent when no tester filed anything', () => {
    expect(signoffRunThrough(new Map([['', { runThrough: [], recordings: [] }]]))).toBeUndefined()
  })
})

describe('signoffRowsWithRecordings', () => {
  const walkthrough = { id: 'walkthrough', state: 'unchecked', detail: 'None' } as CheckMethodRow
  const other = { id: 'tests', state: 'unchecked' } as CheckMethodRow

  it('passes the walkthrough on what the recordings come to', () => {
    const [first, second] = signoffRowsWithRecordings([walkthrough, other], 2)
    expect(first).toMatchObject({
      state: 'passed',
      tone: 'positive',
      detail: '2 recordings that count as proof',
    })
    expect(second).toBe(other)
  })

  it('leaves it alone with nothing to show', () => {
    expect(signoffRowsWithRecordings([walkthrough], 0)[0]).toBe(walkthrough)
  })

  it('never passes a walkthrough that failed', () => {
    const failed = { ...walkthrough, state: 'failed' } as CheckMethodRow
    expect(signoffRowsWithRecordings([failed], 1)[0]).toBe(failed)
  })
})

describe('signoffRecordingsProofLine', () => {
  it('speaks for recordings no walkthrough step does', () => {
    expect(signoffRecordingsProofLine(1)).toEqual({
      word: '1 recording that counts as proof',
      line: undefined,
      check: 'passed',
    })
    expect(signoffRecordingsProofLine(0)).toBeUndefined()
  })
})

describe('isEvidenceChipSelected', () => {
  const chips = signoffEvidenceChips(
    [row({ id: 'build' }), row({ id: 'uitests' }), row({ id: 'lint', state: 'unconfigured' })],
    [tab('build')],
    ['build'],
  )

  it('selects nothing until the person picks a chip', () => {
    expect(chips.some((c) => isEvidenceChipSelected(c, undefined, chips))).toBe(false)
  })

  it('selects chips sharing a tab together', () => {
    expect(isEvidenceChipSelected(chips[1], 'build', chips)).toBe(true)
  })

  it('selects a missing chip alone', () => {
    expect(isEvidenceChipSelected(chips[2], 'lint', chips)).toBe(true)
    expect(isEvidenceChipSelected(chips[0], 'lint', chips)).toBe(false)
  })

  it('selects nothing when there are no chips', () => {
    expect(isEvidenceChipSelected(chips[0], undefined, [])).toBe(false)
  })
})

describe('openEvidenceChip', () => {
  const chips = signoffEvidenceChips(
    [row({ id: 'build' }), row({ id: 'lint', state: 'unconfigured' })],
    [tab('build')],
    ['build'],
  )

  it('opens nothing until a chip is picked', () => {
    expect(openEvidenceChip(chips, undefined)).toBeUndefined()
  })

  it('opens the picked chip', () => {
    expect(openEvidenceChip(chips, 'lint')?.key).toBe('lint')
    expect(openEvidenceChip(chips, 'build')?.key).toBe('build')
  })

  it('opens nothing for a key no chip has', () => {
    expect(openEvidenceChip(chips, 'gone')).toBeUndefined()
  })
})

describe('evidenceChipToggle', () => {
  const chips = signoffEvidenceChips(
    [row({ id: 'build' }), row({ id: 'uitests' }), row({ id: 'lint', state: 'unconfigured' })],
    [tab('build')],
    ['build'],
  )

  it('opens a chip that is closed', () => {
    expect(evidenceChipToggle('lint', undefined, chips)).toBe('lint')
    expect(evidenceChipToggle('lint', 'build', chips)).toBe('lint')
  })

  it('closes the chip that is open', () => {
    expect(evidenceChipToggle('lint', 'lint', chips)).toBeUndefined()
  })

  it('closes a tab from any chip that shares it', () => {
    expect(evidenceChipToggle(chips[1].key, chips[0].key, chips)).toBeUndefined()
  })

  it('toggles a chip outside the evidence chips by its key alone', () => {
    expect(evidenceChipToggle('extra', undefined, chips)).toBe('extra')
    expect(evidenceChipToggle('extra', 'extra', chips)).toBeUndefined()
  })
})

describe('signoffFixSentByLine', () => {
  it('says what sent a fix pass back under a title that names what it fixed', () => {
    expect(signoffFixSentByLine({ findings: ['Pins the bump'], sentBy: 'code-review' })).toBe(
      'Sent back by the code review',
    )
  })

  it('says nothing when the title already says what sent it back, or nothing says', () => {
    expect(signoffFixSentByLine({ findings: [], sentBy: 'code-review' })).toBeUndefined()
    expect(signoffFixSentByLine({ findings: ['Pins the bump'], sentBy: undefined })).toBeUndefined()
  })
})

describe('signoffStoryRowOrder', () => {
  const feature = (id: string, startedAt?: number) => ({ id, startedAt })
  const fix = (id: string, startedAt: number) => ({ id, startedAt })
  const ids = (
    rows: ReturnType<
      typeof signoffStoryRowOrder<
        { id: string; startedAt: number | undefined },
        { id: string; startedAt: number }
      >
    >,
  ) => rows.map((r) => `${r.kind}:${r.kind === 'feature' ? r.feature.id : r.fix.id}`)

  it('interleaves features and fix passes by when each started', () => {
    expect(
      ids(
        signoffStoryRowOrder(
          [feature('f1', 100), feature('f2', 300)],
          [fix('x1', 200), fix('x2', 400)],
        ),
      ),
    ).toEqual(['feature:f1', 'fix:x1', 'feature:f2', 'fix:x2'])
  })

  it('reads a feature’s place from its run, not the story’s order', () => {
    expect(ids(signoffStoryRowOrder([feature('f1', 300), feature('f2', 100)], []))).toEqual([
      'feature:f2',
      'feature:f1',
    ])
  })

  it('puts features with no run after the runs, in the story’s order', () => {
    expect(
      ids(
        signoffStoryRowOrder([feature('f1'), feature('f2', 100), feature('f3')], [fix('x1', 200)]),
      ),
    ).toEqual(['feature:f2', 'fix:x1', 'feature:f1', 'feature:f3'])
  })

  it('keeps a feature ahead of a fix pass that started at the same time', () => {
    expect(ids(signoffStoryRowOrder([feature('f1', 100)], [fix('x1', 100)]))).toEqual([
      'feature:f1',
      'fix:x1',
    ])
  })
})

describe('evidenceChipForTab', () => {
  it('finds the chip that opens a tab', () => {
    const chips = signoffEvidenceChips(
      [row({ id: 'tests', action: { kind: 'open-proof', tab: 'tests' } })],
      [tab('tests')],
      ['tests'],
    )
    expect(evidenceChipForTab(chips, 'tests')?.key).toBe('tests')
    expect(evidenceChipForTab(chips, 'build')).toBeUndefined()
  })
})

describe('signoffProofChips', () => {
  it('marks each plan kind by how it stands', () => {
    expect(
      signoffProofChips([
        { kind: 'unit-tests', label: 'Unit tests', word: 'Met', detail: '10 new', tone: 'done' },
        { kind: 'checks', label: 'Checks', word: 'Not met', detail: 'build failed', tone: 'stuck' },
        { kind: 'manual', label: 'Manual', word: 'Yours', detail: 'check it', tone: 'neutral' },
        {
          kind: 'code-review',
          label: 'Code review',
          word: 'Unchecked',
          detail: 'x',
          tone: 'review',
        },
      ]).map((c) => [c.label, c.mark, c.tone, c.detail]),
    ).toEqual([
      ['Unit tests', '✓', 'done', 'Met — 10 new'],
      ['Checks', '✗', 'stuck', 'Not met — build failed'],
      ['Manual', '•', 'neutral', 'Yours — check it'],
      ['Code review', '○', 'review', 'Unchecked — x'],
    ])
  })

  it('has none for a run launched without a plan', () => {
    expect(signoffProofChips(undefined)).toEqual([])
  })
})

describe('signoffFeatureRow', () => {
  const base = {
    key: 'f1',
    dependency: 's.f1',
    label: '#1.1',
    title: 'Read PDFs',
    proofPlan: undefined,
    acceptance: '- a\n- b',
    judgement: undefined,
    criteriaMet: undefined,
    status: { tone: 'done' as const, label: 'Verify passed' },
    facts: { costLabel: undefined, durationLabel: undefined },
  }

  it('counts the asked criteria the review found met', () => {
    expect(
      signoffFeatureRow({ ...base, judgement: { asked: 2, judged: 2, met: 1 } }).criteriaLine,
    ).toBe('1 of 2 criteria met')
  })

  it('says how many asked criteria the review did not judge, whatever its own tally says', () => {
    expect(
      signoffFeatureRow({
        ...base,
        judgement: { asked: 2, judged: 1, met: 1 },
        criteriaMet: { met: 7, total: 7 },
      }).criteriaLine,
    ).toBe('1 of 2 criteria judged met · 1 not judged')
  })

  it('takes the review’s own tally only for a feature that asked for no criteria', () => {
    expect(
      signoffFeatureRow({ ...base, acceptance: undefined, criteriaMet: { met: 3, total: 3 } })
        .criteriaLine,
    ).toBe('3 of 3 criteria met')
  })

  it('counts the criteria asked for otherwise', () => {
    const view = signoffFeatureRow(base)
    expect(view.criteria).toEqual(['a', 'b'])
    expect(view.criteriaLine).toBe('2 acceptance criteria')
  })

  it('names a single criterion in the singular, and none when there are none', () => {
    expect(signoffFeatureRow({ ...base, acceptance: 'one' }).criteriaLine).toBe(
      '1 acceptance criterion',
    )
    expect(signoffFeatureRow({ ...base, acceptance: undefined }).criteriaLine).toBeUndefined()
  })
})

describe('signoffRequestOutcome', () => {
  const pair = (counted: boolean): ScreenPair => ({
    key: 'fix::viewer-overview',
    index: 1,
    title: 'Viewer Overview — thefactory-knowledge (self)',
    class: 'pair',
    counted,
  })
  const fix = {
    sectionId: 'fix:e9de08df',
    label: 'Fix · pass 3',
    sentBy: 'sign-off' as const,
    note: 'Show me the viewer’s Overview on screen, before and after',
    proofPlan: undefined,
    unmetRequest: undefined,
  }

  it('says the person’s request is met, with the before/after pairs its verify counted', () => {
    expect(signoffRequestOutcome(fix, { standing: 'passed', pairs: [pair(true)] })).toEqual({
      sectionId: 'fix:e9de08df',
      label: 'Fix · pass 3',
      state: 'met',
      text: 'Your request “Show me the viewer’s Overview on screen, before and after” is met — 1 before/after pair',
      pairs: [pair(true)],
    })
  })

  it('counts only the pairs the gate counted', () => {
    const outcome = signoffRequestOutcome(fix, {
      standing: 'passed',
      pairs: [pair(true), { ...pair(false), key: 'other' }],
    })
    expect(outcome?.pairs).toHaveLength(1)
  })

  it('says why the request is not met when the fix found it unmet', () => {
    expect(
      signoffRequestOutcome(
        { ...fix, unmetRequest: 'the viewer has no Overview route yet' },
        { standing: 'passed', pairs: [pair(true)] },
      ),
    ).toMatchObject({
      state: 'unmet',
      text: 'Your request “Show me the viewer’s Overview on screen, before and after” is not met: the viewer has no Overview route yet',
      pairs: [],
    })
  })

  it('names the proof asked for when the person wrote no note', () => {
    expect(
      signoffRequestOutcome(
        {
          ...fix,
          note: undefined,
          proofPlan: [
            {
              kind: 'ui-before-after',
              label: 'Before/after screens',
              tone: 'done',
              word: 'Met',
              detail: '',
            },
          ],
        },
        { standing: 'passed', pairs: [] },
      )?.text,
    ).toBe('Your request for before/after screens is met')
  })

  it('says nothing for a pass nobody asked for, or one whose verify has not passed', () => {
    expect(
      signoffRequestOutcome({ ...fix, sentBy: 'code-review' }, { standing: 'passed', pairs: [] }),
    ).toBeUndefined()
    expect(signoffRequestOutcome(fix, { standing: 'failed', pairs: [] })).toBeUndefined()
    expect(signoffRequestOutcome(fix, undefined)).toBeUndefined()
  })
})

describe('signoffFeaturesDelivered', () => {
  it('counts every feature that ran and did not fail', () => {
    expect(signoffFeaturesDelivered({ total: 4, failed: 1, notRun: 1 })).toEqual({
      done: 2,
      total: 4,
    })
  })
})

describe('signoffMergeHold', () => {
  const leg = (
    id: string,
    status: ProcessGroupLeg['status'],
    dependsOn: string[] = [],
  ): ProcessGroupLeg => ({ id, projectId: id, storyId: `s-${id}`, title: id, dependsOn, status })
  const nameOf = (id: string) => `thefactory-${id}`

  it('says nothing when every leg it depends on is merged', () => {
    const group = { legs: [leg('tools', 'integrated'), leg('ui', 'at-sign-off', ['tools'])] }
    expect(signoffMergeHold(group, 'ui', nameOf)).toBeUndefined()
  })

  it('says nothing for a leg that depends on nothing', () => {
    expect(
      signoffMergeHold({ legs: [leg('tools', 'at-sign-off')] }, 'tools', nameOf),
    ).toBeUndefined()
  })

  it('names the one project it waits on, and where it stands', () => {
    const group = { legs: [leg('backend', 'running'), leg('ui', 'at-sign-off', ['backend'])] }
    expect(signoffMergeHold(group, 'ui', nameOf)).toEqual({
      reason: 'Merges after thefactory-backend is merged',
      waitingOn: [
        { key: 'backend', name: 'thefactory-backend', status: 'running', tone: 'running' },
      ],
    })
  })

  it('lists several projects it waits on', () => {
    const group = {
      legs: [
        leg('a', 'blocked'),
        leg('b', 'at-sign-off'),
        leg('c', 'integrated'),
        leg('ui', 'at-sign-off', ['a', 'b', 'c']),
      ],
    }
    const hold = signoffMergeHold(group, 'ui', nameOf)
    expect(hold?.reason).toBe('Merges after thefactory-a and thefactory-b are merged')
    expect(hold?.waitingOn.map((l) => l.status)).toEqual(['waiting on another project', 'sign off'])
  })

  it('reads a leg it waits on whose run committed nothing as done with nothing changed, never merging', () => {
    const settling: ProcessGroupLeg = { ...leg('backend', 'integrating'), committedNothing: true }
    const group = { legs: [settling, leg('ui', 'at-sign-off', ['backend'])] }
    expect(signoffMergeHold(group, 'ui', nameOf)?.waitingOn).toEqual([
      {
        key: 'backend',
        name: 'thefactory-backend',
        status: 'done · nothing changed',
        tone: 'done',
      },
    ])
  })

  it('says it goes after a project whose run committed nothing is done, by its display name', () => {
    const settling: ProcessGroupLeg = { ...leg('backend', 'integrating'), committedNothing: true }
    const group = { legs: [settling, leg('ui', 'at-sign-off', ['backend'])] }
    expect(signoffMergeHold(group, 'ui', nameOf)?.reason).toBe(
      'Goes after thefactory-backend is done',
    )
  })

  it('says it merges after the project with work and goes after the one that changed nothing', () => {
    const settling: ProcessGroupLeg = { ...leg('backend', 'integrating'), committedNothing: true }
    const group = {
      legs: [leg('db', 'running'), settling, leg('ui', 'at-sign-off', ['db', 'backend'])],
    }
    expect(signoffMergeHold(group, 'ui', nameOf)?.reason).toBe(
      'Merges after thefactory-db is merged and thefactory-backend is done',
    )
  })
})

describe('signoffGroupHold', () => {
  it('takes Approve away and says where it is decided, with nothing to wait on', () => {
    expect(signoffGroupHold()).toEqual({
      reason: 'Decided once for all repos, at the group sign-off',
      waitingOn: [],
      openLabel: 'Open the group sign-off',
    })
  })
})

describe('signoffRunHold', () => {
  const plan = {
    steps: [{ id: 'sign', name: 'Sign off', kind: 'gate', signOff: true }],
  } as unknown as ProcessPlan
  const legRun = (groupLegId: string | undefined, buildMode: string): ProcessRun =>
    ({
      status: 'parked',
      park: { reason: 'gate', stepId: 'sign' },
      plan,
      input: { groupBuildMode: buildMode },
      ...(groupLegId ? { groupLegId } : {}),
    }) as unknown as ProcessRun
  const leg = (
    id: string,
    projectId: string,
    status: ProcessGroupLeg['status'],
    dependsOn: string[] = [],
  ): ProcessGroupLeg => ({ id, projectId, storyId: `s-${id}`, title: projectId, dependsOn, status })
  const nameOf = (id: string) => `Project ${id}`
  const onBranch = (legs: ProcessGroupLeg[]) =>
    ({ buildMode: 'on-branch', legs }) as unknown as ProcessGroupRun

  it('offers Approve on an independent on-branch leg, read by its leg id', () => {
    const group = onBranch([
      leg('leg-ios', 'covision-ios', 'at-sign-off'),
      leg('leg-android', 'covision-android', 'running'),
    ])
    expect(signoffRunHold(legRun('leg-ios', 'on-branch'), group, nameOf)).toBeUndefined()
  })

  it('holds an on-branch leg another leg builds on for the group sign-off', () => {
    const group = onBranch([
      leg('leg-api', 'api', 'at-sign-off'),
      leg('leg-app', 'app', 'running', ['leg-api']),
    ])
    expect(signoffRunHold(legRun('leg-api', 'on-branch'), group, nameOf)).toEqual(
      signoffGroupHold(),
    )
  })

  it('names the leg a merge-first leg waits on, read by its leg id', () => {
    const group = {
      legs: [leg('leg-api', 'api', 'running'), leg('leg-app', 'app', 'at-sign-off', ['leg-api'])],
    }
    expect(signoffRunHold(legRun('leg-app', 'merge-first'), group, nameOf)?.waitingOn).toEqual([
      expect.objectContaining({ key: 'leg-api', name: 'Project api' }),
    ])
  })

  it('offers Approve on a run with no group at hand or no leg', () => {
    expect(signoffRunHold(legRun(undefined, 'merge-first'), undefined, nameOf)).toBeUndefined()
    expect(signoffRunHold(legRun(undefined, 'merge-first'), { legs: [] }, nameOf)).toBeUndefined()
  })
})
