import { useEffect, useRef, useState, type ReactNode } from 'react'

import {
  PROCESS_LAUNCH_COPY,
  PROCESS_LAUNCH_PATCH_SOURCES,
  addProcessLaunchVariant,
  isProcessLaunchOneRef,
  leaveProcessLaunchField,
  processLaunchFieldMarked,
  processLaunchLayout,
  processLaunchPatchFromTools,
  processLaunchPatchLabel,
  processLaunchPatchSource,
  processLaunchRefMarked,
  processLaunchRefRowKey,
  processLaunchRefToggleLabel,
  processLaunchShown,
  processLaunchVariantRows,
  processLaunchVariants,
  removeProcessLaunchVariant,
  setProcessLaunchRef,
  setProcessLaunchValue,
  setProcessLaunchVariantField,
  setProcessLaunchVariantLabel,
  toggleProcessLaunchOneRef,
  type ProcessLaunchDraft,
  type ProcessLaunchFieldDraft,
  type ProcessLaunchFocus,
  type ProcessLaunchNoteName,
  type ProcessLaunchPatchSource,
  type ProcessLaunchProblem,
  type ProcessLaunchRefDraft,
  type ProcessLaunchRepos,
  type ProcessLaunchVariantDraft,
  type ProcessPickChoice,
  type ToolsTreeRoot,
  asToolsFileRef,
} from '../../../headless'
import type { ProcessInput, ProcessInputField } from 'thefactory-tools/types'
import { IconChevron, IconClose, IconDocument, IconPlus } from '../../icons'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import { Textarea } from '../../primitives/Textarea'
import RefChip from '../chips/RefChip'
import ToolsFileChip from '../chips/ToolsFileChip'
import ToolsFilePicker from '../files/ToolsFilePicker'
import ProcessLaunchRefField from './ProcessLaunchRefField'

/** A note the form can pick. */
export type ProcessLaunchNote = ProcessLaunchNoteName

export type ProcessLaunchFieldsProps = {
  inputs: readonly ProcessInput[]
  draft: ProcessLaunchDraft
  repos: ProcessLaunchRepos
  /** The problems drawn in red: of fields edited and left, or all once Start run was pressed. */
  marked: readonly ProcessLaunchProblem[]
  notes: readonly ProcessLaunchNote[]
  busy: boolean
  onChange: (next: ProcessLaunchDraft) => void
  /** The processes an input that names a process can pick, by input name. */
  processChoices?: Readonly<Record<string, readonly ProcessPickChoice[]>>
  /** The tools a tools file input picks from: the project's, then its group's. */
  toolsRoots?: readonly ToolsTreeRoot[]
  /** A field to bring into view and focus, opening the variant it is in. */
  focus?: ProcessLaunchFocus
}

const LABEL = 'text-[12.5px] font-medium text-(--text-secondary)'
const NONE = '__none__'
/** A picked value on one line, from the left, cut with an ellipsis. */
const ONE_LINE_VALUE = 'min-w-0 flex-1 overflow-hidden text-left [&>span]:block [&>span]:truncate'

function FieldLabel({
  text,
  optional,
  oneLine,
}: {
  text: string
  optional?: boolean
  oneLine?: boolean
}) {
  return (
    <span className={`${LABEL} ${oneLine ? 'min-w-0 truncate' : ''}`}>
      {text}
      {optional ? (
        <small className="ml-1 font-normal text-(--text-muted)">
          {PROCESS_LAUNCH_COPY.optional}
        </small>
      ) : null}
    </span>
  )
}

/** Where a field sits, so the card can bring it into view and focus it. */
function Spot({ at, children }: { at: string; children: ReactNode }) {
  return (
    <div data-launch-field={at} className="flex min-w-0 flex-col">
      {children}
    </div>
  )
}

/** Brings a field into view and focuses it: its first empty box, else its first control. */
function focusSpot(root: HTMLElement | null, fieldKey: string): boolean {
  const spot = [...(root?.querySelectorAll<HTMLElement>('[data-launch-field]') ?? [])].find(
    (el) => el.dataset.launchField === fieldKey,
  )
  if (!spot) return false
  spot.scrollIntoView({ block: 'center' })
  const controls = [...spot.querySelectorAll<HTMLElement>('input, textarea, button')].filter(
    (el) => !el.hasAttribute('disabled'),
  )
  const empty = controls.find(
    (el) => (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && !el.value,
  )
  ;(empty ?? controls[0])?.focus({ preventScroll: true })
  return true
}

/** How many frames a focus waits for a variant it opened to draw its field. */
const FOCUS_FRAMES = 10

function NoteField({
  label,
  value,
  notes,
  optional,
  bad,
  busy,
  onPick,
  labelBelow,
}: {
  label: string
  value: string
  notes: readonly ProcessLaunchNote[]
  optional?: boolean
  bad: boolean
  busy: boolean
  onPick: (noteId: string) => void
  /** On its own line under the label, such as a switch of where the value comes from. */
  labelBelow?: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <FieldLabel text={label} oneLine {...(optional ? { optional } : {})} />
      {labelBelow}
      <Select
        value={value || NONE}
        onValueChange={(v) => onPick(v === NONE ? '' : v)}
        disabled={busy}
      >
        <SelectTrigger
          aria-label={label}
          aria-invalid={bad || undefined}
          className={`w-full min-w-0 ${bad ? 'border-red-400' : ''}`}
        >
          <span className={ONE_LINE_VALUE}>
            <SelectValue placeholder={PROCESS_LAUNCH_COPY.chooseNote} />
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>
            {optional ? PROCESS_LAUNCH_COPY.patchNone : PROCESS_LAUNCH_COPY.chooseNote}
          </SelectItem>
          {notes.map((note) => (
            <SelectItem key={note.id} value={note.id}>
              <span className="flex min-w-0 items-center gap-1.5">
                <IconDocument className="size-3 shrink-0" />
                <span className="truncate">{note.label}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function ProcessPickField({
  label,
  value,
  choices,
  optional,
  bad,
  busy,
  onPick,
}: {
  label: string
  value: string
  choices: readonly ProcessPickChoice[]
  optional?: boolean
  bad: boolean
  busy: boolean
  onPick: (processId: string) => void
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <FieldLabel text={label} {...(optional ? { optional } : {})} />
      <Select
        value={value || NONE}
        onValueChange={(v) => onPick(v === NONE ? '' : v)}
        disabled={busy}
      >
        <SelectTrigger
          aria-label={label}
          aria-invalid={bad || undefined}
          className={`w-full min-w-0 ${bad ? 'border-red-400' : ''}`}
        >
          <span className={ONE_LINE_VALUE}>
            <SelectValue placeholder={PROCESS_LAUNCH_COPY.chooseProcess} />
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{PROCESS_LAUNCH_COPY.chooseProcess}</SelectItem>
          {choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function ChoiceField({
  field,
  value,
  busy,
  onPick,
}: {
  field: Pick<ProcessInputField, 'label' | 'options' | 'default'>
  value: string
  busy: boolean
  onPick: (value: string) => void
}) {
  const options = field.options ?? []
  const picked = value || (field.default ?? '')
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <FieldLabel text={field.label} />
      <div className="hidden @lg:block">
        <SegmentedControl
          size="sm"
          className="w-fit"
          ariaLabel={field.label}
          options={options}
          value={picked}
          onChange={(next) => {
            if (!busy) onPick(next)
          }}
        />
      </div>
      <div className="@lg:hidden">
        <Select value={picked} onValueChange={onPick} disabled={busy}>
          <SelectTrigger aria-label={field.label} className="w-full min-w-0">
            <span className={ONE_LINE_VALUE}>
              <SelectValue />
            </span>
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

function TextField({
  label,
  value,
  bad,
  busy,
  mode,
  placeholder,
  onChange,
  onLeave,
}: {
  label: string
  value: string
  bad: boolean
  busy: boolean
  mode?: 'numeric'
  placeholder?: string
  onChange: (value: string) => void
  /** Left after it was edited. */
  onLeave: () => void
}) {
  const [edited, setEdited] = useState(false)
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <FieldLabel text={label} />
      <Input
        value={value}
        invalid={bad}
        disabled={busy}
        aria-label={label}
        {...(mode ? { inputMode: mode } : {})}
        {...(placeholder ? { placeholder } : {})}
        onChange={(e) => {
          setEdited(true)
          onChange(e.target.value)
        }}
        onBlur={() => {
          if (edited) onLeave()
        }}
      />
    </label>
  )
}

type PatchChange = Parameters<typeof setProcessLaunchRef>[2]

/** A repo's patch: a note, or a tools file once there are tools, switched over the field. */
function PatchField({
  label,
  row,
  notes,
  roots,
  busy,
  onChange,
}: {
  label: string
  row: ProcessLaunchRefDraft
  notes: readonly ProcessLaunchNote[]
  roots: readonly ToolsTreeRoot[]
  busy: boolean
  onChange: (change: PatchChange) => void
}) {
  const [source, setSource] = useState<ProcessLaunchPatchSource>(() =>
    processLaunchPatchSource(row),
  )
  const below = processLaunchPatchFromTools(row, roots) ? (
    <SegmentedControl
      size="sm"
      className="w-fit whitespace-nowrap"
      ariaLabel={PROCESS_LAUNCH_COPY.patchSource}
      options={[...PROCESS_LAUNCH_PATCH_SOURCES]}
      value={source}
      onChange={(next) => {
        if (busy || next === source) return
        setSource(next as ProcessLaunchPatchSource)
        if (row.patch || row.patchNote || row.patchTools) onChange({ patch: '' })
      }}
    />
  ) : null
  if (source === 'tools') {
    return (
      <ToolsFilePicker
        label={label}
        value={row.patchTools}
        roots={roots}
        optional
        busy={busy}
        labelBelow={below}
        onPick={(ref) => onChange(ref ? { patchTools: ref } : { patch: '' })}
      />
    )
  }
  return (
    <NoteField
      label={label}
      value={row.patchNote ?? ''}
      notes={notes}
      optional
      bad={false}
      busy={busy}
      labelBelow={below}
      onPick={(noteId) => {
        if (!noteId) return onChange({ patch: '' })
        const name = notes.find((n) => n.id === noteId)?.label
        onChange({ patchNote: noteId, ...(name ? { patchLabel: name } : {}) })
      }}
    />
  )
}

/** Two columns once the card is wide enough for both, else one field per row. */
const PAIRS = 'grid grid-cols-1 gap-2 @lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]'

function RefRows({
  rows,
  fieldKey,
  props,
  onChange,
  onLeave,
}: {
  rows: readonly ProcessLaunchRefDraft[]
  fieldKey: string
  props: ProcessLaunchFieldsProps
  onChange: (rows: readonly ProcessLaunchRefDraft[]) => void
  onLeave: (rowKey: string) => void
}) {
  const { repos, notes, marked, draft, busy } = props
  const roots = props.toolsRoots ?? []
  const toggle = processLaunchRefToggleLabel(rows, repos)
  const one = isProcessLaunchOneRef(rows, repos)
  return (
    <div className="flex flex-col gap-2">
      <div className={PAIRS}>
        {rows.map((row) => (
          <ProcessLaunchRefField
            key={row.repo.key}
            label={one ? PROCESS_LAUNCH_COPY.ref : row.repo.label}
            value={row.ref}
            project={row.repo.gitProject}
            bad={processLaunchRefMarked(marked, draft, fieldKey, row)}
            busy={busy}
            placeholder={PROCESS_LAUNCH_COPY.refPlaceholder}
            onChange={(ref) => onChange(setProcessLaunchRef(rows, row.repo.key, { ref }))}
            onLeave={() => onLeave(processLaunchRefRowKey(fieldKey, row))}
          />
        ))}
      </div>
      {toggle ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onChange(toggleProcessLaunchOneRef(rows, repos))}
          className="self-start text-[12px] text-(--accent-primary) hover:underline"
        >
          {toggle}
        </button>
      ) : null}
      <div className={PAIRS}>
        {rows.map((row) => (
          <PatchField
            key={row.repo.key}
            label={processLaunchPatchLabel(row.repo, rows.length)}
            row={row}
            notes={notes}
            roots={roots}
            busy={busy}
            onChange={(change) => onChange(setProcessLaunchRef(rows, row.repo.key, change))}
          />
        ))}
      </div>
    </div>
  )
}

/** Changes a field's value, and once it is left after an edit marks it left: both in one draft. */
type SetField = (value: ProcessLaunchFieldDraft, left?: boolean) => void

function InputField({
  field,
  value,
  fieldKey,
  props,
  onChange,
}: {
  field: Pick<ProcessInputField, 'kind' | 'label' | 'required' | 'options' | 'default'>
  value: ProcessLaunchFieldDraft | undefined
  fieldKey: string
  props: ProcessLaunchFieldsProps
  onChange: SetField
}) {
  const { marked, busy, notes } = props
  const bad = processLaunchFieldMarked(marked, fieldKey)
  const leave = (key = fieldKey) => props.onChange(leaveProcessLaunchField(props.draft, key))
  if (field.kind === 'refs') {
    return (
      <RefRows
        rows={Array.isArray(value) ? (value as readonly ProcessLaunchRefDraft[]) : []}
        fieldKey={fieldKey}
        props={props}
        onChange={onChange}
        onLeave={leave}
      />
    )
  }
  if (field.kind === 'tools-file') {
    return (
      <ToolsFilePicker
        label={field.label}
        value={asToolsFileRef(value)}
        roots={props.toolsRoots ?? []}
        {...(field.required ? {} : { optional: true })}
        bad={bad}
        busy={busy}
        onPick={(ref) => onChange(ref ?? '', true)}
      />
    )
  }
  const text = typeof value === 'string' ? value : ''
  if (field.kind === 'choice') {
    return <ChoiceField field={field} value={text} busy={busy} onPick={onChange} />
  }
  if (field.kind === 'note-reference') {
    return (
      <NoteField
        label={field.label}
        value={text}
        notes={notes}
        {...(field.required ? {} : { optional: true })}
        bad={bad}
        busy={busy}
        onPick={(note) => onChange(note, true)}
      />
    )
  }
  if (field.kind === 'number') {
    return (
      <TextField
        label={field.label}
        value={text}
        bad={bad}
        busy={busy}
        mode="numeric"
        onChange={onChange}
        onLeave={leave}
      />
    )
  }
  return <LongTextField field={field} text={text} bad={bad} busy={busy} onChange={onChange} />
}

function LongTextField({
  field,
  text,
  bad,
  busy,
  onChange,
}: {
  field: Pick<ProcessInputField, 'label' | 'required'>
  text: string
  bad: boolean
  busy: boolean
  onChange: SetField
}) {
  const [edited, setEdited] = useState(false)
  return (
    <label className="flex flex-col gap-1">
      <FieldLabel text={field.label} {...(field.required ? {} : { optional: true })} />
      <Textarea
        rows={3}
        value={text}
        disabled={busy}
        aria-label={field.label}
        aria-invalid={bad || undefined}
        className={bad ? 'border-red-400' : undefined}
        onChange={(e) => {
          setEdited(true)
          onChange(e.target.value)
        }}
        onBlur={() => {
          if (edited) onChange(text, true)
        }}
      />
    </label>
  )
}

function VariantBody({
  input,
  variant,
  at,
  props,
}: {
  input: ProcessInput
  variant: ProcessLaunchVariantDraft
  at: number
  props: ProcessLaunchFieldsProps
}) {
  const { draft, marked, busy, onChange } = props
  const labelKey = `${input.name}.${variant.key}.label`
  return (
    <div className="flex flex-col gap-2.5 border-t border-(--border-subtle) px-3 py-3">
      <TextField
        label={PROCESS_LAUNCH_COPY.variantLabel}
        value={variant.label}
        bad={processLaunchFieldMarked(marked, labelKey)}
        busy={busy}
        placeholder={PROCESS_LAUNCH_COPY.unnamedVariant(at + 1)}
        onChange={(label) =>
          onChange(setProcessLaunchVariantLabel(draft, input.name, variant.key, label))
        }
        onLeave={() => onChange(leaveProcessLaunchField(draft, labelKey))}
      />
      {processLaunchShown(input.fields ?? [], variant.values).map((field) => {
        const key = `${input.name}.${variant.key}.${field.name}`
        return (
          <Spot key={field.name} at={key}>
            <InputField
              field={field}
              value={variant.values[field.name]}
              fieldKey={key}
              props={props}
              onChange={(value, left) => {
                const next = setProcessLaunchVariantField(
                  draft,
                  input.name,
                  variant.key,
                  field.name,
                  value,
                )
                onChange(left ? leaveProcessLaunchField(next, key) : next)
              }}
            />
          </Spot>
        )
      })}
    </div>
  )
}

function VariantList({ input, props }: { input: ProcessInput; props: ProcessLaunchFieldsProps }) {
  const { draft, repos, marked, busy, onChange } = props
  const variants = processLaunchVariants(draft, input.name)
  const [picked, setPicked] = useState<string | undefined | null>(
    variants.length === 1 && variants[0]!.label === '' ? variants[0]!.key : undefined,
  )
  const open = picked ?? marked.find((problem) => problem.variantKey)?.variantKey
  const rows = processLaunchVariantRows(variants, marked, props.notes, props.toolsRoots ?? [])
  const focus = props.focus
  useEffect(() => {
    if (focus?.variantKey && variants.some((variant) => variant.key === focus.variantKey)) {
      setPicked(focus.variantKey)
    }
    // A focus asked again, by its `seq`, opens its variant again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.seq])
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel text={input.label} />
      <div className="overflow-hidden rounded-lg border border-(--border-default)">
        {rows.map((row, at) => {
          const variant = variants[at]!
          const shown = open === row.key
          return (
            <div
              key={row.key}
              className={`border-b border-(--border-subtle) last:border-b-0 ${
                row.bad ? 'bg-(--status-stuck-soft-bg)' : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-1 pr-2">
                <button
                  type="button"
                  aria-expanded={shown}
                  onClick={() => setPicked(shown ? null : row.key)}
                  className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left"
                >
                  <IconChevron
                    className={`size-3 shrink-0 text-(--text-muted) transition-transform ${shown ? 'rotate-90' : ''}`}
                  />
                  <span
                    className={`shrink-0 text-[13px] font-semibold ${row.unnamed ? 'text-(--text-muted)' : 'text-(--text-primary)'}`}
                  >
                    {row.name}
                  </span>
                  {shown ? null : (
                    <span className="flex min-w-0 flex-wrap items-center gap-1">
                      {row.chips.map((chip) =>
                        chip.kind === 'tools' ? (
                          <ToolsFileChip key={chip.key} file={chip.file} />
                        ) : chip.kind === 'ref' ? (
                          <RefChip key={chip.key} value={chip.text} kind="commit" />
                        ) : (
                          <span
                            key={chip.key}
                            className="inline-flex items-center gap-1 rounded-full border border-(--border-default) px-2 py-px text-[11.5px] text-(--text-secondary)"
                          >
                            <IconDocument className="size-3" />
                            {chip.text}
                          </span>
                        ),
                      )}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={PROCESS_LAUNCH_COPY.removeVariant(at + 1)}
                  onClick={() => onChange(removeProcessLaunchVariant(draft, input.name, row.key))}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover)"
                >
                  <IconClose className="size-3.5" />
                </button>
              </div>
              {shown ? <VariantBody input={input} variant={variant} at={at} props={props} /> : null}
            </div>
          )
        })}
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          const next = addProcessLaunchVariant(draft, input, repos)
          onChange(next)
          setPicked(processLaunchVariants(next, input.name).at(-1)?.key)
        }}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-(--border-strong) px-2.5 py-1 text-[11.5px] text-(--text-muted) hover:border-(--accent-primary) hover:text-(--text-primary)"
      >
        <IconPlus className="size-3" />
        {PROCESS_LAUNCH_COPY.addVariant}
      </button>
    </div>
  )
}

/** One input of the form, whatever its kind. */
function Fill({
  input,
  props,
}: {
  input: ProcessInput
  props: ProcessLaunchFieldsProps
}): ReactNode {
  const { draft, onChange } = props
  if (input.kind === 'variants') return <VariantList input={input} props={props} />
  const value = draft.values[input.name] as ProcessLaunchFieldDraft | undefined
  const choices = props.processChoices?.[input.name]
  if (choices) {
    return (
      <ProcessPickField
        label={input.label}
        value={typeof value === 'string' ? value : ''}
        choices={choices}
        {...(input.required ? {} : { optional: true })}
        bad={processLaunchFieldMarked(props.marked, input.name)}
        busy={props.busy}
        onPick={(next) =>
          onChange(
            leaveProcessLaunchField(setProcessLaunchValue(draft, input.name, next), input.name),
          )
        }
      />
    )
  }
  const field = input as ProcessInput & Pick<ProcessInputField, 'kind'>
  return (
    <InputField
      field={field}
      value={value}
      fieldKey={input.name}
      props={props}
      onChange={(next, left) => {
        const set = setProcessLaunchValue(draft, input.name, next)
        onChange(left ? leaveProcessLaunchField(set, input.name) : set)
      }}
    />
  )
}

/**
 * A process's form, drawn from what it asks for: each choice as a switch, the
 * short inputs side by side once the card is wide enough for two, else one
 * under the other, then each long one, and each variant folded to
 * one line of its refs and patches until it is opened. An input required only
 * by a choice shows only while that choice is picked.
 */
export default function ProcessLaunchFields(props: ProcessLaunchFieldsProps) {
  const root = useRef<HTMLDivElement>(null)
  const { choices, short, long } = processLaunchLayout(
    processLaunchShown(props.inputs, props.draft.values),
  )
  const focus = props.focus
  useEffect(() => {
    if (!focus) return undefined
    let left = FOCUS_FRAMES
    let frame = 0
    const find = () => {
      if (!focusSpot(root.current, focus.fieldKey) && left-- > 0) {
        frame = requestAnimationFrame(find)
      }
    }
    frame = requestAnimationFrame(find)
    return () => cancelAnimationFrame(frame)
    // A focus is asked once per `seq`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.seq])
  const fill = (input: ProcessInput) => (
    <Spot key={input.name} at={input.name}>
      <Fill input={input} props={props} />
    </Spot>
  )
  return (
    <div ref={root} className="@container flex min-w-0 flex-col gap-3">
      {choices.map(fill)}
      {short.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 @lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          {short.map(fill)}
        </div>
      ) : null}
      {long.map(fill)}
    </div>
  )
}
