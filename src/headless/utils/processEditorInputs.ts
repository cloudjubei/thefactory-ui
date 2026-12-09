import type {
  ProcessDefinition,
  ProcessInput,
  ProcessInputField,
  ProcessInputKind,
  ProcessStep,
} from 'thefactory-tools/types'
import {
  processInputDefinitionProblems,
  processStorylessLaunchProblem,
} from 'thefactory-tools/utils'

/** What the process editor says of a process's inputs and its steps' new switches. */
export const PROCESS_EDITOR_COPY = {
  loopsHeading: 'Loops',
  inputsHeading: 'Inputs',
  inputsHint: 'What a launch fills in. A process with inputs can start with no story.',
  addInput: 'Add input',
  addField: 'Add field',
  remove: 'Remove',
  fieldsHeading: 'Each variant holds',
  inputName: 'Name',
  inputLabel: 'Label',
  inputKind: 'Kind',
  required: 'Required',
  expand: 'One per',
  expandNone: 'Once',
  expandFeatures: 'Feature',
  expandInput: (label: string): string => `Variant of ${label}`,
  mayChangeNothing: 'May change nothing',
  mayChangeNothingHint: 'An attempt that commits nothing still passes.',
  serveVariant: 'Serve its variant',
  serveVariantHint: 'The product is up at the variant’s refs before the agent starts.',
  seededNote:
    'This process ships with Overseer. Once you edit it, it is yours and Overseer updates leave it alone.',
  checks: 'Checks',
  checksDefault: 'Default',
  checksPlus: 'Default plus…',
  checksWithout: 'Default without…',
  checksOnly: 'Only…',
  checksUnknown: 'unknown',
  checksUnknownHint: 'Marked unknown: the project has no such check, so a save is refused.',
  checksPickOne: 'Pick at least one check.',
  checksNoScan: 'No checks scanned for this project yet.',
  checksNonePicked: 'none picked',
  checksLine: {
    'default-plus': (ids: string): string => `Default + ${ids}`,
    select: (ids: string): string => `Default without ${ids}`,
    only: (ids: string): string => `Only ${ids}`,
  },
  processSource: 'Process',
  processFixed: 'Fixed',
  processFromInput: 'Named at launch',
  processFromInputPick: 'Input',
  processFromInputNone: 'Add a text input first.',
  fromInputLine: (label: string): string => `Runs the process the launch names in ${label}`,
  spendCap: 'Spend cap per run (USD)',
  spendCapHint: 'A launch with no spend cap gets this.',
  spendCapInvalid: 'Enter an amount above 0.',
  spendCapLine: (amount: string): string => `Spend cap per run: $${amount}`,
  largeLoopNeedsCap: (attempts: number): string => `Over ${attempts} attempts needs a spend cap`,
} as const

/** Every input kind the process editor can add, including a tools file. */
export const PROCESS_INPUT_KIND_LABELS: Readonly<Record<ProcessInputKind, string>> = {
  text: 'Text',
  'note-reference': 'Note',
  'tools-file': 'Tools file',
  number: 'Number',
  refs: 'Refs',
  variants: 'Variants',
  choice: 'Choice',
}

/** Kinds this editor can add; the launch form does not yet offer a tools-file picker. Pure. */
export function processInputKindChoices(nested: boolean): ProcessInputKind[] {
  const kinds: ProcessInputKind[] = [
    'text',
    'note-reference',
    'number',
    'refs',
    'variants',
    'choice',
  ]
  return nested ? kinds.filter((kind) => kind !== 'variants') : kinds
}

/** A blank input for the editor's "Add input". Pure. */
export function blankProcessInput(index: number): ProcessInput {
  return { name: `input-${index}`, label: `Input ${index}`, kind: 'text' }
}

/** A blank variant field for the editor's "Add field". Pure. */
export function blankProcessInputField(index: number): ProcessInputField {
  return { name: `field-${index}`, label: `Field ${index}`, kind: 'text' }
}

/**
 * A process with one input changed: a step that fans out over it or takes its
 * process from it follows its new name, a variants input keeps the fields it
 * has and any other holds none. Pure.
 */
export function setProcessInput(
  definition: ProcessDefinition,
  index: number,
  over: Partial<ProcessInput>,
): ProcessDefinition {
  const before = definition.inputs?.[index]
  if (!before) return definition
  const merged: ProcessInput = { ...before, ...over }
  const { fields, ...rest } = merged
  const next: ProcessInput = merged.kind === 'variants' ? { ...rest, fields: fields ?? [] } : rest
  const renamed = next.name !== before.name
  const stopsFanning = before.kind === 'variants' && next.kind !== 'variants'
  return {
    ...definition,
    inputs: definition.inputs?.map((input, at) => (at === index ? next : input)),
    steps: definition.steps.map((step) => {
      if (renamed && step.processFromInput === before.name) {
        return { ...step, processFromInput: next.name }
      }
      const over = step.expand
      if (typeof over !== 'object' || over.input !== before.name) return step
      if (stopsFanning) {
        const { expand: _gone, ...kept } = step
        return kept
      }
      return renamed ? { ...step, expand: { input: next.name } } : step
    }),
  }
}

/** What a process step can fan out over: its features, or a variants input. Pure. */
export function processExpandChoices(
  definition: Pick<ProcessDefinition, 'inputs'>,
): { value: string; label: string }[] {
  return [
    { value: '', label: PROCESS_EDITOR_COPY.expandNone },
    { value: 'features', label: PROCESS_EDITOR_COPY.expandFeatures },
    ...(definition.inputs ?? [])
      .filter((input) => input.kind === 'variants')
      .map((input) => ({
        value: `input:${input.name}`,
        label: PROCESS_EDITOR_COPY.expandInput(input.label),
      })),
  ]
}

/** A step's fan-out as the picker holds it. Pure. */
export function processExpandOf(step: Pick<ProcessStep, 'expand'>): string {
  if (!step.expand) return ''
  return step.expand === 'features' ? 'features' : `input:${step.expand.input}`
}

/** A step fanning out as the picker says. Pure. */
export function withProcessExpand(step: ProcessStep, value: string): ProcessStep {
  const { expand: _before, ...rest } = step
  if (value === 'features') return { ...rest, expand: 'features' }
  if (value.startsWith('input:')) return { ...rest, expand: { input: value.slice(6) } }
  return rest
}

/** What is wrong with a process's inputs, for the editor to say before it is saved. Pure. */
export function processDefinitionInputProblems(
  definition: Pick<ProcessDefinition, 'inputs'>,
): string[] {
  return processInputDefinitionProblems(definition.inputs)
}

/** Whether a process ships with Overseer as it is, unedited: a save makes it the person's own. Pure. */
export function isSeededProcess(definition: Pick<ProcessDefinition, 'seeded'>): boolean {
  return definition.seeded === true
}

/** Whether a process can run with no story: one a launch names for a step to run. Pure. */
export function processRunsWithoutStory(
  definition: Pick<ProcessDefinition, 'id' | 'name' | 'steps'>,
): boolean {
  return processStorylessLaunchProblem(definition) === undefined
}

/** Whether a process starts from a form of inputs, with no story. Pure. */
export function processStartsFromForm(
  definition: Pick<ProcessDefinition, 'id' | 'name' | 'steps' | 'inputs'>,
): boolean {
  return (definition.inputs?.length ?? 0) > 0 && processRunsWithoutStory(definition)
}
