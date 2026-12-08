import type {
  ProcessInput,
  ProcessInputField,
  UiStackSetting,
  WorkScope,
} from 'thefactory-tools/types'
import { processInputConditionHolds, processInputsProblem } from 'thefactory-tools/utils'
import {
  PROCESS_ID_PATTERN,
  PROCESS_INPUT_VALUES_KEY,
  PROCESS_INPUT_VARIANT_DUPLICATE,
  PROCESS_INPUT_VARIANT_NOT_RECORD,
} from 'thefactory-tools/constants'
import { asToolsFileRef } from './ownerTools'
import type { ToolsTreeRoot } from './ownerToolsTypes'
import { patchToolsChipOf } from './toolsFileChip'

import {
  PROCESS_LAUNCH_COPY,
  PROCESS_LAUNCH_ROW_MARK,
  PROCESS_LAUNCH_SHORT_KINDS,
  PROCESS_LAUNCH_SHORT_REF,
} from './processLaunchFormConstants'
import type {
  ProcessLaunchDraft,
  ProcessLaunchFieldDraft,
  ProcessLaunchGap,
  ProcessLaunchInputValues,
  ProcessLaunchLayout,
  ProcessLaunchNoteName,
  ProcessLaunchPatchSource,
  ProcessLaunchProblem,
  ProcessLaunchProblemTone,
  ProcessLaunchRefDraft,
  ProcessLaunchRepo,
  ProcessLaunchRepos,
  ProcessLaunchValueDraft,
  ProcessLaunchVariantChip,
  ProcessLaunchVariantDraft,
  ProcessLaunchVariantRow,
} from './processLaunchFormTypes'

const capitalized = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A variant's id from its label: lower case, its words joined by dashes. Pure. */
export function processLaunchVariantId(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * What a refs value asks for where the run starts: for a project, a ref for
 * each part of how its product is served, as the launch names them to the
 * host, or the project's own when it serves nothing yet. One ref can stand for
 * them all only when every part comes from the project itself. A group's run
 * works in no checkout, so it asks for none. Pure.
 */
export function processLaunchRepos(
  scope: WorkScope,
  stack: Pick<UiStackSetting, 'parts'> | undefined,
): ProcessLaunchRepos {
  if (scope.kind === 'group') return { repos: [] }
  const { projectId } = scope
  const whole: ProcessLaunchRepo = {
    key: `project:${projectId}`,
    label: PROCESS_LAUNCH_COPY.ref,
    project: projectId,
    gitProject: projectId,
  }
  const parts = stack?.parts ?? []
  if (parts.length < 2) return { repos: [whole] }
  const repos = parts.map((part) => ({
    key: `role:${part.role}`,
    label: PROCESS_LAUNCH_COPY.refOf(capitalized(part.role)),
    role: part.role,
    gitProject: part.project ?? projectId,
  }))
  const oneProject = parts.every((part) => !part.project || part.project === projectId)
  return { repos, ...(oneProject ? { one: whole } : {}) }
}

function blankRefs(repos: ProcessLaunchRepos): ProcessLaunchRefDraft[] {
  return repos.repos.map((repo) => ({ repo, ref: '', patch: '' }))
}

type ProcessLaunchFieldShape = Pick<ProcessInputField, 'kind' | 'options' | 'default'>

function blankField(
  field: ProcessLaunchFieldShape,
  repos: ProcessLaunchRepos,
): ProcessLaunchFieldDraft {
  if (field.kind === 'refs') return blankRefs(repos)
  return field.kind === 'choice' ? (field.default ?? '') : ''
}

function blankVariant(
  input: ProcessInput,
  key: number,
  repos: ProcessLaunchRepos,
): ProcessLaunchVariantDraft {
  return {
    key: `v${key}`,
    label: '',
    values: Object.fromEntries(
      (input.fields ?? []).map((field) => [field.name, blankField(field, repos)]),
    ),
  }
}

function askedRepo(entry: Record<string, unknown>, repos: ProcessLaunchRepos): ProcessLaunchRepo {
  const known = [...repos.repos, ...(repos.one ? [repos.one] : [])]
  const role = typeof entry.role === 'string' ? entry.role : undefined
  const project = typeof entry.project === 'string' ? entry.project : undefined
  const found = known.find((r) => (role ? r.role === role : r.project === project))
  if (found) return found
  return role
    ? { key: `role:${role}`, label: PROCESS_LAUNCH_COPY.refOf(capitalized(role)), role }
    : {
        key: `project:${project ?? ''}`,
        label: PROCESS_LAUNCH_COPY.refOf(project ?? PROCESS_LAUNCH_COPY.ref),
        ...(project ? { project, gitProject: project } : {}),
      }
}

function askedRefs(value: unknown, repos: ProcessLaunchRepos): ProcessLaunchRefDraft[] {
  if (!Array.isArray(value) || value.length === 0) return blankRefs(repos)
  return value.filter(isRecord).map((entry) => ({
    repo: askedRepo(entry, repos),
    ref: typeof entry.ref === 'string' ? entry.ref : '',
    patch: typeof entry.patch === 'string' ? entry.patch : '',
    ...(typeof entry.patchNote === 'string' && entry.patchNote
      ? { patchNote: entry.patchNote }
      : {}),
    ...(asToolsFileRef(entry.patchTools) ? { patchTools: asToolsFileRef(entry.patchTools) } : {}),
  }))
}

function askedField(
  field: ProcessLaunchFieldShape,
  value: unknown,
  repos: ProcessLaunchRepos,
): ProcessLaunchFieldDraft {
  if (field.kind === 'refs') return askedRefs(value, repos)
  if (field.kind === 'tools-file') return asToolsFileRef(value) ?? ''
  if (field.kind === 'choice') {
    const offered = (field.options ?? []).some((option) => option.value === value)
    return offered ? String(value) : blankField(field, repos)
  }
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function askedVariants(
  input: ProcessInput,
  value: unknown,
  repos: ProcessLaunchRepos,
): ProcessLaunchVariantDraft[] {
  if (!Array.isArray(value)) return []
  return value.filter(isRecord).map((variant, at) => {
    const filled = isRecord(variant.values) ? variant.values : {}
    return {
      key: `v${at}`,
      label: typeof variant.label === 'string' ? variant.label : '',
      ...(typeof variant.id === 'string' && PROCESS_ID_PATTERN.test(variant.id)
        ? { id: variant.id }
        : {}),
      values: Object.fromEntries(
        (input.fields ?? []).map((field) => [
          field.name,
          askedField(field, filled[field.name], repos),
        ]),
      ),
    }
  })
}

/**
 * A form from what a process asks for: each input as the launch named it, else
 * blank, with one blank variant to start from. `asked` is an agent's values,
 * read defensively as anything may be in them. Pure.
 */
export function processLaunchDraft(
  inputs: readonly ProcessInput[],
  repos: ProcessLaunchRepos,
  asked?: Readonly<Record<string, unknown>>,
): ProcessLaunchDraft {
  let nextKey = 0
  const values = Object.fromEntries(
    inputs.map((input): [string, ProcessLaunchValueDraft] => {
      if (input.kind !== 'variants') {
        const field = { ...input, kind: input.kind }
        return [input.name, askedField(field, asked?.[input.name], repos)]
      }
      const variants = askedVariants(input, asked?.[input.name], repos)
      const rows = variants.length > 0 ? variants : [blankVariant(input, 0, repos)]
      nextKey = Math.max(nextKey, rows.length)
      return [input.name, rows]
    }),
  )
  return { values, nextKey }
}

/** A form with one of its inputs set. Pure. */
export function setProcessLaunchValue(
  draft: ProcessLaunchDraft,
  name: string,
  value: ProcessLaunchValueDraft,
): ProcessLaunchDraft {
  return { ...draft, values: { ...draft.values, [name]: value } }
}

/** The variants a form holds for an input. Pure. */
export function processLaunchVariants(
  draft: ProcessLaunchDraft,
  name: string,
): readonly ProcessLaunchVariantDraft[] {
  const value = draft.values[name]
  return Array.isArray(value) && (value.length === 0 || 'key' in value[0]!)
    ? (value as readonly ProcessLaunchVariantDraft[])
    : []
}

function withVariant(
  draft: ProcessLaunchDraft,
  name: string,
  key: string,
  change: (variant: ProcessLaunchVariantDraft) => ProcessLaunchVariantDraft,
): ProcessLaunchDraft {
  return setProcessLaunchValue(
    draft,
    name,
    processLaunchVariants(draft, name).map((variant) =>
      variant.key === key ? change(variant) : variant,
    ),
  )
}

/** A form with a blank variant added under an input. Pure. */
export function addProcessLaunchVariant(
  draft: ProcessLaunchDraft,
  input: ProcessInput,
  repos: ProcessLaunchRepos,
): ProcessLaunchDraft {
  const added = blankVariant(input, draft.nextKey, repos)
  return {
    ...setProcessLaunchValue(draft, input.name, [
      ...processLaunchVariants(draft, input.name),
      added,
    ]),
    nextKey: draft.nextKey + 1,
  }
}

/** A form without one of its variants. Pure. */
export function removeProcessLaunchVariant(
  draft: ProcessLaunchDraft,
  name: string,
  key: string,
): ProcessLaunchDraft {
  return setProcessLaunchValue(
    draft,
    name,
    processLaunchVariants(draft, name).filter((variant) => variant.key !== key),
  )
}

/** A variant renamed: a label of its own gives it an id of its own. Pure. */
export function setProcessLaunchVariantLabel(
  draft: ProcessLaunchDraft,
  name: string,
  key: string,
  label: string,
): ProcessLaunchDraft {
  return withVariant(draft, name, key, ({ id: _named, ...variant }) => ({ ...variant, label }))
}

/** A variant with one of its fields set. Pure. */
export function setProcessLaunchVariantField(
  draft: ProcessLaunchDraft,
  name: string,
  key: string,
  field: string,
  value: ProcessLaunchFieldDraft,
): ProcessLaunchDraft {
  return withVariant(draft, name, key, (variant) => ({
    ...variant,
    values: { ...variant.values, [field]: value },
  }))
}

/**
 * One repo's row of a refs value, changed. A note or a tools file taken as
 * the patch replaces any other patch; an empty patch clears the patch, its
 * note, its tools file and its name. Pure.
 */
export function setProcessLaunchRef(
  refs: readonly ProcessLaunchRefDraft[],
  repoKey: string,
  change: Partial<
    Pick<ProcessLaunchRefDraft, 'ref' | 'patch' | 'patchNote' | 'patchLabel' | 'patchTools'>
  >,
): ProcessLaunchRefDraft[] {
  return refs.map((row) => {
    if (row.repo.key !== repoKey) return row
    const next = { ...row, ...change }
    if (change.patchNote) {
      delete next.patchTools
      return { ...next, patch: '' }
    }
    if (change.patchTools) {
      delete next.patchNote
      delete next.patchLabel
      return { ...next, patch: '' }
    }
    if (change.patch === '') {
      delete next.patchNote
      delete next.patchLabel
      delete next.patchTools
    }
    return next
  })
}

/** Where a repo's patch is picked from: a tools file once one is, else a note. Pure. */
export function processLaunchPatchSource(row: ProcessLaunchRefDraft): ProcessLaunchPatchSource {
  return row.patchTools ? 'tools' : 'note'
}

/** Whether a repo's patch can be picked from a tools file: there are tools, or it already is one. Pure. */
export function processLaunchPatchFromTools(
  row: ProcessLaunchRefDraft,
  roots: readonly ToolsTreeRoot[],
): boolean {
  return roots.length > 0 || row.patchTools !== undefined
}

function patchOf(
  row: ProcessLaunchRefDraft | undefined,
): Pick<ProcessLaunchRefDraft, 'patch' | 'patchNote' | 'patchLabel' | 'patchTools'> {
  return {
    patch: row?.patch ?? '',
    ...(row?.patchNote ? { patchNote: row.patchNote } : {}),
    ...(row?.patchLabel ? { patchLabel: row.patchLabel } : {}),
    ...(row?.patchTools ? { patchTools: row.patchTools } : {}),
  }
}

/** Whether a refs value is the one ref standing for every repo. Pure. */
export function isProcessLaunchOneRef(
  refs: readonly ProcessLaunchRefDraft[],
  repos: ProcessLaunchRepos,
): boolean {
  return repos.one !== undefined && refs.length === 1 && refs[0]!.repo.key === repos.one.key
}

/** A refs value switched between one ref and a ref per repo, keeping the first ref typed. Pure. */
export function toggleProcessLaunchOneRef(
  refs: readonly ProcessLaunchRefDraft[],
  repos: ProcessLaunchRepos,
): ProcessLaunchRefDraft[] {
  if (!repos.one) return [...refs]
  const first = refs[0]
  if (isProcessLaunchOneRef(refs, repos)) {
    return repos.repos.map((repo, at) => ({
      repo,
      ref: at === 0 ? (first?.ref ?? '') : '',
      ...patchOf(at === 0 ? first : undefined),
    }))
  }
  return [{ repo: repos.one, ref: first?.ref ?? '', ...patchOf(first) }]
}

/**
 * What of a form shows, as it is filled: an item required only while an input
 * beside it holds a value shows only then, and as required; anything else
 * shows as it is declared. `values` are the inputs beside them, as the form
 * holds them. Pure.
 */
export function processLaunchShown<T extends ProcessInput | ProcessInputField>(
  items: readonly T[],
  values: Readonly<Record<string, ProcessLaunchValueDraft>>,
): T[] {
  return items.flatMap((item) => {
    const when = item.requiredWhen
    if (!when) return [item]
    const holds = processInputConditionHolds(when, items, values)
    if (holds === undefined) return [item]
    return holds ? [{ ...item, required: true }] : []
  })
}

const shownNames = (
  items: readonly (ProcessInput | ProcessInputField)[],
  values: Readonly<Record<string, ProcessLaunchValueDraft>>,
): Set<string> => new Set(processLaunchShown(items, values).map((item) => item.name))

function numberOf(text: string): number | string {
  const value = Number(text)
  return text.trim() !== '' && Number.isFinite(value) ? value : text
}

function refsValue(rows: readonly ProcessLaunchRefDraft[]) {
  return rows
    .filter((row) => row.ref.trim() !== '')
    .map((row) => ({
      ...(row.repo.role ? { role: row.repo.role } : {}),
      ...(row.repo.project ? { project: row.repo.project } : {}),
      ref: row.ref.trim(),
      ...(row.patchNote
        ? { patchNote: row.patchNote }
        : row.patchTools
          ? { patchTools: row.patchTools }
          : row.patch
            ? { patch: row.patch }
            : {}),
    }))
}

function fieldValue(
  kind: ProcessInputField['kind'],
  held: ProcessLaunchFieldDraft | undefined,
): unknown {
  if (kind === 'tools-file') return asToolsFileRef(held) ?? ''
  if (held === undefined) return refsValue([])
  if (typeof held !== 'string') return Array.isArray(held) ? refsValue(held) : ''
  return kind === 'number' ? numberOf(held) : held
}

const isLeftOut = (value: unknown): boolean =>
  value === '' || (Array.isArray(value) && value.length === 0)

/** A variant's label as sent: its own, else "Variant N" by where it sits. Pure. */
function variantLabel(variant: ProcessLaunchVariantDraft, at: number): string {
  return variant.label.trim() || PROCESS_LAUNCH_COPY.unnamedVariant(at + 1)
}

function variantValue(input: ProcessInput, variant: ProcessLaunchVariantDraft, at: number) {
  const fields = input.fields ?? []
  const label = variantLabel(variant, at)
  const shown = shownNames(fields, variant.values)
  const entries = fields.flatMap((field) => {
    if (!shown.has(field.name)) return []
    const value = fieldValue(field.kind, variant.values[field.name])
    return isLeftOut(value) ? [] : [[field.name, value] as const]
  })
  return {
    id:
      variant.id ??
      (processLaunchVariantId(label) ||
        processLaunchVariantId(PROCESS_LAUNCH_COPY.unnamedVariant(at + 1))),
    label,
    ...(entries.length > 0 ? { values: Object.fromEntries(entries) } : {}),
  }
}

/**
 * What a form sends, by input name: what is left out or does not show is not
 * sent, a choice is sent as picked, numbers are numbers once they can be, and
 * a repo with no ref is no entry. Pure.
 */
export function processLaunchInputValues(
  inputs: readonly ProcessInput[],
  draft: ProcessLaunchDraft,
): ProcessLaunchInputValues {
  const shown = shownNames(inputs, draft.values)
  const entries = inputs.flatMap((input) => {
    if (!shown.has(input.name)) return []
    const value =
      input.kind === 'variants'
        ? processLaunchVariants(draft, input.name).map((v, at) => variantValue(input, v, at))
        : fieldValue(input.kind, draft.values[input.name] as ProcessLaunchFieldDraft | undefined)
    return isLeftOut(value) ? [] : [[input.name, value] as const]
  })
  return Object.fromEntries(entries) as ProcessLaunchInputValues
}

function problemOf(
  inputs: readonly ProcessInput[],
  values: Readonly<Record<string, unknown>>,
): string | undefined {
  return processInputsProblem(inputs, { [PROCESS_INPUT_VALUES_KEY]: values })
}

/** An item with the one beside it its requirement names, so it is checked as the form has it. */
function withItsCondition<T extends ProcessInput | ProcessInputField>(
  item: T,
  items: readonly T[],
): T[] {
  const when = item.requiredWhen
  const other = when ? items.find((one) => one.name === when.input && one !== item) : undefined
  return other ? [item, other] : [item]
}

function valuesOf(
  items: readonly (ProcessInput | ProcessInputField)[],
  values: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return Object.fromEntries(
    items.flatMap((item) => (item.name in values ? [[item.name, values[item.name]]] : [])),
  )
}

function variantProblem(
  input: ProcessInput,
  draft: ProcessLaunchDraft,
  message: string,
): ProcessLaunchProblem {
  const variants = processLaunchVariants(draft, input.name)
  const sent = variants.map((variant, at) => variantValue(input, variant, at))
  const at = sent.findIndex(
    (_, end) => problemOf([input], { [input.name]: sent.slice(0, end + 1) }) !== undefined,
  )
  if (at < 0) return { message, fieldKey: input.name }
  const variant = variants[at]!
  const named = {
    message,
    fieldKey: `${input.name}.${variant.key}.label`,
    variantKey: variant.key,
  }
  const alone = sent[at]!
  const filled: Record<string, unknown> = alone.values ?? {}
  const fields = input.fields ?? []
  const field = fields.find((one) => {
    const checked = withItsCondition(one, fields)
    return (
      problemOf([{ ...input, fields: checked }], {
        [input.name]: [{ ...alone, values: valuesOf(checked, filled) }],
      }) === message
    )
  })
  return field ? { ...named, fieldKey: `${input.name}.${variant.key}.${field.name}` } : named
}

/**
 * A launch's refusal in the person's words: a variant is known to them by its
 * label, never by the id the form makes from it. Anything else as it is. Pure.
 */
export function processLaunchPlainProblem(
  inputs: readonly ProcessInput[],
  draft: ProcessLaunchDraft,
  message: string,
): string {
  for (const input of inputs) {
    if (input.kind !== 'variants') continue
    const seen = new Set<string>()
    for (const [at, variant] of processLaunchVariants(draft, input.name).entries()) {
      if (message === PROCESS_INPUT_VARIANT_NOT_RECORD(input.label, at + 1)) {
        return PROCESS_LAUNCH_COPY.variantNeedsLabel(input.label, at + 1)
      }
      const { id, label } = variantValue(input, variant, at)
      if (seen.has(id) && message === PROCESS_INPUT_VARIANT_DUPLICATE(input.label, id)) {
        return PROCESS_LAUNCH_COPY.variantTwice(input.label, label)
      }
      seen.add(id)
    }
  }
  return message
}

/**
 * The first thing wrong with a form, in the words a launch refuses it with, and
 * the field that holds it. `undefined` when it would start. Pure.
 */
export function processLaunchProblem(
  inputs: readonly ProcessInput[],
  draft: ProcessLaunchDraft,
): ProcessLaunchProblem | undefined {
  const values = processLaunchInputValues(inputs, draft)
  const refused = problemOf(inputs, values)
  if (!refused) return undefined
  const found = firstProblem(inputs, draft, values, refused)
  return { ...found, message: processLaunchPlainProblem(inputs, draft, refused) }
}

function firstProblem(
  inputs: readonly ProcessInput[],
  draft: ProcessLaunchDraft,
  values: Readonly<Record<string, unknown>>,
  message: string,
): ProcessLaunchProblem {
  const input = inputs.find((one) => {
    const checked = withItsCondition(one, inputs)
    return problemOf(checked, valuesOf(checked, values)) === message
  })
  if (!input) return { message, fieldKey: '' }
  if (input.kind === 'variants' && input.name in values) {
    return variantProblem(input, draft, message)
  }
  return { message, fieldKey: input.name }
}

/** Why an item fails as the form has it, and not for the item beside it that its requirement names. */
function ownProblem<T extends ProcessInput | ProcessInputField>(
  item: T,
  items: readonly T[],
  check: (checked: readonly T[]) => string | undefined,
): string | undefined {
  const checked = withItsCondition(item, items)
  const message = check(checked)
  if (!message || checked.length < 2) return message
  return check([checked[1]!]) === message ? undefined : message
}

const namesOnly = (
  sent: readonly ReturnType<typeof variantValue>[],
): { id: string; label: string }[] => sent.map(({ id, label }) => ({ id, label }))

function variantProblems(input: ProcessInput, draft: ProcessLaunchDraft): ProcessLaunchProblem[] {
  const variants = processLaunchVariants(draft, input.name)
  const sent = variants.map((variant, at) => variantValue(input, variant, at))
  const fields = input.fields ?? []
  const named = (upTo: number) =>
    problemOf([{ ...input, fields: [] }], { [input.name]: namesOnly(sent.slice(0, upTo)) })
  return variants.flatMap((variant, at) => {
    const prefix = `${input.name}.${variant.key}`
    const alone = sent[at]!
    const filled: Record<string, unknown> = alone.values ?? {}
    const naming = named(at) === undefined ? named(at + 1) : undefined
    const own = fields.flatMap((field): ProcessLaunchProblem[] => {
      const message = ownProblem(field, fields, (checked) =>
        problemOf([{ ...input, fields: [...checked] }], {
          [input.name]: [{ ...alone, values: valuesOf(checked, filled) }],
        }),
      )
      return message
        ? [{ message, fieldKey: `${prefix}.${field.name}`, variantKey: variant.key }]
        : []
    })
    const label = naming
      ? [
          {
            message: processLaunchPlainProblem([input], draft, naming),
            fieldKey: `${prefix}.label`,
            variantKey: variant.key,
          },
        ]
      : []
    return [...label, ...own]
  })
}

/**
 * Everything wrong with a form, each in the words a launch refuses it with and
 * by the field that holds it, in the order the form draws them. Pure.
 */
export function processLaunchProblems(
  inputs: readonly ProcessInput[],
  draft: ProcessLaunchDraft,
): ProcessLaunchProblem[] {
  const values = processLaunchInputValues(inputs, draft)
  return inputs.flatMap((input): ProcessLaunchProblem[] => {
    if (input.kind === 'variants' && input.name in values) return variantProblems(input, draft)
    const message = ownProblem(input, inputs, (checked) =>
      problemOf(checked, valuesOf(checked, values)),
    )
    return message ? [{ message, fieldKey: input.name }] : []
  })
}

/** A form with a field the person edited and left: its problem shows from now on. Pure. */
export function leaveProcessLaunchField(
  draft: ProcessLaunchDraft,
  fieldKey: string,
): ProcessLaunchDraft {
  const left = draft.left ?? []
  return left.includes(fieldKey) ? draft : { ...draft, left: [...left, fieldKey] }
}

/** A form whose Start run was pressed while something was wrong: every problem shows. Pure. */
export function pressProcessLaunch(draft: ProcessLaunchDraft): ProcessLaunchDraft {
  return draft.pressed ? draft : { ...draft, pressed: true }
}

/** Where one repo's row of a refs field is named in what the person left. Pure. */
export function processLaunchRefRowKey(fieldKey: string, row: ProcessLaunchRefDraft): string {
  return `${fieldKey}${PROCESS_LAUNCH_ROW_MARK}${row.repo.key}`
}

/**
 * The problems a card shows in red: every one once Start run was pressed,
 * else only those of fields the person edited and left. Pure.
 */
export function processLaunchMarked(
  problems: readonly ProcessLaunchProblem[],
  draft: ProcessLaunchDraft,
): ProcessLaunchProblem[] {
  if (draft.pressed) return [...problems]
  const left = draft.left ?? []
  return problems.filter(
    ({ fieldKey }) =>
      fieldKey !== '' &&
      left.some(
        (key) => key === fieldKey || key.startsWith(`${fieldKey}${PROCESS_LAUNCH_ROW_MARK}`),
      ),
  )
}

/** Whether a field is drawn in red. Pure. */
export function processLaunchFieldMarked(
  marked: readonly ProcessLaunchProblem[],
  fieldKey: string,
): boolean {
  return marked.some((problem) => problem.fieldKey === fieldKey)
}

/**
 * Whether one repo's ref is drawn in red: its field shows a problem, its ref
 * is empty, and Start run was pressed or this ref was edited and left. Pure.
 */
export function processLaunchRefMarked(
  marked: readonly ProcessLaunchProblem[],
  draft: ProcessLaunchDraft,
  fieldKey: string,
  row: ProcessLaunchRefDraft,
): boolean {
  if (row.ref.trim() !== '' || !processLaunchFieldMarked(marked, fieldKey)) return false
  return (
    draft.pressed === true || (draft.left ?? []).includes(processLaunchRefRowKey(fieldKey, row))
  )
}

/** How the card says the form's first problem: quietly, until Start run is pressed. Pure. */
export function processLaunchProblemTone(draft: ProcessLaunchDraft): ProcessLaunchProblemTone {
  return draft.pressed ? 'error' : 'hint'
}

/** A ref as a chip shows it: a commit by its first characters, anything else whole. Pure. */
export function processLaunchShortRef(ref: string): string {
  return /^[0-9a-f]{12,}$/i.test(ref) ? ref.slice(0, PROCESS_LAUNCH_SHORT_REF) : ref
}

function patchChip(
  row: ProcessLaunchRefDraft,
  notes: readonly ProcessLaunchNoteName[],
  roots: readonly ToolsTreeRoot[],
): ProcessLaunchVariantChip[] {
  const key = `patch:${row.repo.key}`
  const file = patchToolsChipOf(row, roots)
  if (file) return [{ key, kind: 'tools', file }]
  if (!row.patch && !row.patchNote) return []
  const text =
    row.patchLabel ??
    notes.find((note) => note.id === row.patchNote)?.label ??
    PROCESS_LAUNCH_COPY.patchWritten
  return [{ key, kind: 'patch', text }]
}

function variantChips(
  variant: ProcessLaunchVariantDraft,
  notes: readonly ProcessLaunchNoteName[],
  roots: readonly ToolsTreeRoot[],
): ProcessLaunchVariantChip[] {
  return Object.entries(variant.values).flatMap(([name, value]) => {
    if (typeof value === 'string') return []
    const file = asToolsFileRef(value)
    if (file) return [{ key: `file:${name}`, kind: 'file' as const, text: file.path }]
    if (!Array.isArray(value)) return []
    return (value as readonly ProcessLaunchRefDraft[]).flatMap(
      (row): ProcessLaunchVariantChip[] => [
        ...(row.ref.trim()
          ? [
              {
                key: `ref:${row.repo.key}`,
                kind: 'ref' as const,
                text: processLaunchShortRef(row.ref.trim()),
              },
            ]
          : []),
        ...patchChip(row, notes, roots),
      ],
    )
  })
}

/**
 * Each variant folded to one line: its name, and the refs and patches it is
 * made of, a patch in a note by the note's name from `notes`, a patch in a
 * tools file by its owner's name from `roots`. Pure.
 */
export function processLaunchVariantRows(
  variants: readonly ProcessLaunchVariantDraft[],
  marked: readonly ProcessLaunchProblem[],
  notes: readonly ProcessLaunchNoteName[] = [],
  roots: readonly ToolsTreeRoot[] = [],
): ProcessLaunchVariantRow[] {
  return variants.map((variant, at) => {
    const name = variant.label.trim()
    return {
      key: variant.key,
      name: name || PROCESS_LAUNCH_COPY.unnamedVariant(at + 1),
      unnamed: name === '',
      chips: variantChips(variant, notes, roots),
      bad: marked.some((problem) => problem.variantKey === variant.key),
    }
  })
}

/**
 * The form's inputs as it draws them: each choice first, as it decides what
 * else shows, then the short ones side by side, then each long one. Pure.
 */
export function processLaunchLayout(inputs: readonly ProcessInput[]): ProcessLaunchLayout {
  const rank = (input: ProcessInput) => (input.kind === 'text' ? 0 : input.kind === 'refs' ? 1 : 2)
  const rest = inputs.filter((input) => input.kind !== 'choice')
  return {
    choices: inputs.filter((input) => input.kind === 'choice'),
    short: rest.filter((input) => PROCESS_LAUNCH_SHORT_KINDS.includes(input.kind)),
    long: rest
      .filter((input) => !PROCESS_LAUNCH_SHORT_KINDS.includes(input.kind))
      .sort((a, b) => rank(a) - rank(b)),
  }
}

function gapOf(
  inputs: readonly ProcessInput[],
  draft: ProcessLaunchDraft,
  fieldKey: string,
): ProcessLaunchGap | undefined {
  const input = inputs.find((one) => fieldKey === one.name || fieldKey.startsWith(`${one.name}.`))
  if (!input) return undefined
  const rest = fieldKey.slice(input.name.length + 1)
  if (input.kind !== 'variants') {
    if (rest) return undefined
    const value = fieldValue(input.kind, draft.values[input.name] as ProcessLaunchFieldDraft)
    return isLeftOut(value) ? { fieldKey, name: input.label } : undefined
  }
  const variants = processLaunchVariants(draft, input.name)
  if (!rest) return variants.length === 0 ? { fieldKey, name: input.label } : undefined
  const cut = rest.indexOf('.')
  const variantKey = rest.slice(0, cut)
  const at = variants.findIndex((variant) => variant.key === variantKey)
  const field = (input.fields ?? []).find((one) => one.name === rest.slice(cut + 1))
  if (cut < 0 || at < 0 || !field) return undefined
  if (!isLeftOut(fieldValue(field.kind, variants[at]!.values[field.name]))) return undefined
  const name =
    variants.length > 1
      ? PROCESS_LAUNCH_COPY.gapInVariant(variantLabel(variants[at]!, at), field.label)
      : field.label
  return { fieldKey, variantKey, name }
}

/**
 * The fields a form still needs, each once, by the name the card gives it, in
 * the order the form draws them: a problem of a field that holds something,
 * such as a number that is not one, is no gap. A field of a variant is named
 * with its variant once there is more than one. Pure.
 */
export function processLaunchGaps(
  inputs: readonly ProcessInput[],
  draft: ProcessLaunchDraft,
  problems: readonly ProcessLaunchProblem[],
): ProcessLaunchGap[] {
  const { choices, short, long } = processLaunchLayout(processLaunchShown(inputs, draft.values))
  const order = [...choices, ...short, ...long].map((input) => input.name)
  const rank = (gap: ProcessLaunchGap) =>
    order.findIndex((name) => gap.fieldKey === name || gap.fieldKey.startsWith(`${name}.`))
  const seen = new Set<string>()
  return problems
    .flatMap((problem) => {
      if (seen.has(problem.fieldKey)) return []
      seen.add(problem.fieldKey)
      const gap = gapOf(inputs, draft, problem.fieldKey)
      return gap ? [gap] : []
    })
    .sort((a, b) => rank(a) - rank(b))
}

/** The card's line for the fields a form still needs. Pure. */
export function processLaunchGapsLine(gaps: readonly ProcessLaunchGap[]): string {
  return `${PROCESS_LAUNCH_COPY.stillNeeded} ${gaps.map((gap) => gap.name).join(', ')}`
}

/** The label of a repo's patch field. Pure. */
export function processLaunchPatchLabel(repo: ProcessLaunchRepo, rows: number): string {
  if (rows < 2) return PROCESS_LAUNCH_COPY.patch
  return PROCESS_LAUNCH_COPY.patchOf(repo.label.replace(/ ref$/, ''))
}

/** The words of the switch from one ref to a ref per repo, or back. Pure. */
export function processLaunchRefToggleLabel(
  refs: readonly ProcessLaunchRefDraft[],
  repos: ProcessLaunchRepos,
): string | undefined {
  if (!repos.one) return undefined
  if (!isProcessLaunchOneRef(refs, repos)) return PROCESS_LAUNCH_COPY.oneRef
  return PROCESS_LAUNCH_COPY.splitRefs(repos.repos.map((repo) => repo.role ?? repo.label))
}
