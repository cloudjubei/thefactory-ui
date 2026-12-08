import { describe, expect, it } from 'vitest'
import type { ProcessInput } from 'thefactory-tools/types'

import {
  addProcessLaunchVariant,
  isProcessLaunchOneRef,
  leaveProcessLaunchField,
  pressProcessLaunch,
  processLaunchDraft,
  processLaunchFieldMarked,
  processLaunchGaps,
  processLaunchGapsLine,
  processLaunchInputValues,
  processLaunchLayout,
  processLaunchMarked,
  processLaunchPatchLabel,
  processLaunchPatchFromTools,
  processLaunchPatchSource,
  processLaunchPlainProblem,
  processLaunchProblem,
  processLaunchProblems,
  processLaunchProblemTone,
  processLaunchRefMarked,
  processLaunchRefRowKey,
  processLaunchRefToggleLabel,
  processLaunchRepos,
  processLaunchShortRef,
  processLaunchShown,
  processLaunchVariantId,
  processLaunchVariantRows,
  processLaunchVariants,
  removeProcessLaunchVariant,
  setProcessLaunchRef,
  setProcessLaunchValue,
  setProcessLaunchVariantField,
  setProcessLaunchVariantLabel,
  toggleProcessLaunchOneRef,
} from './processLaunchForm'
import type { ProcessLaunchRefDraft } from './processLaunchFormTypes'

const INPUTS: ProcessInput[] = [
  { name: 'account', label: 'Account', kind: 'note-reference', required: true },
  { name: 'guide', label: 'Guide', kind: 'note-reference' },
  {
    name: 'variants',
    label: 'Variants',
    kind: 'variants',
    required: true,
    fields: [{ name: 'refs', label: 'Refs', kind: 'refs', required: true }],
  },
  { name: 'rounds', label: 'Rounds', kind: 'number', required: true },
  { name: 'focus', label: 'What to check', kind: 'text', required: true },
]

const APP = { kind: 'project', projectId: 'app' } as const

const PATCH_FILE = { tools: 'group' as const, path: 'patches/log-steps.diff' }

const ONE_REPO = processLaunchRepos(APP, undefined)
const STACK = processLaunchRepos(APP, {
  parts: [
    { role: 'backend', serve: ['serve'] },
    { role: 'web', serve: ['serve'] },
  ],
})

const refsOf = (draft: ReturnType<typeof processLaunchDraft>, at = 0) =>
  processLaunchVariants(draft, 'variants')[at]!.values.refs as readonly ProcessLaunchRefDraft[]

function filled() {
  let draft = processLaunchDraft(INPUTS, STACK)
  draft = setProcessLaunchValue(draft, 'account', 'note-1')
  draft = setProcessLaunchValue(draft, 'rounds', '14')
  draft = setProcessLaunchValue(draft, 'focus', 'Does it stick?')
  const key = processLaunchVariants(draft, 'variants')[0]!.key
  draft = setProcessLaunchVariantLabel(draft, 'variants', key, 'Short sign-up')
  let refs = setProcessLaunchRef(refsOf(draft), 'role:backend', { ref: 'b71f03d' })
  refs = setProcessLaunchRef(refs, 'role:web', { ref: 'c20e5f8' })
  return setProcessLaunchVariantField(draft, 'variants', key, 'refs', refs)
}

describe('processLaunchVariantId', () => {
  it('reads a label as an id', () => {
    expect(processLaunchVariantId('  Short Sign-up! ')).toBe('short-sign-up')
    expect(processLaunchVariantId('   ')).toBe('')
  })
})

describe('processLaunchRepos', () => {
  it('asks for the project alone when nothing is served', () => {
    expect(ONE_REPO.repos.map((r) => r.project)).toEqual(['app'])
    expect(ONE_REPO.one).toBeUndefined()
  })

  it('asks for the project alone for a stack of one part', () => {
    const repos = processLaunchRepos(APP, { parts: [{ role: 'web', serve: ['s'] }] })
    expect(repos.repos.map((r) => r.project)).toEqual(['app'])
  })

  it('asks for a ref per part, and one can stand for all when they share the project', () => {
    expect(STACK.repos.map((r) => r.label)).toEqual(['Backend ref', 'Web ref'])
    expect(STACK.one?.project).toBe('app')
  })

  it('reads each repo’s refs from its own project, or the one serving its role', () => {
    expect(ONE_REPO.repos.map((r) => r.gitProject)).toEqual(['app'])
    expect(STACK.repos.map((r) => r.gitProject)).toEqual(['app', 'app'])
    const apart = processLaunchRepos(APP, {
      parts: [
        { role: 'backend', project: 'api', serve: ['s'] },
        { role: 'web', serve: ['s'] },
      ],
    })
    expect(apart.repos.map((r) => r.gitProject)).toEqual(['api', 'app'])
  })

  it('never sends where a ref is read from', () => {
    const draft = processLaunchDraft(INPUTS, STACK, {
      variants: [{ label: 'A', values: { refs: [{ role: 'backend', ref: 'main' }] } }],
    })
    expect(processLaunchInputValues(INPUTS, draft).variants).toEqual([
      { id: 'a', label: 'A', values: { refs: [{ role: 'backend', ref: 'main' }] } },
    ])
  })

  it('reads a ref an agent named by a role the stack lacks from nowhere', () => {
    const draft = processLaunchDraft(INPUTS, STACK, {
      variants: [
        {
          label: 'A',
          values: {
            refs: [
              { role: 'worker', ref: 'main' },
              { project: 'api', ref: 'dev' },
            ],
          },
        },
      ],
    })
    expect(refsOf(draft).map((row) => row.repo.gitProject)).toEqual([undefined, 'api'])
  })

  it('offers no single ref when a part comes from another project', () => {
    const repos = processLaunchRepos(APP, {
      parts: [
        { role: 'backend', project: 'api', serve: ['s'] },
        { role: 'web', serve: ['s'] },
      ],
    })
    expect(repos.one).toBeUndefined()
  })

  it('asks a group for no ref at all, whatever it serves', () => {
    const group = { kind: 'group', groupId: 'app' } as const
    expect(processLaunchRepos(group, undefined)).toEqual({ repos: [] })
    expect(
      processLaunchRepos(group, {
        parts: [
          { role: 'backend', project: 'api', serve: ['s'] },
          { role: 'web', project: 'app', serve: ['s'] },
        ],
      }),
    ).toEqual({ repos: [] })
  })
})

describe('processLaunchDraft', () => {
  it('starts blank with one blank variant', () => {
    const draft = processLaunchDraft(INPUTS, STACK)
    expect(draft.values.account).toBe('')
    expect(processLaunchVariants(draft, 'variants')).toHaveLength(1)
    expect(refsOf(draft).map((r) => r.repo.role)).toEqual(['backend', 'web'])
  })

  it('reads what an agent asked for, numbers as words', () => {
    const draft = processLaunchDraft(INPUTS, STACK, {
      account: 'n1',
      rounds: 7,
      variants: [
        {
          id: 'kept',
          label: 'Current',
          values: { refs: [{ role: 'web', ref: 'abc', patch: 'diff' }] },
        },
        { label: 'Other' },
        'not a variant',
      ],
    })
    expect(draft.values.rounds).toBe('7')
    const variants = processLaunchVariants(draft, 'variants')
    expect(variants.map((v) => v.label)).toEqual(['Current', 'Other'])
    expect(variants[0]!.id).toBe('kept')
    expect(variants[1]).not.toHaveProperty('id')
    expect(refsOf(draft)[0]).toMatchObject({ ref: 'abc', patch: 'diff' })
    expect(refsOf(draft, 1).map((r) => r.ref)).toEqual(['', ''])
    expect(draft.nextKey).toBe(2)
  })

  it('takes no id an agent named that a launch would refuse: the label names it', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [
        { id: 'Has spaces', label: 'Short' },
        { id: '', label: 'Long' },
      ],
    })
    expect(processLaunchVariants(draft, 'variants').map((v) => v.id)).toEqual([
      undefined,
      undefined,
    ])
    expect(
      (processLaunchInputValues(INPUTS, draft).variants as { id: string }[]).map((v) => v.id),
    ).toEqual(['short', 'long'])
  })

  it('keeps a ref for a repo the form does not know', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs: [{ project: 'other', ref: 'x' }] } }],
    })
    expect(refsOf(draft)[0]!.repo).toMatchObject({ project: 'other', label: 'other ref' })
  })

  it('takes no anything-goes value for a text input', () => {
    expect(processLaunchDraft(INPUTS, ONE_REPO, { focus: {} }).values.focus).toBe('')
  })
})

describe('variants', () => {
  it('adds one with a key of its own, and removes it by key', () => {
    let draft = processLaunchDraft(INPUTS, ONE_REPO)
    draft = addProcessLaunchVariant(draft, INPUTS[2]!, ONE_REPO)
    draft = addProcessLaunchVariant(draft, INPUTS[2]!, ONE_REPO)
    const keys = processLaunchVariants(draft, 'variants').map((v) => v.key)
    expect(new Set(keys).size).toBe(3)
    draft = removeProcessLaunchVariant(draft, 'variants', keys[1]!)
    expect(processLaunchVariants(draft, 'variants').map((v) => v.key)).toEqual([keys[0], keys[2]])
    draft = addProcessLaunchVariant(draft, INPUTS[2]!, ONE_REPO)
    const after = processLaunchVariants(draft, 'variants').map((v) => v.key)
    expect(new Set(after).size).toBe(3)
  })

  it('drops the named id once the label is changed', () => {
    let draft = processLaunchDraft(INPUTS, ONE_REPO, { variants: [{ id: 'kept', label: 'A' }] })
    const [variant] = processLaunchVariants(draft, 'variants')
    expect(processLaunchInputValues(INPUTS, draft).variants).toMatchObject([{ id: 'kept' }])
    draft = setProcessLaunchVariantLabel(draft, 'variants', variant!.key, 'New name')
    expect(processLaunchInputValues(INPUTS, draft).variants).toMatchObject([{ id: 'new-name' }])
  })

  it('reads no variants from an input holding words', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO)
    expect(processLaunchVariants(draft, 'account')).toEqual([])
    expect(processLaunchVariants(draft, 'missing')).toEqual([])
  })
})

describe('refs', () => {
  const rows = (): ProcessLaunchRefDraft[] => [
    { repo: STACK.repos[0]!, ref: 'abc', patch: 'diff', patchLabel: 'Log steps' },
    { repo: STACK.repos[1]!, ref: 'def', patch: '' },
  ]

  it('clears a patch with its name', () => {
    const [first] = setProcessLaunchRef(rows(), 'role:backend', { patch: '' })
    expect(first).toEqual({ repo: STACK.repos[0], ref: 'abc', patch: '' })
  })

  it('takes a note as the patch, holding the note and not its text', () => {
    const [first] = setProcessLaunchRef(rows(), 'role:backend', {
      patchNote: 'n1',
      patchLabel: 'Trail',
    })
    expect(first).toEqual({
      repo: STACK.repos[0],
      ref: 'abc',
      patch: '',
      patchNote: 'n1',
      patchLabel: 'Trail',
    })
  })

  it('clears a patch note with its name', () => {
    const picked = setProcessLaunchRef(rows(), 'role:backend', { patchNote: 'n1' })
    const [first] = setProcessLaunchRef(picked, 'role:backend', { patch: '' })
    expect(first).toEqual({ repo: STACK.repos[0], ref: 'abc', patch: '' })
  })

  it('takes a tools file as the patch, dropping a note and its name', () => {
    const noted = setProcessLaunchRef(rows(), 'role:backend', { patchNote: 'n1', patchLabel: 'T' })
    const [first] = setProcessLaunchRef(noted, 'role:backend', { patchTools: PATCH_FILE })
    expect(first).toEqual({ repo: STACK.repos[0], ref: 'abc', patch: '', patchTools: PATCH_FILE })
    expect(processLaunchPatchSource(first!)).toBe('tools')
  })

  it('takes a note in place of a tools file', () => {
    const filed = setProcessLaunchRef(rows(), 'role:backend', { patchTools: PATCH_FILE })
    const [first] = setProcessLaunchRef(filed, 'role:backend', { patchNote: 'n1' })
    expect(first).toEqual({ repo: STACK.repos[0], ref: 'abc', patch: '', patchNote: 'n1' })
    expect(processLaunchPatchSource(first!)).toBe('note')
  })

  it('offers a tools file once there are tools, or the patch already is one', () => {
    const root = { scope: 'project' as const, toolsProjectId: 't', label: 'T', files: [] }
    expect(processLaunchPatchFromTools(rows()[0]!, [])).toBe(false)
    expect(processLaunchPatchFromTools(rows()[0]!, [root])).toBe(true)
    const [filed] = setProcessLaunchRef(rows(), 'role:backend', { patchTools: PATCH_FILE })
    expect(processLaunchPatchFromTools(filed!, [])).toBe(true)
  })

  it('clears a tools file patch', () => {
    const filed = setProcessLaunchRef(rows(), 'role:backend', { patchTools: PATCH_FILE })
    const [first] = setProcessLaunchRef(filed, 'role:backend', { patch: '' })
    expect(first).toEqual({ repo: STACK.repos[0], ref: 'abc', patch: '' })
  })

  it('keeps a tools file patch when folding to one ref and back', () => {
    const filed = setProcessLaunchRef(rows(), 'role:backend', { patchTools: PATCH_FILE })
    const one = toggleProcessLaunchOneRef(filed, STACK)
    expect(one[0]).toMatchObject({ patchTools: PATCH_FILE })
    expect(toggleProcessLaunchOneRef(one, STACK)[0]).toMatchObject({ patchTools: PATCH_FILE })
  })

  it('keeps a patch note when folding to one ref and back', () => {
    const picked = setProcessLaunchRef(rows(), 'role:backend', { patchNote: 'n1' })
    const one = toggleProcessLaunchOneRef(picked, STACK)
    expect(one[0]).toMatchObject({ patchNote: 'n1' })
    expect(toggleProcessLaunchOneRef(one, STACK)[0]).toMatchObject({ patchNote: 'n1' })
  })

  it('changes only the repo named', () => {
    const next = setProcessLaunchRef(rows(), 'role:web', { ref: 'zzz' })
    expect(next.map((r) => r.ref)).toEqual(['abc', 'zzz'])
  })

  it('folds to one ref keeping the first, and back', () => {
    const one = toggleProcessLaunchOneRef(rows(), STACK)
    expect(one).toHaveLength(1)
    expect(one[0]).toMatchObject({ ref: 'abc', patch: 'diff', patchLabel: 'Log steps' })
    expect(isProcessLaunchOneRef(one, STACK)).toBe(true)
    const split = toggleProcessLaunchOneRef(one, STACK)
    expect(split.map((r) => [r.repo.role, r.ref])).toEqual([
      ['backend', 'abc'],
      ['web', ''],
    ])
    expect(split[0]!.patchLabel).toBe('Log steps')
  })

  it('offers no switch when one ref cannot serve the product', () => {
    expect(toggleProcessLaunchOneRef(rows(), ONE_REPO)).toEqual(rows())
    expect(processLaunchRefToggleLabel(rows(), ONE_REPO)).toBeUndefined()
  })

  it('names the switch for what it does', () => {
    expect(processLaunchRefToggleLabel(rows(), STACK)).toBe('Use one ref')
    expect(processLaunchRefToggleLabel(toggleProcessLaunchOneRef(rows(), STACK), STACK)).toBe(
      'Use a backend and a web ref',
    )
  })

  it('labels a patch by its repo once there are several', () => {
    expect(processLaunchPatchLabel(STACK.repos[0]!, 2)).toBe('Backend patch')
    expect(processLaunchPatchLabel(STACK.repos[0]!, 1)).toBe('Patch')
  })
})

describe('processLaunchInputValues', () => {
  it('sends a filled form as a launch takes it', () => {
    expect(processLaunchInputValues(INPUTS, filled())).toEqual({
      account: 'note-1',
      rounds: 14,
      focus: 'Does it stick?',
      variants: [
        {
          id: 'short-sign-up',
          label: 'Short sign-up',
          values: {
            refs: [
              { role: 'backend', ref: 'b71f03d' },
              { role: 'web', ref: 'c20e5f8' },
            ],
          },
        },
      ],
    })
  })

  it('leaves out what is blank, and sends no row for a repo with no ref', () => {
    const values = processLaunchInputValues(INPUTS, processLaunchDraft(INPUTS, STACK))
    expect(values).toEqual({ variants: [{ id: 'variant-1', label: 'Variant 1' }] })
  })

  it('names a variant left without a label by where it sits, its id from that name', () => {
    let draft = addProcessLaunchVariant(processLaunchDraft(INPUTS, ONE_REPO), INPUTS[2]!, ONE_REPO)
    const [first] = processLaunchVariants(draft, 'variants')
    draft = setProcessLaunchVariantLabel(draft, 'variants', first!.key, '  Morning  ')
    expect(processLaunchInputValues(INPUTS, draft).variants).toEqual([
      { id: 'morning', label: 'Morning' },
      { id: 'variant-2', label: 'Variant 2' },
    ])
  })

  it('makes the id from "Variant N" when the label has nothing an id can hold', () => {
    let draft = processLaunchDraft(INPUTS, ONE_REPO)
    const [only] = processLaunchVariants(draft, 'variants')
    draft = setProcessLaunchVariantLabel(draft, 'variants', only!.key, 'Über café ★')
    expect(processLaunchInputValues(INPUTS, draft).variants).toEqual([
      { id: 'ber-caf', label: 'Über café ★' },
    ])
    draft = setProcessLaunchVariantLabel(draft, 'variants', only!.key, '★ ★')
    expect(processLaunchInputValues(INPUTS, draft).variants).toEqual([
      { id: 'variant-1', label: '★ ★' },
    ])
  })

  it('keeps a number that cannot be read, for the launch to refuse', () => {
    const draft = setProcessLaunchValue(processLaunchDraft(INPUTS, ONE_REPO), 'rounds', 'two')
    expect(processLaunchInputValues(INPUTS, draft).rounds).toBe('two')
  })

  it('reads a patch note an agent named, and sends it on as the note', () => {
    const refs = [{ project: 'app', ref: 'x', patchNote: 'n1' }]
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs } }],
    })
    expect(refsOf(draft)[0]).toMatchObject({ ref: 'x', patch: '', patchNote: 'n1' })
    expect(processLaunchInputValues(INPUTS, draft).variants).toEqual([
      { id: 'a', label: 'A', values: { refs } },
    ])
  })

  it('reads a tools file patch, and sends it on as the file', () => {
    const refs = [{ project: 'app', ref: 'x', patchTools: PATCH_FILE }]
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs } }],
    })
    expect(refsOf(draft)[0]).toMatchObject({ ref: 'x', patch: '', patchTools: PATCH_FILE })
    expect(processLaunchInputValues(INPUTS, draft).variants).toEqual([
      { id: 'a', label: 'A', values: { refs } },
    ])
  })

  it('drops a patch tools value that is not a tools file', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [
        { label: 'A', values: { refs: [{ project: 'app', ref: 'x', patchTools: 'a.diff' }] } },
      ],
    })
    expect(refsOf(draft)[0]).not.toHaveProperty('patchTools')
  })

  it('sends a patch with its ref', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs: [{ project: 'app', ref: 'x', patch: 'diff' }] } }],
    })
    expect(processLaunchInputValues(INPUTS, draft).variants).toEqual([
      { id: 'a', label: 'A', values: { refs: [{ project: 'app', ref: 'x', patch: 'diff' }] } },
    ])
  })
})

describe('processLaunchProblem', () => {
  it('has none for a filled form', () => {
    expect(processLaunchProblem(INPUTS, filled())).toBeUndefined()
  })

  it('names the first input left out', () => {
    expect(processLaunchProblem(INPUTS, processLaunchDraft(INPUTS, ONE_REPO))).toEqual({
      message: 'Account is required.',
      fieldKey: 'account',
    })
  })

  it('marks a number that is not one', () => {
    const draft = setProcessLaunchValue(filled(), 'rounds', 'soon')
    expect(processLaunchProblem(INPUTS, draft)).toEqual({
      message: 'Rounds must be a number.',
      fieldKey: 'rounds',
    })
  })

  it('asks no label of a variant: one left without is named by where it sits', () => {
    const draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    const key = processLaunchVariants(draft, 'variants')[1]!.key
    expect(processLaunchProblem(INPUTS, draft)).toEqual({
      message: 'Variants: Variant 2: Refs is required.',
      fieldKey: `variants.${key}.refs`,
      variantKey: key,
    })
  })

  it('marks a label two variants share, by the label', () => {
    let draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    const key = processLaunchVariants(draft, 'variants')[1]!.key
    draft = setProcessLaunchVariantLabel(draft, 'variants', key, 'Short Sign-up')
    expect(processLaunchProblem(INPUTS, draft)).toEqual({
      message: 'Variants: more than one variant is called "Short Sign-up".',
      fieldKey: `variants.${key}.label`,
      variantKey: key,
    })
  })

  it('marks the refs of a variant that has none', () => {
    let draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    const key = processLaunchVariants(draft, 'variants')[1]!.key
    draft = setProcessLaunchVariantLabel(draft, 'variants', key, 'Morning')
    expect(processLaunchProblem(INPUTS, draft)).toEqual({
      message: 'Variants: Morning: Refs is required.',
      fieldKey: `variants.${key}.refs`,
      variantKey: key,
    })
  })

  it('says a required list is left out when no variant is there', () => {
    const key = processLaunchVariants(filled(), 'variants')[0]!.key
    const draft = removeProcessLaunchVariant(filled(), 'variants', key)
    expect(processLaunchProblem(INPUTS, draft)).toEqual({
      message: 'Variants is required.',
      fieldKey: 'variants',
    })
  })
})

describe('processLaunchVariantRows', () => {
  it('folds a variant to its refs and patches', () => {
    let draft = filled()
    const key = processLaunchVariants(draft, 'variants')[0]!.key
    draft = setProcessLaunchVariantField(
      draft,
      'variants',
      key,
      'refs',
      setProcessLaunchRef(refsOf(draft), 'role:web', { patch: 'diff', patchLabel: 'Log steps' }),
    )
    const [row] = processLaunchVariantRows(processLaunchVariants(draft, 'variants'), [])
    expect(row).toMatchObject({ name: 'Short sign-up', unnamed: false, bad: false })
    expect(row!.chips.map((c) => [c.kind, 'text' in c ? c.text : c.file.path])).toEqual([
      ['ref', 'b71f03d'],
      ['ref', 'c20e5f8'],
      ['patch', 'Log steps'],
    ])
  })

  it('folds a tools file patch to its file, by its owner from the roots', () => {
    let draft = filled()
    const key = processLaunchVariants(draft, 'variants')[0]!.key
    draft = setProcessLaunchVariantField(
      draft,
      'variants',
      key,
      'refs',
      setProcessLaunchRef(refsOf(draft), 'role:web', { patchTools: PATCH_FILE }),
    )
    const variants = processLaunchVariants(draft, 'variants')
    const roots = [
      { scope: 'group' as const, toolsProjectId: 'g-tools', label: 'Acme group tools', files: [] },
    ]
    expect(processLaunchVariantRows(variants, [], [], roots)[0]!.chips[2]).toEqual({
      key: 'patch:role:web',
      kind: 'tools',
      file: {
        path: PATCH_FILE.path,
        scope: 'group',
        toolsProjectId: 'g-tools',
        ownerLabel: 'Acme group tools',
      },
    })
    expect(processLaunchVariantRows(variants, [])[0]!.chips[2]).toEqual({
      key: 'patch:role:web',
      kind: 'tools',
      file: { path: PATCH_FILE.path, scope: 'group' },
    })
  })

  it('numbers a variant with no name, and marks the one with a problem shown', () => {
    const draft = addProcessLaunchVariant(
      processLaunchDraft(INPUTS, ONE_REPO),
      INPUTS[2]!,
      ONE_REPO,
    )
    const variants = processLaunchVariants(draft, 'variants')
    const rows = processLaunchVariantRows(variants, [
      { message: 'x', fieldKey: 'y', variantKey: variants[1]!.key },
    ])
    expect(rows[0]).toMatchObject({ name: 'Variant 1', unnamed: true, bad: false, chips: [] })
    expect(rows[1]).toMatchObject({ name: 'Variant 2', bad: true })
  })

  it('names a patch note by its label', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs: [{ project: 'app', ref: 'x', patchNote: 'n1' }] } }],
    })
    const variants = processLaunchVariants(draft, 'variants')
    const [row] = processLaunchVariantRows(variants, [], [{ id: 'n1', label: 'Trail' }])
    expect(row!.chips).toEqual([
      { key: 'ref:project:app', kind: 'ref', text: 'x' },
      { key: 'patch:project:app', kind: 'patch', text: 'Trail' },
    ])
  })

  it('calls a patch with no note a patch', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs: [{ project: 'app', ref: 'x', patch: 'diff' }] } }],
    })
    const [row] = processLaunchVariantRows(processLaunchVariants(draft, 'variants'), [])
    expect(row!.chips[1]).toMatchObject({ kind: 'patch', text: 'A patch' })
  })
})

describe('processLaunchShortRef', () => {
  it('shortens a full commit and leaves a branch whole', () => {
    expect(processLaunchShortRef('4e1c9a2b7f00112233')).toBe('4e1c9a2')
    expect(processLaunchShortRef('feature/short-sign-up')).toBe('feature/short-sign-up')
    expect(processLaunchShortRef('4e1c9a2')).toBe('4e1c9a2')
  })
})

describe('processLaunchLayout', () => {
  it('sets the short inputs side by side, then text, refs and variants', () => {
    const inputs: ProcessInput[] = [...INPUTS, { name: 'base', label: 'Base', kind: 'refs' }]
    const { choices, short, long } = processLaunchLayout(inputs)
    expect(choices).toEqual([])
    expect(short.map((i) => i.name)).toEqual(['account', 'guide', 'rounds'])
    expect(long.map((i) => i.name)).toEqual(['focus', 'base', 'variants'])
  })

  it('draws each choice first, before the short inputs it decides', () => {
    const { choices, short } = processLaunchLayout(RUN_INPUTS)
    expect(choices.map((i) => i.name)).toEqual(['runBy'])
    expect(short.map((i) => i.name)).toEqual(['account', 'guide', 'rounds', 'scriptNote'])
  })
})

const RUN_BY: ProcessInput = {
  name: 'runBy',
  label: 'How it runs',
  kind: 'choice',
  options: [
    { value: 'script', label: 'Script' },
    { value: 'agent', label: 'Agent' },
  ],
  default: 'script',
}

const SCRIPT_NOTE: ProcessInput = {
  name: 'scriptNote',
  label: 'Script',
  kind: 'note-reference',
  requiredWhen: { input: 'runBy', is: 'script' },
}

const RUN_INPUTS: ProcessInput[] = [...INPUTS.slice(0, 4), RUN_BY, SCRIPT_NOTE, INPUTS[4]!]

function ranBy(choice: string | undefined, script = '') {
  let draft = processLaunchDraft(RUN_INPUTS, STACK, choice ? { runBy: choice } : undefined)
  const done = filled()
  for (const name of ['account', 'rounds', 'focus', 'variants']) {
    draft = setProcessLaunchValue(draft, name, done.values[name]!)
  }
  return setProcessLaunchValue(draft, 'scriptNote', script)
}

describe('a choice', () => {
  it('starts at its default, and at nothing when it has none', () => {
    expect(processLaunchDraft(RUN_INPUTS, STACK).values.runBy).toBe('script')
    const bare = { ...RUN_BY, default: undefined } as ProcessInput
    expect(processLaunchDraft([bare], STACK).values.runBy).toBe('')
  })

  it('takes what an agent asked for only when it is offered', () => {
    expect(ranBy('agent').values.runBy).toBe('agent')
    expect(ranBy('typed by hand').values.runBy).toBe('script')
  })

  it('is sent as picked', () => {
    expect(processLaunchInputValues(RUN_INPUTS, ranBy('agent')).runBy).toBe('agent')
    expect(processLaunchInputValues(RUN_INPUTS, ranBy(undefined, 'n9')).runBy).toBe('script')
  })
})

describe('processLaunchShown', () => {
  it('shows an input required by a choice only while it is picked, and as required', () => {
    const byScript = processLaunchShown(RUN_INPUTS, ranBy('script').values)
    expect(byScript.find((i) => i.name === 'scriptNote')).toMatchObject({ required: true })
    const agent = processLaunchShown(RUN_INPUTS, ranBy('agent').values)
    expect(agent.map((i) => i.name)).not.toContain('scriptNote')
    expect(agent).toHaveLength(RUN_INPUTS.length - 1)
  })

  it('reads a choice left blank as its default', () => {
    const values = { ...ranBy('agent').values, runBy: '' }
    expect(processLaunchShown(RUN_INPUTS, values).map((i) => i.name)).toContain('scriptNote')
  })

  it('shows as declared an input whose condition names nothing beside it', () => {
    const shown = processLaunchShown([SCRIPT_NOTE], {})
    expect(shown).toEqual([SCRIPT_NOTE])
  })

  it('shows a variant field the same way, against the fields beside it', () => {
    const fields = [
      { ...RUN_BY, kind: 'choice' as const },
      { ...SCRIPT_NOTE, kind: 'note-reference' as const },
    ]
    expect(processLaunchShown(fields, { runBy: 'agent' }).map((f) => f.name)).toEqual(['runBy'])
    expect(processLaunchShown(fields, { runBy: 'script' })).toHaveLength(2)
  })
})

describe('an input required by a choice', () => {
  it('is sent while the choice asks for it', () => {
    expect(processLaunchInputValues(RUN_INPUTS, ranBy('script', 'n9')).scriptNote).toBe('n9')
  })

  it('is left out once the other choice is picked, even when filled', () => {
    const sent = processLaunchInputValues(RUN_INPUTS, ranBy('agent', 'n9'))
    expect(sent).not.toHaveProperty('scriptNote')
    expect(processLaunchProblem(RUN_INPUTS, ranBy('agent'))).toBeUndefined()
  })

  it('is marked when the choice asks for it and it is left out', () => {
    expect(processLaunchProblem(RUN_INPUTS, ranBy('script'))).toEqual({
      message: 'Script is required when How it runs is Script.',
      fieldKey: 'scriptNote',
    })
    expect(processLaunchProblem(RUN_INPUTS, ranBy('script', 'n9'))).toBeUndefined()
  })

  it('is marked inside the variant that leaves it out', () => {
    const input: ProcessInput = {
      name: 'variants',
      label: 'Variants',
      kind: 'variants',
      required: true,
      fields: [
        { ...RUN_BY, kind: 'choice' },
        { ...SCRIPT_NOTE, kind: 'note-reference' },
      ],
    }
    let draft = processLaunchDraft([input], ONE_REPO)
    const key = processLaunchVariants(draft, 'variants')[0]!.key
    draft = setProcessLaunchVariantLabel(draft, 'variants', key, 'Short')
    expect(processLaunchProblem([input], draft)).toEqual({
      message: 'Variants: Short: Script is required when How it runs is Script.',
      fieldKey: `variants.${key}.scriptNote`,
      variantKey: key,
    })
    draft = setProcessLaunchVariantField(draft, 'variants', key, 'runBy', 'agent')
    draft = setProcessLaunchVariantField(draft, 'variants', key, 'scriptNote', 'n9')
    expect(processLaunchProblem([input], draft)).toBeUndefined()
    expect(processLaunchInputValues([input], draft).variants).toEqual([
      { id: 'short', label: 'Short', values: { runBy: 'agent' } },
    ])
  })
})

describe('tools files', () => {
  const SCRIPT = { tools: 'project' as const, path: 'scripts/trial-journey.spec.ts' }
  const TOOLS_INPUTS: ProcessInput[] = [
    { name: 'script', label: 'Script', kind: 'tools-file', required: true },
    {
      name: 'journeys',
      label: 'Journeys',
      kind: 'variants',
      fields: [{ name: 'file', label: 'File', kind: 'tools-file' }],
    },
  ]
  const repos = processLaunchRepos({ kind: 'project', projectId: 'p' }, undefined)

  it('reads a tools file an agent named, and nothing that is not one', () => {
    expect(processLaunchDraft(TOOLS_INPUTS, repos, { script: SCRIPT }).values.script).toEqual(
      SCRIPT,
    )
    expect(processLaunchDraft(TOOLS_INPUTS, repos, { script: 'a.ts' }).values.script).toBe('')
    expect(
      processLaunchDraft(TOOLS_INPUTS, repos, { script: { tools: 'x', path: 'a' } }).values.script,
    ).toBe('')
  })

  it('sends the picked file to the launch as its reference', () => {
    const one = TOOLS_INPUTS.slice(0, 1)
    const draft = setProcessLaunchValue(processLaunchDraft(one, repos), 'script', SCRIPT)
    expect(processLaunchInputValues(one, draft)).toEqual({ script: SCRIPT })
    expect(processLaunchProblem(one, draft)).toBeUndefined()
  })

  it('marks a tools file left out', () => {
    const one = TOOLS_INPUTS.slice(0, 1)
    const draft = processLaunchDraft(one, repos)
    expect(processLaunchInputValues(one, draft)).toEqual({})
    expect(processLaunchProblem(one, draft)?.fieldKey).toBe('script')
  })

  it('sends a variant’s tools file, and folds it to the file’s path', () => {
    const start = processLaunchDraft(TOOLS_INPUTS, repos, {
      script: SCRIPT,
      journeys: [{ id: 'a', label: 'A', values: { file: { tools: 'group', path: 'reset.sh' } } }],
    })
    expect(processLaunchInputValues(TOOLS_INPUTS, start).journeys).toEqual([
      { id: 'a', label: 'A', values: { file: { tools: 'group', path: 'reset.sh' } } },
    ])
    const rows = processLaunchVariantRows(processLaunchVariants(start, 'journeys'), [])
    expect(rows[0]?.chips).toEqual([{ key: 'file:file', kind: 'file', text: 'reset.sh' }])
  })
})

describe('processLaunchPlainProblem', () => {
  it('names a variant by its place, never by an id', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO)
    expect(
      processLaunchPlainProblem(INPUTS, draft, 'Variants: variant 1 needs an id and a label.'),
    ).toBe('Variants: variant 1 needs a label.')
  })

  it('names a variant called twice by the later one’s label', () => {
    let draft = addProcessLaunchVariant(processLaunchDraft(INPUTS, ONE_REPO), INPUTS[2]!, ONE_REPO)
    const [first, second] = processLaunchVariants(draft, 'variants')
    draft = setProcessLaunchVariantLabel(draft, 'variants', first!.key, 'short sign-up')
    draft = setProcessLaunchVariantLabel(draft, 'variants', second!.key, 'Short Sign-up')
    expect(
      processLaunchPlainProblem(
        INPUTS,
        draft,
        'Variants: more than one variant is called "short-sign-up".',
      ),
    ).toBe('Variants: more than one variant is called "Short Sign-up".')
  })

  it('leaves any other words as they are', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO)
    expect(processLaunchPlainProblem(INPUTS, draft, 'Account is required.')).toBe(
      'Account is required.',
    )
    expect(
      processLaunchPlainProblem(INPUTS, draft, 'Variants: variant 2 needs an id and a label.'),
    ).toBe('Variants: variant 2 needs an id and a label.')
  })
})

describe('processLaunchProblems', () => {
  it('has none for a filled form', () => {
    expect(processLaunchProblems(INPUTS, filled())).toEqual([])
  })

  it('lists every field left out, in the order the form draws them', () => {
    const draft = processLaunchDraft(INPUTS, STACK)
    const key = processLaunchVariants(draft, 'variants')[0]!.key
    expect(processLaunchProblems(INPUTS, draft)).toEqual([
      { message: 'Account is required.', fieldKey: 'account' },
      {
        message: 'Variants: Variant 1: Refs is required.',
        fieldKey: `variants.${key}.refs`,
        variantKey: key,
      },
      { message: 'Rounds is required.', fieldKey: 'rounds' },
      { message: 'What to check is required.', fieldKey: 'focus' },
    ])
  })

  it('starts with the same problem the card names first', () => {
    const draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    expect(processLaunchProblems(INPUTS, draft)[0]).toEqual(processLaunchProblem(INPUTS, draft))
  })

  it('lists a problem in each variant, and a label two share on the later one', () => {
    let draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    draft = addProcessLaunchVariant(draft, INPUTS[2]!, STACK)
    const [, second, third] = processLaunchVariants(draft, 'variants')
    draft = setProcessLaunchVariantLabel(draft, 'variants', third!.key, 'short sign-up')
    expect(processLaunchProblems(INPUTS, draft)).toEqual([
      {
        message: 'Variants: Variant 2: Refs is required.',
        fieldKey: `variants.${second!.key}.refs`,
        variantKey: second!.key,
      },
      {
        message: 'Variants: more than one variant is called "short sign-up".',
        fieldKey: `variants.${third!.key}.label`,
        variantKey: third!.key,
      },
      {
        message: 'Variants: short sign-up: Refs is required.',
        fieldKey: `variants.${third!.key}.refs`,
        variantKey: third!.key,
      },
    ])
  })

  it('says a required list is left out when no variant is there', () => {
    const key = processLaunchVariants(filled(), 'variants')[0]!.key
    const draft = removeProcessLaunchVariant(filled(), 'variants', key)
    expect(processLaunchProblems(INPUTS, draft)).toEqual([
      { message: 'Variants is required.', fieldKey: 'variants' },
    ])
  })

  it('blames an input required by a choice, not the choice', () => {
    const inputs: ProcessInput[] = [
      {
        name: 'mode',
        label: 'Mode',
        kind: 'choice',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
      },
      {
        name: 'script',
        label: 'Script',
        kind: 'note-reference',
        requiredWhen: { input: 'mode', is: 'b' },
      },
    ]
    const draft = setProcessLaunchValue(processLaunchDraft(inputs, ONE_REPO), 'mode', 'b')
    expect(processLaunchProblems(inputs, draft)).toEqual([
      { message: 'Script is required when Mode is B.', fieldKey: 'script' },
    ])
    const wrong = setProcessLaunchValue(draft, 'mode', 'c')
    expect(processLaunchProblems(inputs, wrong).map((p) => p.fieldKey)).toEqual(['mode'])
  })
})

describe('what the card marks', () => {
  const fresh = () => processLaunchDraft(INPUTS, STACK)
  const keyOf = (draft: ReturnType<typeof fresh>) =>
    processLaunchVariants(draft, 'variants')[0]!.key

  it('marks nothing on a fresh card, and says its first problem quietly', () => {
    const draft = fresh()
    expect(processLaunchMarked(processLaunchProblems(INPUTS, draft), draft)).toEqual([])
    expect(processLaunchProblemTone(draft)).toBe('hint')
  })

  it('marks a field once it was edited and left with its problem', () => {
    const draft = leaveProcessLaunchField(fresh(), 'rounds')
    const marked = processLaunchMarked(processLaunchProblems(INPUTS, draft), draft)
    expect(marked.map((p) => p.fieldKey)).toEqual(['rounds'])
    expect(processLaunchFieldMarked(marked, 'rounds')).toBe(true)
    expect(processLaunchFieldMarked(marked, 'account')).toBe(false)
    expect(processLaunchProblemTone(draft)).toBe('hint')
  })

  it('marks nothing for a field left once it holds no problem', () => {
    let draft = leaveProcessLaunchField(fresh(), 'rounds')
    draft = setProcessLaunchValue(draft, 'rounds', '3')
    expect(processLaunchMarked(processLaunchProblems(INPUTS, draft), draft)).toEqual([])
  })

  it('remembers a field left once', () => {
    const once = leaveProcessLaunchField(fresh(), 'rounds')
    expect(leaveProcessLaunchField(once, 'rounds')).toBe(once)
    expect(leaveProcessLaunchField(once, 'focus').left).toEqual(['rounds', 'focus'])
  })

  it('marks every problem, out loud, once Start run is pressed', () => {
    const draft = pressProcessLaunch(fresh())
    const problems = processLaunchProblems(INPUTS, draft)
    expect(processLaunchMarked(problems, draft)).toEqual(problems)
    expect(processLaunchProblemTone(draft)).toBe('error')
    expect(pressProcessLaunch(draft)).toBe(draft)
  })

  it('never marks a problem that names no field', () => {
    const draft = leaveProcessLaunchField(fresh(), '')
    expect(processLaunchMarked([{ message: 'x', fieldKey: '' }], draft)).toEqual([])
  })

  it('marks only the ref that was edited and left empty, until Start run is pressed', () => {
    let draft = fresh()
    const fieldKey = `variants.${keyOf(draft)}.refs`
    const [backend, web] = refsOf(draft)
    draft = leaveProcessLaunchField(draft, processLaunchRefRowKey(fieldKey, backend!))
    const marked = processLaunchMarked(processLaunchProblems(INPUTS, draft), draft)
    expect(marked.map((p) => p.fieldKey)).toEqual([fieldKey])
    expect(processLaunchRefMarked(marked, draft, fieldKey, backend!)).toBe(true)
    expect(processLaunchRefMarked(marked, draft, fieldKey, web!)).toBe(false)
    const pressed = pressProcessLaunch(draft)
    expect(processLaunchRefMarked(marked, pressed, fieldKey, web!)).toBe(true)
  })

  it('never marks a ref that holds one, nor a ref whose field shows no problem', () => {
    const draft = pressProcessLaunch(fresh())
    const fieldKey = `variants.${keyOf(draft)}.refs`
    const [backend] = refsOf(draft)
    const filledRow = { ...backend!, ref: 'main' }
    const marked = [{ message: 'x', fieldKey }]
    expect(processLaunchRefMarked(marked, draft, fieldKey, filledRow)).toBe(false)
    expect(processLaunchRefMarked([], draft, fieldKey, backend!)).toBe(false)
  })

  it('names a ref row after its field and repo', () => {
    const [backend] = refsOf(fresh())
    expect(processLaunchRefRowKey('variants.v0.refs', backend!)).toBe(
      'variants.v0.refs#role:backend',
    )
  })
})

describe('processLaunchGaps', () => {
  const gapsOf = (draft: ReturnType<typeof processLaunchDraft>) =>
    processLaunchGaps(INPUTS, draft, processLaunchProblems(INPUTS, draft))

  it('names every field a fresh form needs, in the order the form draws them', () => {
    const gaps = gapsOf(processLaunchDraft(INPUTS, STACK))
    expect(gaps.map((gap) => gap.name)).toEqual(['Account', 'Rounds', 'What to check', 'Refs'])
    expect(gaps.at(-1)).toEqual({ fieldKey: 'variants.v0.refs', variantKey: 'v0', name: 'Refs' })
  })

  it('says them on one line', () => {
    const gaps = gapsOf(processLaunchDraft(INPUTS, STACK)).slice(0, 2)
    expect(processLaunchGapsLine(gaps)).toBe('Still needed: Account, Rounds')
  })

  it('names nothing once the form is filled', () => {
    expect(gapsOf(filled())).toEqual([])
  })

  it('leaves out a field that holds something wrong, as that is no gap', () => {
    const draft = setProcessLaunchValue(filled(), 'rounds', 'many')
    expect(processLaunchProblems(INPUTS, draft).map((p) => p.fieldKey)).toEqual(['rounds'])
    expect(gapsOf(draft)).toEqual([])
  })

  it('names a variant’s field with its variant once there is more than one', () => {
    const draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    expect(gapsOf(draft)).toEqual([
      { fieldKey: 'variants.v1.refs', variantKey: 'v1', name: 'Variant 2: Refs' },
    ])
  })

  it('names the list itself when it holds no variant', () => {
    const draft = removeProcessLaunchVariant(filled(), 'variants', 'v0')
    expect(gapsOf(draft)).toEqual([{ fieldKey: 'variants', name: 'Variants' }])
  })

  it('names each field once, and nothing for a key no input holds', () => {
    const draft = processLaunchDraft(INPUTS, STACK)
    const account = { message: 'Account is required.', fieldKey: 'account' }
    expect(
      processLaunchGaps(INPUTS, draft, [
        account,
        account,
        { message: 'x', fieldKey: 'nothing' },
        { message: 'x', fieldKey: 'account.more' },
        { message: 'x', fieldKey: 'variants.v9.refs' },
        { message: 'x', fieldKey: 'variants.v0.nothing' },
        { message: 'x', fieldKey: 'variants.v0' },
        { message: 'x', fieldKey: '' },
      ]),
    ).toEqual([{ fieldKey: 'account', name: 'Account' }])
  })

  it('leaves out a variant’s label, as an unnamed variant still starts', () => {
    const draft = processLaunchDraft(INPUTS, STACK)
    expect(
      processLaunchGaps(INPUTS, draft, [{ message: 'x', fieldKey: 'variants.v0.label' }]),
    ).toEqual([])
  })
})
