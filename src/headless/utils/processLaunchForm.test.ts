import { describe, expect, it } from 'vitest'
import type { ProcessInput } from 'thefactory-tools/types'

import {
  addProcessLaunchVariant,
  isProcessLaunchOneRef,
  processLaunchDraft,
  processLaunchInputValues,
  processLaunchLayout,
  processLaunchPatchLabel,
  processLaunchPatchFromTools,
  processLaunchPatchSource,
  processLaunchProblem,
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
    expect(refsOf(draft)[0]).toMatchObject({ ref: 'abc', patch: 'diff' })
    expect(refsOf(draft, 1).map((r) => r.ref)).toEqual(['', ''])
    expect(draft.nextKey).toBe(2)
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
    expect(values).toEqual({ variants: [{ id: '', label: '' }] })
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

  it('opens the variant with no label', () => {
    const draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    const key = processLaunchVariants(draft, 'variants')[1]!.key
    expect(processLaunchProblem(INPUTS, draft)).toEqual({
      message: 'Variants: variant 2 needs an id and a label.',
      fieldKey: `variants.${key}.label`,
      variantKey: key,
    })
  })

  it('marks a label two variants share', () => {
    let draft = addProcessLaunchVariant(filled(), INPUTS[2]!, STACK)
    const key = processLaunchVariants(draft, 'variants')[1]!.key
    draft = setProcessLaunchVariantLabel(draft, 'variants', key, 'Short sign-up')
    expect(processLaunchProblem(INPUTS, draft)).toEqual({
      message: 'Variants: more than one variant is called "short-sign-up".',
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
    const [row] = processLaunchVariantRows(processLaunchVariants(draft, 'variants'), undefined)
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
    expect(processLaunchVariantRows(variants, undefined, [], roots)[0]!.chips[2]).toEqual({
      key: 'patch:role:web',
      kind: 'tools',
      file: {
        path: PATCH_FILE.path,
        scope: 'group',
        toolsProjectId: 'g-tools',
        ownerLabel: 'Acme group tools',
      },
    })
    expect(processLaunchVariantRows(variants, undefined)[0]!.chips[2]).toEqual({
      key: 'patch:role:web',
      kind: 'tools',
      file: { path: PATCH_FILE.path, scope: 'group' },
    })
  })

  it('numbers a variant with no name, and marks the one with the problem', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO)
    const variants = processLaunchVariants(draft, 'variants')
    const [row] = processLaunchVariantRows(variants, {
      message: 'x',
      fieldKey: 'y',
      variantKey: variants[0]!.key,
    })
    expect(row).toMatchObject({ name: 'Variant 1', unnamed: true, bad: true, chips: [] })
  })

  it('names a patch note by its label', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs: [{ project: 'app', ref: 'x', patchNote: 'n1' }] } }],
    })
    const variants = processLaunchVariants(draft, 'variants')
    const [row] = processLaunchVariantRows(variants, undefined, [{ id: 'n1', label: 'Trail' }])
    expect(row!.chips).toEqual([
      { key: 'ref:project:app', kind: 'ref', text: 'x' },
      { key: 'patch:project:app', kind: 'patch', text: 'Trail' },
    ])
  })

  it('calls a patch with no note a patch', () => {
    const draft = processLaunchDraft(INPUTS, ONE_REPO, {
      variants: [{ label: 'A', values: { refs: [{ project: 'app', ref: 'x', patch: 'diff' }] } }],
    })
    const [row] = processLaunchVariantRows(processLaunchVariants(draft, 'variants'), undefined)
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
    const rows = processLaunchVariantRows(processLaunchVariants(start, 'journeys'), undefined)
    expect(rows[0]?.chips).toEqual([{ key: 'file:file', kind: 'file', text: 'reset.sh' }])
  })
})
