import { describe, expect, it, vi } from 'vitest'

import {
  emptyHostProofDraft,
  fileHostProof,
  groupHostProofTarget,
  endGroupProofSettle,
  groupProofPicks,
  hostProofLine,
  hostProofSettles,
  picksWithout,
  startGroupProofSettle,
  hostProofPickOf,
  hostProofProblem,
  hostProofSummary,
  hostProofUploads,
} from './hostProof'
import { HOST_PROOF_LOG_NAME, HOST_PROOF_TEXT } from './hostProofConstants'
import type {
  GroupProofSettleState,
  GroupProofTargets,
  HostProofDraft,
  HostProofPick,
  HostProofPickGroup,
} from './hostProofTypes'

const shot = (name: string) => ({ name, size: 1, blob: new Blob(['x']) })
const draft = (over: Partial<HostProofDraft> = {}): HostProofDraft => ({
  ...emptyHostProofDraft(),
  ...over,
})
const testRun = (over: Partial<HostProofDraft> = {}) =>
  draft({ mode: 'test-run', testCommand: 'npm test', ...over })

describe('emptyHostProofDraft', () => {
  it('starts on files, nothing given, a test run passing', () => {
    expect(emptyHostProofDraft()).toEqual({
      mode: 'files',
      files: [],
      label: '',
      featureId: '',
      pick: '',
      testCommand: '',
      testCommit: '',
      testResult: 'passed',
      testLog: '',
    })
  })
})

describe('hostProofProblem', () => {
  it('asks what it proves first when the picker needs a choice', () => {
    const ready = draft({ files: [shot('a.png')] })
    expect(hostProofProblem(ready, true)).toBe(HOST_PROOF_TEXT.needsPick)
    expect(hostProofProblem({ ...ready, pick: 'f:leg-web:f-1' }, true)).toBeUndefined()
    expect(hostProofProblem(ready, false)).toBeUndefined()
    expect(hostProofProblem(draft(), true)).toBe(HOST_PROOF_TEXT.needsPick)
  })

  it('asks for a file before files can be filed', () => {
    expect(hostProofProblem(draft())).toBe(HOST_PROOF_TEXT.needsFile)
    expect(hostProofProblem(draft({ files: [shot('a.png')] }))).toBeUndefined()
  })

  it('asks for the command of a test run', () => {
    expect(hostProofProblem(testRun({ testCommand: '  ' }))).toBe(HOST_PROOF_TEXT.needsCommand)
  })

  it('asks for a commit that is a sha, taking none', () => {
    expect(hostProofProblem(testRun({ testCommit: 'main' }))).toBe(HOST_PROOF_TEXT.badCommit)
    expect(hostProofProblem(testRun({ testCommit: ' e9b1b62 ' }))).toBeUndefined()
    expect(hostProofProblem(testRun())).toBeUndefined()
  })
})

describe('hostProofUploads', () => {
  it('files each file against the item, with no label when there are several', () => {
    const uploads = hostProofUploads(
      draft({ files: [shot('a.png'), shot('b.png')], label: 'After reload' }),
      { needsYouItemId: 'ny-0a1b2c3d' },
    )
    expect(uploads.map((u) => [u.file.name, u.proof])).toEqual([
      ['a.png', { needsYouItemId: 'ny-0a1b2c3d' }],
      ['b.png', { needsYouItemId: 'ny-0a1b2c3d' }],
    ])
  })

  it('labels one file, against the feature chosen', () => {
    const [upload] = hostProofUploads(
      draft({ files: [shot('a.png')], label: ' After reload ', featureId: 'f1' }),
      {},
    )
    expect(upload?.proof).toEqual({ featureId: 'f1', label: 'After reload' })
  })

  it('files a test run as its log, with the run’s command, commit and result', async () => {
    const [upload, ...rest] = hostProofUploads(
      testRun({
        testCommit: ' E9B1B62 ',
        testResult: 'failed',
        testLog: '1 failed',
        label: 'e2e',
      }),
      { needsYouItemId: 'ny-0a1b2c3d' },
    )
    expect(rest).toEqual([])
    expect(upload?.file.name).toBe(HOST_PROOF_LOG_NAME)
    expect(upload?.proof).toEqual({
      needsYouItemId: 'ny-0a1b2c3d',
      label: 'e2e',
      testRun: { command: 'npm test', commit: 'e9b1b62', result: 'failed' },
    })
    const file = upload!.file as { blob: Blob; size: number }
    expect(await file.blob.text()).toBe('1 failed')
    expect(file.size).toBe(8)
  })

  it('writes the command and result as the log when none was pasted', async () => {
    const [upload] = hostProofUploads(testRun(), {})
    expect(await (upload!.file as { blob: Blob }).blob.text()).toBe('$ npm test\npassed\n')
  })
})

describe('hostProofSummary', () => {
  it('is the label when given', () => {
    expect(hostProofSummary(draft({ label: ' Saved goal ', files: [shot('a.png')] }))).toBe(
      'Saved goal',
    )
  })

  it('says how a test run ended', () => {
    expect(hostProofSummary(testRun())).toBe(HOST_PROOF_TEXT.testRunSummary('npm test', 'passed'))
  })

  it('counts the files filed', () => {
    expect(hostProofSummary(draft({ files: [shot('a.png')] }))).toBe(
      HOST_PROOF_TEXT.filesSummary(1),
    )
    expect(hostProofSummary(draft({ files: [shot('a'), shot('b')] }))).toBe(
      HOST_PROOF_TEXT.filesSummary(2),
    )
  })
})

describe('hostProofLine', () => {
  it('says a host test run in a line', () => {
    expect(
      hostProofLine({
        testRun: { command: 'npm test', commit: 'e9b1b62aa', result: 'passed' },
        ranOn: 'host',
      }),
    ).toBe('`npm test` at e9b1b62: passed · on the host')
  })

  it('says only where it ran, without a test run', () => {
    expect(hostProofLine({ ranOn: 'host' })).toBe('on the host')
    expect(hostProofLine({})).toBeUndefined()
  })
})

describe('fileHostProof', () => {
  it('files each upload in turn, then settles the item citing every one', async () => {
    const add = vi
      .fn()
      .mockResolvedValueOnce({ evidenceId: 'ev-1' })
      .mockResolvedValueOnce({ evidenceId: 'ev-2' })
    const settle = vi.fn().mockResolvedValue(true)
    const uploads = hostProofUploads(draft({ files: [shot('a'), shot('b')] }), {})
    expect(await fileHostProof(uploads, add, settle)).toEqual({
      ok: true,
      evidenceIds: ['ev-1', 'ev-2'],
    })
    expect(add).toHaveBeenNthCalledWith(1, uploads[0]!.file, uploads[0]!.proof)
    expect(settle).toHaveBeenCalledWith(['ev-1', 'ev-2'])
  })

  it('stops at a file not filed, settling nothing', async () => {
    const add = vi
      .fn()
      .mockResolvedValueOnce({ evidenceId: 'ev-1' })
      .mockResolvedValueOnce(undefined)
    const settle = vi.fn()
    const uploads = hostProofUploads(draft({ files: [shot('a'), shot('b'), shot('c')] }), {})
    expect(await fileHostProof(uploads, add, settle)).toEqual({
      ok: false,
      error: HOST_PROOF_TEXT.notFiled('b'),
      evidenceIds: ['ev-1'],
    })
    expect(add).toHaveBeenCalledTimes(2)
    expect(settle).not.toHaveBeenCalled()
  })

  it('says the item was not settled when the decision is refused', async () => {
    const add = vi.fn().mockResolvedValue({ evidenceId: 'ev-1' })
    const uploads = hostProofUploads(draft({ files: [shot('a')] }), {})
    expect(await fileHostProof(uploads, add, vi.fn().mockResolvedValue(false))).toEqual({
      ok: false,
      error: HOST_PROOF_TEXT.notSettled,
      evidenceIds: ['ev-1'],
    })
  })

  it('files without settling anything when there is nothing to settle', async () => {
    const add = vi.fn().mockResolvedValue({ evidenceId: 'ev-1' })
    const uploads = hostProofUploads(draft({ files: [shot('a')] }), {})
    expect(await fileHostProof(uploads, add)).toEqual({ ok: true, evidenceIds: ['ev-1'] })
  })
})

const targets = (legs: GroupProofTargets['legs']): GroupProofTargets => ({ legs })
const REPOS = [
  { legId: 'leg-web', name: 'Web' },
  { legId: 'leg-api', name: 'API' },
]

describe('groupProofPicks', () => {
  it('offers each leg’s features under its repo, then the open items under Needs you', () => {
    expect(
      groupProofPicks(
        targets([
          {
            legId: 'leg-web',
            projectId: 'web',
            features: [{ id: 'f-1', title: 'Picker' }],
            needsYou: [{ id: 'ny-0000000a', text: 'Check the picker.' }],
          },
          {
            legId: 'leg-api',
            projectId: 'api',
            features: [{ id: 'f-2', title: 'Route' }],
            needsYou: [{ id: 'ny-0000000b', text: 'Check the route.' }],
          },
        ]),
        REPOS,
      ),
    ).toEqual([
      {
        key: 'leg-web',
        label: 'Web',
        picks: [
          { key: 'f:leg-web:f-1', label: 'Picker', proof: { featureId: 'f-1' }, onLeg: 'leg-web' },
        ],
      },
      {
        key: 'leg-api',
        label: 'API',
        picks: [
          { key: 'f:leg-api:f-2', label: 'Route', proof: { featureId: 'f-2' }, onLeg: 'leg-api' },
        ],
      },
      {
        key: 'needs-you',
        label: HOST_PROOF_TEXT.needsYouGroup,
        picks: [
          {
            key: 'ny:leg-web:ny-0000000a',
            label: HOST_PROOF_TEXT.itemIn('Web', 'Check the picker.'),
            proof: { needsYouItemId: 'ny-0000000a' },
            onLeg: 'leg-web',
          },
          {
            key: 'ny:leg-api:ny-0000000b',
            label: HOST_PROOF_TEXT.itemIn('API', 'Check the route.'),
            proof: { needsYouItemId: 'ny-0000000b' },
            onLeg: 'leg-api',
          },
        ],
      },
    ])
  })

  it('names items by their words alone with one repo, and skips repos with nothing to prove', () => {
    expect(
      groupProofPicks(
        targets([
          {
            legId: 'leg-web',
            projectId: 'web',
            features: [],
            needsYou: [{ id: 'ny-0000000a', text: 'Check.' }],
          },
        ]),
        REPOS,
      ),
    ).toEqual([
      {
        key: 'needs-you',
        label: HOST_PROOF_TEXT.needsYouGroup,
        picks: [
          {
            key: 'ny:leg-web:ny-0000000a',
            label: 'Check.',
            proof: { needsYouItemId: 'ny-0000000a' },
            onLeg: 'leg-web',
          },
        ],
      },
    ])
  })

  it('names the leg on an id another leg also has, and falls back to the project for a repo not listed', () => {
    const picks = groupProofPicks(
      targets([
        {
          legId: 'leg-web',
          projectId: 'web',
          features: [],
          needsYou: [{ id: 'ny-0000000a', text: 'Same.' }],
        },
        {
          legId: 'leg-x',
          projectId: 'x-project',
          features: [{ id: 'f-9', title: 'Nine' }],
          needsYou: [{ id: 'ny-0000000a', text: 'Same.' }],
        },
      ]),
      REPOS,
    )
    expect(picks[0]).toEqual({
      key: 'leg-x',
      label: 'x-project',
      picks: [{ key: 'f:leg-x:f-9', label: 'Nine', proof: { featureId: 'f-9' }, onLeg: 'leg-x' }],
    })
    expect(picks[1]?.picks).toEqual([
      expect.objectContaining({ legId: 'leg-web', label: HOST_PROOF_TEXT.itemIn('Web', 'Same.') }),
      expect.objectContaining({
        legId: 'leg-x',
        label: HOST_PROOF_TEXT.itemIn('x-project', 'Same.'),
      }),
    ])
  })

  it('offers nothing for no legs', () => {
    expect(groupProofPicks(targets([]), REPOS)).toEqual([])
  })
})

describe('hostProofPickOf', () => {
  const groups: HostProofPickGroup[] = [
    {
      key: 'a',
      label: 'A',
      picks: [{ key: 'f:a:1', label: 'One', proof: { featureId: '1' }, onLeg: 'a' }],
    },
    {
      key: 'b',
      label: 'B',
      picks: [{ key: 'ny:b:2', label: 'Two', proof: { needsYouItemId: '2' }, onLeg: 'b' }],
    },
  ]
  it('finds the pick in any group, and nothing for none or an unknown key', () => {
    expect(hostProofPickOf(groups, 'ny:b:2')?.label).toBe('Two')
    expect(hostProofPickOf(groups, '')).toBeUndefined()
    expect(hostProofPickOf(groups, 'f:z:9')).toBeUndefined()
  })
})

describe('groupHostProofTarget', () => {
  it('leaves the leg to the route unless the pick names one', () => {
    expect(
      groupHostProofTarget('g1', {
        key: 'f:a:1',
        label: 'One',
        proof: { featureId: '1' },
        onLeg: 'a',
      }),
    ).toEqual({ kind: 'group', groupRunId: 'g1' })
    expect(
      groupHostProofTarget('g1', {
        key: 'ny:a:2',
        label: 'Two',
        proof: { needsYouItemId: '2' },
        onLeg: 'a',
        legId: 'a',
      }),
    ).toEqual({ kind: 'group', groupRunId: 'g1', legId: 'a' })
  })
})

describe('hostProofUploads for a pick', () => {
  it('files what the pick proves over the form’s own feature', () => {
    const [upload] = hostProofUploads(draft({ files: [shot('a.png')], featureId: 'f-old' }), {
      featureId: 'f-1',
    })
    expect(upload?.proof).toEqual({ featureId: 'f-1' })
  })
})

const ITEM_PICK: HostProofPick = {
  key: 'ny:web:ny-0000000a',
  label: 'Check the picker.',
  proof: { needsYouItemId: 'ny-0000000a' },
  onLeg: 'web',
}
const FEATURE_PICK: HostProofPick = {
  key: 'f:web:f-1',
  label: 'Picker',
  proof: { featureId: 'f-1' },
  onLeg: 'web',
}

describe('hostProofSettles', () => {
  it('settles only a Needs you item', () => {
    expect(hostProofSettles(ITEM_PICK)).toBe(true)
    expect(hostProofSettles(FEATURE_PICK)).toBe(false)
    expect(hostProofSettles(undefined)).toBe(false)
  })
})

describe('picksWithout', () => {
  const groups: HostProofPickGroup[] = [
    { key: 'web', label: 'Web', picks: [FEATURE_PICK] },
    { key: 'needs-you', label: 'Needs you', picks: [ITEM_PICK] },
  ]
  it('leaves out the picks named, and a heading left empty', () => {
    expect(picksWithout(groups, [ITEM_PICK.key])).toEqual([groups[0]])
  })
  it('keeps every pick when none is named', () => {
    expect(picksWithout(groups, [])).toBe(groups)
  })
})

describe('group proof settling', () => {
  const none: GroupProofSettleState = { hidden: [] }

  it('hides the item at once and says it is being settled, clearing an old error', () => {
    expect(startGroupProofSettle({ hidden: ['x'], error: 'old' }, ITEM_PICK)).toEqual({
      hidden: ['x', ITEM_PICK.key],
      line: HOST_PROOF_TEXT.settling(ITEM_PICK.label),
    })
  })

  it('keeps it hidden once settled, saying so', () => {
    const started = startGroupProofSettle(none, ITEM_PICK)
    expect(endGroupProofSettle(started, ITEM_PICK, undefined)).toEqual({
      hidden: [ITEM_PICK.key],
      line: HOST_PROOF_TEXT.settled(ITEM_PICK.label),
    })
  })

  it('puts it back with why when refused', () => {
    const started = startGroupProofSettle({ hidden: ['x'] }, ITEM_PICK)
    expect(endGroupProofSettle(started, ITEM_PICK, HOST_PROOF_TEXT.notSettled)).toEqual({
      hidden: ['x'],
      error: HOST_PROOF_TEXT.notSettled,
    })
  })
})
