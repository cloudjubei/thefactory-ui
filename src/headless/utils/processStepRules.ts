import type {
  ProcessDefinition,
  ProcessLoop,
  ProcessStep,
  ProcessStepKind,
  ProjectChecksSelectionMode,
} from 'thefactory-tools/types'
import type { ProjectGeneratorSetting } from 'thefactory-tools/types'
import {
  PROCESS_LARGE_REPEAT_ITERATIONS,
  PROCESS_LOOP_MAX_ITERATIONS_LIMIT,
  PROJECT_CHECKS_SELECTION_MODES,
  PROJECT_CHECKS_SELECTION_MODES_NAMING_CHECKS,
  PROJECT_UNRUN_TEST_FILES_ID,
} from 'thefactory-tools/constants'
import { isProcessGateLoop, projectGeneratorCheckId } from 'thefactory-tools/utils'

import { PROCESS_EDITOR_COPY } from './processEditorInputs'
import type {
  ProcessChecksPickerView,
  ProcessPickChoice,
  ProcessSpendCapFieldView,
  ProcessStepSource,
} from './processStepRulesTypes'

const CHECKS_MODE_LABELS: Record<ProjectChecksSelectionMode, string> = {
  default: PROCESS_EDITOR_COPY.checksDefault,
  'default-plus': PROCESS_EDITOR_COPY.checksPlus,
  select: PROCESS_EDITOR_COPY.checksWithout,
  only: PROCESS_EDITOR_COPY.checksOnly,
}

const namesChecks = (mode: ProjectChecksSelectionMode): boolean =>
  PROJECT_CHECKS_SELECTION_MODES_NAMING_CHECKS.includes(mode)

/** The ways a checks step can pick its checks, in the order the editor offers them. Pure. */
export function processChecksModeChoices(): { value: ProjectChecksSelectionMode; label: string }[] {
  return PROJECT_CHECKS_SELECTION_MODES.map((mode) => ({
    value: mode,
    label: CHECKS_MODE_LABELS[mode],
  }))
}

/** How a checks step picks its checks: the default when it says nothing. Pure. */
export function processStepChecksMode(
  step: Pick<ProcessStep, 'checks'>,
): ProjectChecksSelectionMode {
  return step.checks?.mode ?? 'default'
}

/**
 * A checks step picking its checks by `mode`: the default drops the selection,
 * a mode that names checks keeps the ones already named. Pure.
 */
export function withProcessChecksMode(
  step: ProcessStep,
  mode: ProjectChecksSelectionMode,
): ProcessStep {
  const { checks, ...rest } = step
  if (!namesChecks(mode)) return rest
  return { ...rest, checks: { mode, checkIds: [...(checks?.checkIds ?? [])] } }
}

/** A checks step with `id` named, or let go when it was. Nothing changes on a step that names none. Pure. */
export function withProcessCheckToggled(step: ProcessStep, id: string): ProcessStep {
  const checks = step.checks
  if (!checks || !namesChecks(checks.mode)) return step
  const ids = checks.checkIds ?? []
  return {
    ...step,
    checks: {
      ...checks,
      checkIds: ids.includes(id) ? ids.filter((named) => named !== id) : [...ids, id],
    },
  }
}

/**
 * The kinds a step's pick offers: the ones this build runs, with the step's
 * own kind first when the build does not list it, so the pick never shows a
 * kind the step does not have. Pure.
 */
export function processStepKindChoices(
  implemented: readonly ProcessStepKind[],
  current: ProcessStepKind,
): ProcessStepKind[] {
  return implemented.includes(current) ? [...implemented] : [current, ...implemented]
}

/**
 * Every check id a project's check step may name, as a project save holds it
 * to: each check of its scan, each of its generators' checks and the
 * unrun-test-files check. Unknown until the scan is read. Pure.
 */
export function processStepCheckIds(
  scan: { readonly checks: readonly { readonly id: string }[] } | undefined,
  generators: readonly Pick<ProjectGeneratorSetting, 'name'>[] | undefined,
): string[] | undefined {
  if (!scan) return undefined
  return [
    ...scan.checks.map((check) => check.id),
    ...(generators ?? []).map((generator) => projectGeneratorCheckId(generator.name)),
    PROJECT_UNRUN_TEST_FILES_ID,
  ]
}

/**
 * A checks step's picks: each scanned check, the named ones picked, then any
 * named check the scan lacks marked unknown. `scannedIds` is `undefined` until
 * the scan is read, and nothing is marked unknown before it. Pure.
 */
export function processChecksPicker(
  step: Pick<ProcessStep, 'checks'>,
  scannedIds: readonly string[] | undefined,
): ProcessChecksPickerView {
  const mode = processStepChecksMode(step)
  if (!namesChecks(mode)) return { mode, naming: false, options: [] }
  const named = step.checks?.checkIds ?? []
  const scanned = scannedIds ?? []
  const options = [
    ...scanned.map((id) => ({ id, picked: named.includes(id), unknown: false })),
    ...named
      .filter((id) => !scanned.includes(id))
      .map((id) => ({ id, picked: true, unknown: scannedIds !== undefined })),
  ]
  const hint = options.some((option) => option.unknown)
    ? PROCESS_EDITOR_COPY.checksUnknownHint
    : scannedIds !== undefined && scannedIds.length === 0
      ? PROCESS_EDITOR_COPY.checksNoScan
      : named.length === 0
        ? PROCESS_EDITOR_COPY.checksPickOne
        : undefined
  return { mode, naming: true, options, ...(hint ? { hint } : {}) }
}

/** A checks step's pick in a line, as the process's page shows it; nothing for the default. Pure. */
export function processStepChecksLabel(step: Pick<ProcessStep, 'checks'>): string | undefined {
  const checks = step.checks
  if (!checks || checks.mode === 'default') return undefined
  const ids = checks.checkIds ?? []
  return PROCESS_EDITOR_COPY.checksLine[checks.mode](
    ids.length > 0 ? ids.join(', ') : PROCESS_EDITOR_COPY.checksNonePicked,
  )
}

/**
 * A step turned to `kind`, without what only another kind may carry: a checks
 * pick off a checks step, the input a process comes from off a process step. Pure.
 */
export function withProcessStepKind(step: ProcessStep, kind: ProcessStepKind): ProcessStep {
  const { checks, processFromInput, ...rest } = step
  return {
    ...rest,
    kind,
    ...(kind === 'check' && checks ? { checks } : {}),
    ...(kind === 'process' && processFromInput !== undefined ? { processFromInput } : {}),
  }
}

/** Where a process step's process comes from: the launch's input once it names one. Pure. */
export function processStepSource(step: Pick<ProcessStep, 'processFromInput'>): ProcessStepSource {
  return step.processFromInput !== undefined ? 'input' : 'fixed'
}

/** The inputs a launch can name a process in: the process's text inputs. Pure. */
export function processFromInputChoices(
  definition: Pick<ProcessDefinition, 'inputs'>,
): ProcessPickChoice[] {
  return (definition.inputs ?? [])
    .filter((input) => input.kind === 'text')
    .map((input) => ({ value: input.name, label: input.label }))
}

/**
 * A process step taking its process from `source`: the launch's input (the one
 * it names, else the first text input) with no fixed id and no fan-out, or a
 * fixed id with no input. Pure.
 */
export function withProcessStepSource(
  step: ProcessStep,
  source: ProcessStepSource,
  definition: Pick<ProcessDefinition, 'inputs'>,
): ProcessStep {
  const { processId, processFromInput, expand, ...rest } = step
  if (source === 'fixed') {
    return { ...rest, ...(expand ? { expand } : {}), processId: processId ?? '' }
  }
  return {
    ...rest,
    processFromInput: processFromInput ?? processFromInputChoices(definition)[0]?.value ?? '',
  }
}

/** What the process's page says of a step that runs the process a launch names; nothing for any other. Pure. */
export function processFromInputLine(
  definition: Pick<ProcessDefinition, 'inputs'>,
  step: Pick<ProcessStep, 'processFromInput'>,
): string | undefined {
  const name = step.processFromInput
  if (name === undefined) return undefined
  const input = definition.inputs?.find((item) => item.name === name)
  return PROCESS_EDITOR_COPY.fromInputLine(input?.label ?? name)
}

/** The inputs some step takes its process from, each once, in step order. Pure. */
export function processChoosingInputs(definition: Pick<ProcessDefinition, 'steps'>): string[] {
  const names = definition.steps.flatMap((step) =>
    step.processFromInput ? [step.processFromInput] : [],
  )
  return [...new Set(names)]
}

/**
 * The processes a launch can name for an input that chooses one: every
 * launchable process but the one launched, with a named id off the list kept
 * first so the launch's own value still shows. Pure.
 */
export function launchProcessChoices(
  processes: readonly Pick<ProcessDefinition, 'id' | 'name'>[],
  launchedId: string | undefined,
  current?: string,
): ProcessPickChoice[] {
  const choices = processes
    .filter((process) => process.id !== launchedId)
    .map((process) => ({ value: process.id, label: process.name }))
  const named = current?.trim()
  if (!named || choices.some((choice) => choice.value === named)) return choices
  return [{ value: named, label: named }, ...choices]
}

/**
 * The pickers a launch form draws in place of the inputs that name a process,
 * by input name: the processes each can pick, the launched one left out, its
 * value kept. None before the launched process is known. Pure.
 */
export function launchProcessPickers(
  launched: Pick<ProcessDefinition, 'id' | 'steps'> | undefined,
  launchable: readonly Pick<ProcessDefinition, 'id' | 'name'>[],
  values: Readonly<Record<string, unknown>>,
): Record<string, ProcessPickChoice[]> {
  if (!launched) return {}
  return Object.fromEntries(
    processChoosingInputs(launched).map((name) => {
      const value = values[name]
      return [
        name,
        launchProcessChoices(
          launchable,
          launched.id,
          typeof value === 'string' ? value : undefined,
        ),
      ]
    }),
  )
}

const spendCapOf = (text: string): number | undefined => {
  const typed = text.trim()
  if (typed === '') return undefined
  const value = Number(typed)
  return Number.isFinite(value) && value > 0 ? value : Number.NaN
}

/** The spend cap field of a process: what was typed, else the cap it holds, and why that is no cap. Pure. */
export function processSpendCapField(
  definition: Pick<ProcessDefinition, 'defaultSpendUsdCap'>,
  typed?: string,
): ProcessSpendCapFieldView {
  const text =
    typed ??
    (definition.defaultSpendUsdCap !== undefined ? String(definition.defaultSpendUsdCap) : '')
  return Number.isNaN(spendCapOf(text))
    ? { text, error: PROCESS_EDITOR_COPY.spendCapInvalid }
    : { text }
}

/** A process with the spend cap typed: set when it is one, dropped when emptied, kept otherwise. Pure. */
export function withProcessSpendCap(
  definition: ProcessDefinition,
  text: string,
): ProcessDefinition {
  const cap = spendCapOf(text)
  if (Number.isNaN(cap)) return definition
  const { defaultSpendUsdCap: _before, ...rest } = definition
  return cap === undefined ? rest : { ...rest, defaultSpendUsdCap: cap }
}

/** The process's spend cap as its page says it; nothing without one. Pure. */
export function processSpendCapLine(
  definition: Pick<ProcessDefinition, 'defaultSpendUsdCap'>,
): string | undefined {
  const cap = definition.defaultSpendUsdCap
  return cap === undefined ? undefined : PROCESS_EDITOR_COPY.spendCapLine(String(cap))
}

/** A loop's attempt limit as typed: a whole number from 1 to the tools' limit. Pure. */
export function processLoopLimit(text: string): number {
  const value = Math.trunc(Number(text))
  if (!Number.isFinite(value) || value < 1) return 1
  return Math.min(PROCESS_LOOP_MAX_ITERATIONS_LIMIT, value)
}

/**
 * The rule a loop breaks before it is saved: a loop the run takes on its own
 * over the large-repeat threshold in a process with no spend cap. Pure.
 */
export function processLoopRule(
  definition: Pick<ProcessDefinition, 'steps' | 'defaultSpendUsdCap'>,
  loop: Pick<ProcessLoop, 'from' | 'maxIterations'>,
): string | undefined {
  if (
    loop.maxIterations > PROCESS_LARGE_REPEAT_ITERATIONS &&
    definition.defaultSpendUsdCap === undefined &&
    !isProcessGateLoop(definition, loop)
  ) {
    return PROCESS_EDITOR_COPY.largeLoopNeedsCap(PROCESS_LARGE_REPEAT_ITERATIONS)
  }
  return undefined
}
