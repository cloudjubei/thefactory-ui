import { describe, expect, it } from 'vitest'
import type { ProcessDefinition, ProcessLoop, ProcessStep } from 'thefactory-tools/types'

import { PROCESS_EDITOR_COPY } from './processEditorInputs'
import {
  launchProcessChoices,
  launchProcessPickers,
  processChecksModeChoices,
  processChecksPicker,
  processChoosingInputs,
  processFromInputChoices,
  processFromInputLine,
  processLoopLimit,
  processLoopRule,
  processSpendCapField,
  processSpendCapLine,
  processStepChecksLabel,
  processStepChecksMode,
  processStepSource,
  withProcessCheckToggled,
  withProcessChecksMode,
  withProcessSpendCap,
  withProcessStepKind,
  withProcessStepSource,
  processStepCheckIds,
  processStepKindChoices,
} from './processStepRules'
import {
  PROCESS_LARGE_REPEAT_ITERATIONS,
  PROCESS_LOOP_MAX_ITERATIONS_LIMIT,
} from 'thefactory-tools/constants'

const checkStep = (over: Partial<ProcessStep> = {}): ProcessStep => ({
  id: 'checks',
  name: 'Checks',
  kind: 'check',
  ...over,
})

const processStep = (over: Partial<ProcessStep> = {}): ProcessStep => ({
  id: 'round',
  name: 'Round',
  kind: 'process',
  processId: 'feature',
  ...over,
})

const loop = (over: Partial<ProcessLoop> = {}): ProcessLoop => ({
  id: 'again',
  from: 'build',
  to: 'build',
  when: ['failed'],
  maxIterations: 3,
  ...over,
})

const definition = (over: Partial<ProcessDefinition> = {}): ProcessDefinition => ({
  id: 'repeat-it',
  name: 'Repeat it',
  steps: [
    { id: 'build', name: 'Build', kind: 'agent', agentType: 'developer' },
    processStep({ processId: undefined, processFromInput: 'process' }),
    { id: 'signoff', name: 'Sign-off', kind: 'gate' },
  ],
  loops: [],
  inputs: [
    { name: 'process', label: 'Process to repeat', kind: 'text', required: true },
    { name: 'why', label: 'Why', kind: 'text' },
    { name: 'days', label: 'Days', kind: 'number' },
  ],
  version: 1,
  updatedAt: 0,
  ...over,
})

describe('a checks step’s mode', () => {
  it('offers the four ways in the tools’ order, named for the editor', () => {
    expect(processChecksModeChoices()).toEqual([
      { value: 'default', label: PROCESS_EDITOR_COPY.checksDefault },
      { value: 'default-plus', label: PROCESS_EDITOR_COPY.checksPlus },
      { value: 'select', label: PROCESS_EDITOR_COPY.checksWithout },
      { value: 'only', label: PROCESS_EDITOR_COPY.checksOnly },
    ])
  })

  it('reads no selection as the default', () => {
    expect(processStepChecksMode(checkStep())).toBe('default')
    expect(processStepChecksMode(checkStep({ checks: { mode: 'only', checkIds: ['a'] } }))).toBe(
      'only',
    )
  })

  it('drops the selection for the default, which names no checks', () => {
    const next = withProcessChecksMode(
      checkStep({ checks: { mode: 'only', checkIds: ['a'] } }),
      'default',
    )
    expect(next).toEqual(checkStep())
    expect('checks' in next).toBe(false)
  })

  it('keeps the checks already named when switching between modes that name them', () => {
    const next = withProcessChecksMode(
      checkStep({ checks: { mode: 'only', checkIds: ['a', 'b'] } }),
      'select',
    )
    expect(next.checks).toEqual({ mode: 'select', checkIds: ['a', 'b'] })
  })

  it('starts a naming mode with none named', () => {
    expect(withProcessChecksMode(checkStep(), 'default-plus').checks).toEqual({
      mode: 'default-plus',
      checkIds: [],
    })
  })

  it('names a check, then lets it go', () => {
    const on = withProcessCheckToggled(
      checkStep({ checks: { mode: 'only', checkIds: ['a'] } }),
      'b',
    )
    expect(on.checks).toEqual({ mode: 'only', checkIds: ['a', 'b'] })
    expect(withProcessCheckToggled(on, 'a').checks).toEqual({ mode: 'only', checkIds: ['b'] })
  })

  it('names nothing on a step that picks the default', () => {
    expect(withProcessCheckToggled(checkStep(), 'a')).toEqual(checkStep())
  })
})

describe('processStepKindChoices', () => {
  it('is the kinds this build runs', () => {
    expect(processStepKindChoices(['agent', 'check', 'gate'], 'check')).toEqual([
      'agent',
      'check',
      'gate',
    ])
  })

  it('keeps a step’s own kind first when this build does not list it, so the pick never shows another', () => {
    expect(processStepKindChoices(['agent', 'gate'], 'process')).toEqual([
      'process',
      'agent',
      'gate',
    ])
  })

  it('is the step’s own kind before the build’s kinds are read', () => {
    expect(processStepKindChoices([], 'agent')).toEqual(['agent'])
  })
})

describe('processStepCheckIds', () => {
  const scan = { checks: [{ id: 'build' }, { id: 'test' }] }

  it('is every id a step may name: the scan’s, each generator’s check and the unrun-test-files check', () => {
    expect(processStepCheckIds(scan, [{ name: 'Swagger types' }])).toEqual([
      'build',
      'test',
      'generated:swagger-types',
      'test:unrun-files',
    ])
  })

  it('lists the scan’s and the unrun-test-files check for a project with no generators', () => {
    expect(processStepCheckIds(scan, undefined)).toEqual(['build', 'test', 'test:unrun-files'])
  })

  it('is unknown until the scan is read', () => {
    expect(processStepCheckIds(undefined, undefined)).toBeUndefined()
  })
})

describe('processChecksPicker', () => {
  it('offers no picks for the default', () => {
    expect(processChecksPicker(checkStep(), ['build', 'test'])).toEqual({
      mode: 'default',
      naming: false,
      options: [],
    })
  })

  it('offers every scanned check, the named ones picked', () => {
    const view = processChecksPicker(
      checkStep({ checks: { mode: 'default-plus', checkIds: ['test:e2e'] } }),
      ['build', 'test:e2e'],
    )
    expect(view).toEqual({
      mode: 'default-plus',
      naming: true,
      options: [
        { id: 'build', picked: false, unknown: false },
        { id: 'test:e2e', picked: true, unknown: false },
      ],
    })
  })

  it('marks a named check the project lacks as unknown, after the scanned ones', () => {
    const view = processChecksPicker(
      checkStep({ checks: { mode: 'only', checkIds: ['gone', 'build'] } }),
      ['build', 'lint'],
    )
    expect(view.options).toEqual([
      { id: 'build', picked: true, unknown: false },
      { id: 'lint', picked: false, unknown: false },
      { id: 'gone', picked: true, unknown: true },
    ])
    expect(view.hint).toBe(PROCESS_EDITOR_COPY.checksUnknownHint)
  })

  it('marks nothing unknown before the scan is read', () => {
    const view = processChecksPicker(
      checkStep({ checks: { mode: 'only', checkIds: ['gone'] } }),
      undefined,
    )
    expect(view.options).toEqual([{ id: 'gone', picked: true, unknown: false }])
    expect(view.hint).toBeUndefined()
  })

  it('asks for a check while a naming mode names none', () => {
    expect(
      processChecksPicker(checkStep({ checks: { mode: 'select', checkIds: [] } }), ['build']).hint,
    ).toBe(PROCESS_EDITOR_COPY.checksPickOne)
  })

  it('says the project has no checks scanned', () => {
    expect(
      processChecksPicker(checkStep({ checks: { mode: 'only', checkIds: [] } }), []).hint,
    ).toBe(PROCESS_EDITOR_COPY.checksNoScan)
  })
})

describe('processStepChecksLabel', () => {
  it.each([
    [undefined, undefined],
    [{ mode: 'default' as const }, undefined],
    [{ mode: 'default-plus' as const, checkIds: ['test:e2e'] }, 'Default + test:e2e'],
    [{ mode: 'select' as const, checkIds: ['lint', 'format'] }, 'Default without lint, format'],
    [{ mode: 'only' as const, checkIds: ['build', 'test'] }, 'Only build, test'],
    [{ mode: 'only' as const, checkIds: [] }, 'Only none picked'],
  ])('reads %j as %s', (checks, label) => {
    expect(processStepChecksLabel(checkStep(checks ? { checks } : {}))).toBe(label)
  })
})

describe('withProcessStepKind', () => {
  it('drops the checks pick once the step is no check', () => {
    const next = withProcessStepKind(
      checkStep({ checks: { mode: 'only', checkIds: ['a'] } }),
      'agent',
    )
    expect(next).toEqual({ id: 'checks', name: 'Checks', kind: 'agent' })
  })

  it('drops the input a step took its process from once it runs no process', () => {
    const next = withProcessStepKind(
      processStep({ processId: undefined, processFromInput: 'process' }),
      'gate',
    )
    expect(next).toEqual({ id: 'round', name: 'Round', kind: 'gate' })
  })

  it('keeps what still applies', () => {
    const step = checkStep({ checks: { mode: 'only', checkIds: ['a'] } })
    expect(withProcessStepKind(step, 'check')).toEqual(step)
  })
})

describe('where a process step’s process comes from', () => {
  it('reads a step that names an input as from the launch', () => {
    expect(processStepSource(processStep())).toBe('fixed')
    expect(processStepSource(processStep({ processId: undefined, processFromInput: '' }))).toBe(
      'input',
    )
  })

  it('offers the text inputs only', () => {
    expect(processFromInputChoices(definition())).toEqual([
      { value: 'process', label: 'Process to repeat' },
      { value: 'why', label: 'Why' },
    ])
    expect(processFromInputChoices({})).toEqual([])
  })

  it('switches to the launch’s input: the first text input, no fixed id, no fan-out', () => {
    const next = withProcessStepSource(processStep({ expand: 'features' }), 'input', definition())
    expect(next).toEqual({
      id: 'round',
      name: 'Round',
      kind: 'process',
      processFromInput: 'process',
    })
  })

  it('switches to the launch’s input with none named while the process has no text input', () => {
    expect(withProcessStepSource(processStep(), 'input', { inputs: [] }).processFromInput).toBe('')
  })

  it('keeps the input it names when picked again', () => {
    const step = processStep({ processId: undefined, processFromInput: 'why' })
    expect(withProcessStepSource(step, 'input', definition())).toEqual(step)
  })

  it('switches back to a fixed id, the input dropped', () => {
    const next = withProcessStepSource(
      processStep({ processId: undefined, processFromInput: 'process' }),
      'fixed',
      definition(),
    )
    expect(next).toEqual({ id: 'round', name: 'Round', kind: 'process', processId: '' })
  })

  it('says which input names the process, by its label', () => {
    expect(processFromInputLine(definition(), definition().steps[1]!)).toBe(
      PROCESS_EDITOR_COPY.fromInputLine('Process to repeat'),
    )
    expect(
      processFromInputLine(
        definition(),
        processStep({ processId: undefined, processFromInput: 'x' }),
      ),
    ).toBe(PROCESS_EDITOR_COPY.fromInputLine('x'))
    expect(processFromInputLine(definition(), processStep())).toBeUndefined()
  })
})

describe('processChoosingInputs', () => {
  it('names each input a step takes its process from, once', () => {
    const steps = [
      ...definition().steps,
      processStep({ id: 'again', processId: undefined, processFromInput: 'process' }),
      processStep({ id: 'other', processId: undefined, processFromInput: 'why' }),
      processStep({ id: 'none', processId: undefined, processFromInput: '' }),
    ]
    expect(processChoosingInputs({ steps })).toEqual(['process', 'why'])
  })

  it('names none for a process whose steps name their processes', () => {
    expect(processChoosingInputs({ steps: [processStep()] })).toEqual([])
  })
})

describe('launchProcessChoices', () => {
  const library = [
    { id: 'repeat-it', name: 'Repeat it' },
    { id: 'explore', name: 'Explore a screen' },
    { id: 'check-a-flow', name: 'Check a flow' },
  ]

  it('offers every launchable process but the one launched', () => {
    expect(launchProcessChoices(library, 'repeat-it')).toEqual([
      { value: 'explore', label: 'Explore a screen' },
      { value: 'check-a-flow', label: 'Check a flow' },
    ])
  })

  it('keeps a process the launch named that is not on the list, by its id', () => {
    expect(launchProcessChoices(library, 'repeat-it', 'nightly')).toEqual([
      { value: 'nightly', label: 'nightly' },
      { value: 'explore', label: 'Explore a screen' },
      { value: 'check-a-flow', label: 'Check a flow' },
    ])
    expect(launchProcessChoices(library, 'repeat-it', 'explore')).toHaveLength(2)
    expect(launchProcessChoices(library, 'repeat-it', '  ')).toHaveLength(2)
  })
})

describe('launchProcessPickers', () => {
  const launchable = [
    { id: 'repeat-it', name: 'Repeat it' },
    { id: 'explore', name: 'Explore a screen' },
  ]

  it('gives each input that names a process the processes it can pick', () => {
    expect(
      launchProcessPickers(definition(), launchable, { process: 'nightly', why: 'x' }),
    ).toEqual({
      process: [
        { value: 'nightly', label: 'nightly' },
        { value: 'explore', label: 'Explore a screen' },
      ],
    })
  })

  it('reads a value that is no text as none named', () => {
    expect(launchProcessPickers(definition(), launchable, { process: [] })).toEqual({
      process: [{ value: 'explore', label: 'Explore a screen' }],
    })
  })

  it('gives none before the launched process is known', () => {
    expect(launchProcessPickers(undefined, launchable, {})).toEqual({})
  })
})

describe('a process’s spend cap', () => {
  it('shows the cap it holds, or what was typed', () => {
    expect(processSpendCapField(definition({ defaultSpendUsdCap: 20 }))).toEqual({ text: '20' })
    expect(processSpendCapField(definition())).toEqual({ text: '' })
    expect(processSpendCapField(definition({ defaultSpendUsdCap: 20 }), '2.5')).toEqual({
      text: '2.5',
    })
  })

  it.each(['0', '-1', 'lots'])('says %s is no cap', (typed) => {
    expect(processSpendCapField(definition(), typed).error).toBe(
      PROCESS_EDITOR_COPY.spendCapInvalid,
    )
  })

  it('sets a positive cap, drops it when emptied and keeps it for what is no cap', () => {
    expect(withProcessSpendCap(definition(), ' 12.5 ').defaultSpendUsdCap).toBe(12.5)
    const emptied = withProcessSpendCap(definition({ defaultSpendUsdCap: 20 }), '  ')
    expect('defaultSpendUsdCap' in emptied).toBe(false)
    expect(
      withProcessSpendCap(definition({ defaultSpendUsdCap: 20 }), '0').defaultSpendUsdCap,
    ).toBe(20)
  })

  it('says the cap on the process’s page only when it has one', () => {
    expect(processSpendCapLine(definition({ defaultSpendUsdCap: 20 }))).toBe(
      PROCESS_EDITOR_COPY.spendCapLine('20'),
    )
    expect(processSpendCapLine(definition())).toBeUndefined()
  })
})

describe('processLoopLimit', () => {
  it.each([
    ['3', 3],
    ['0', 1],
    ['-4', 1],
    ['', 1],
    ['lots', 1],
    ['2.7', 2],
    ['1000', PROCESS_LOOP_MAX_ITERATIONS_LIMIT],
    ['5000', PROCESS_LOOP_MAX_ITERATIONS_LIMIT],
  ])('reads %s as %i attempts', (text, limit) => {
    expect(processLoopLimit(text)).toBe(limit)
  })
})

describe('processLoopRule', () => {
  const large = loop({ maxIterations: PROCESS_LARGE_REPEAT_ITERATIONS + 1 })

  it('says a large loop needs a spend cap while the process has none', () => {
    expect(processLoopRule(definition({ loops: [large] }), large)).toBe(
      PROCESS_EDITOR_COPY.largeLoopNeedsCap(PROCESS_LARGE_REPEAT_ITERATIONS),
    )
  })

  it('says nothing at the threshold, with a cap, or for a gate’s loop', () => {
    const atThreshold = loop({ maxIterations: PROCESS_LARGE_REPEAT_ITERATIONS })
    expect(processLoopRule(definition({ loops: [atThreshold] }), atThreshold)).toBeUndefined()
    expect(
      processLoopRule(definition({ loops: [large], defaultSpendUsdCap: 5 }), large),
    ).toBeUndefined()
    const gateLoop = loop({ from: 'signoff', maxIterations: 50 })
    expect(processLoopRule(definition({ loops: [gateLoop] }), gateLoop)).toBeUndefined()
  })
})
