import { useState, type ReactNode } from 'react'

import {
  PROCESS_LAUNCH_COPY,
  PROCESS_LAUNCH_PATCH_SOURCES,
  addProcessLaunchVariant,
  isProcessLaunchOneRef,
  processLaunchLayout,
  processLaunchPatchFromTools,
  processLaunchPatchLabel,
  processLaunchPatchSource,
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

/** A note the form can pick. */
export type ProcessLaunchNote = ProcessLaunchNoteName

export type ProcessLaunchFieldsProps = {
  inputs: readonly ProcessInput[]
  draft: ProcessLaunchDraft
  repos: ProcessLaunchRepos
  /** The form's first problem. */
  problem: ProcessLaunchProblem | undefined
  /** Mark the field that holds it: once the form was touched, or it came with one. */
  marked: boolean
  notes: readonly ProcessLaunchNote[]
  busy: boolean
  onChange: (next: ProcessLaunchDraft) => void
  /** The processes an input that names a process can pick, by input name. */
  processChoices?: Readonly<Record<string, readonly ProcessPickChoice[]>>
  /** The tools a tools file input picks from: the project's, then its group's. */
  toolsRoots?: readonly ToolsTreeRoot[]
}

const LABEL = 'text-[12.5px] font-medium text-(--text-secondary)'
const NONE = '__none__'

function FieldLabel({ text, optional }: { text: string; optional?: boolean }) {
  return (
    <span className={LABEL}>
      {text}
      {optional ? (
        <small className="ml-1 font-normal text-(--text-muted)">
          {PROCESS_LAUNCH_COPY.optional}
        </small>
      ) : null}
    </span>
  )
}

function NoteField({
  label,
  value,
  notes,
  optional,
  bad,
  busy,
  onPick,
  labelAside,
}: {
  label: string
  value: string
  notes: readonly ProcessLaunchNote[]
  optional?: boolean
  bad: boolean
  busy: boolean
  onPick: (noteId: string) => void
  labelAside?: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <FieldLabel text={label} {...(optional ? { optional } : {})} />
        {labelAside}
      </div>
      <Select
        value={value || NONE}
        onValueChange={(v) => onPick(v === NONE ? '' : v)}
        disabled={busy}
      >
        <SelectTrigger
          aria-label={label}
          aria-invalid={bad || undefined}
          className={`w-full ${bad ? 'border-red-400' : ''}`}
        >
          <SelectValue placeholder={PROCESS_LAUNCH_COPY.chooseNote} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>
            {optional ? PROCESS_LAUNCH_COPY.patchNone : PROCESS_LAUNCH_COPY.chooseNote}
          </SelectItem>
          {notes.map((note) => (
            <SelectItem key={note.id} value={note.id}>
              <span className="inline-flex items-center gap-1.5">
                <IconDocument className="size-3 shrink-0" />
                {note.label}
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
          className={`w-full ${bad ? 'border-red-400' : ''}`}
        >
          <SelectValue placeholder={PROCESS_LAUNCH_COPY.chooseProcess} />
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
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <FieldLabel text={field.label} />
      <SegmentedControl
        size="sm"
        className="w-fit"
        ariaLabel={field.label}
        options={field.options ?? []}
        value={value || (field.default ?? '')}
        onChange={(next) => {
          if (!busy) onPick(next)
        }}
      />
    </div>
  )
}

function TextField({
  label,
  value,
  bad,
  busy,
  mode,
  mono,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  bad: boolean
  busy: boolean
  mode?: 'numeric'
  mono?: boolean
  placeholder?: string
  onChange: (value: string) => void
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <FieldLabel text={label} />
      <Input
        value={value}
        invalid={bad}
        disabled={busy}
        aria-label={label}
        className={mono ? 'font-mono' : undefined}
        {...(mode ? { inputMode: mode } : {})}
        {...(placeholder ? { placeholder } : {})}
        onChange={(e) => onChange(e.target.value)}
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
  const aside = processLaunchPatchFromTools(row, roots) ? (
    <SegmentedControl
      size="sm"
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
        labelAside={aside}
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
      labelAside={aside}
      onPick={(noteId) => {
        if (!noteId) return onChange({ patch: '' })
        const name = notes.find((n) => n.id === noteId)?.label
        onChange({ patchNote: noteId, ...(name ? { patchLabel: name } : {}) })
      }}
    />
  )
}

function RefRows({
  rows,
  repos,
  notes,
  roots,
  fieldKey,
  problem,
  marked,
  busy,
  onChange,
}: {
  rows: readonly ProcessLaunchRefDraft[]
  repos: ProcessLaunchRepos
  notes: readonly ProcessLaunchNote[]
  roots: readonly ToolsTreeRoot[]
  fieldKey: string
  problem: ProcessLaunchProblem | undefined
  marked: boolean
  busy: boolean
  onChange: (rows: readonly ProcessLaunchRefDraft[]) => void
}) {
  const toggle = processLaunchRefToggleLabel(rows, repos)
  const bad = (row: ProcessLaunchRefDraft) =>
    marked && problem?.fieldKey === fieldKey && row.ref.trim() === ''
  const one = isProcessLaunchOneRef(rows, repos)
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2">
        {rows.map((row) => (
          <TextField
            key={row.repo.key}
            label={one ? PROCESS_LAUNCH_COPY.ref : row.repo.label}
            value={row.ref}
            bad={bad(row)}
            busy={busy}
            mono
            placeholder={PROCESS_LAUNCH_COPY.refPlaceholder}
            onChange={(ref) => onChange(setProcessLaunchRef(rows, row.repo.key, { ref }))}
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
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2">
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
  onChange: (value: ProcessLaunchFieldDraft) => void
}) {
  const { problem, marked, busy, notes, repos } = props
  const bad = marked && problem?.fieldKey === fieldKey
  if (field.kind === 'refs') {
    return (
      <RefRows
        rows={Array.isArray(value) ? (value as readonly ProcessLaunchRefDraft[]) : []}
        repos={repos}
        notes={notes}
        roots={props.toolsRoots ?? []}
        fieldKey={fieldKey}
        problem={problem}
        marked={marked}
        busy={busy}
        onChange={onChange}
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
        onPick={(ref) => onChange(ref ?? '')}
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
        onPick={onChange}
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
      />
    )
  }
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
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

function VariantBody({
  input,
  variant,
  props,
}: {
  input: ProcessInput
  variant: ProcessLaunchVariantDraft
  props: ProcessLaunchFieldsProps
}) {
  const { draft, problem, marked, busy, onChange } = props
  const labelKey = `${input.name}.${variant.key}.label`
  return (
    <div className="flex flex-col gap-2.5 border-t border-(--border-subtle) px-3 py-3">
      <TextField
        label={PROCESS_LAUNCH_COPY.variantLabel}
        value={variant.label}
        bad={marked && problem?.fieldKey === labelKey}
        busy={busy}
        placeholder={PROCESS_LAUNCH_COPY.variantLabelHint}
        onChange={(label) =>
          onChange(setProcessLaunchVariantLabel(draft, input.name, variant.key, label))
        }
      />
      {processLaunchShown(input.fields ?? [], variant.values).map((field) => (
        <InputField
          key={field.name}
          field={field}
          value={variant.values[field.name]}
          fieldKey={`${input.name}.${variant.key}.${field.name}`}
          props={props}
          onChange={(value) =>
            onChange(
              setProcessLaunchVariantField(draft, input.name, variant.key, field.name, value),
            )
          }
        />
      ))}
    </div>
  )
}

function VariantList({ input, props }: { input: ProcessInput; props: ProcessLaunchFieldsProps }) {
  const { draft, repos, problem, marked, busy, onChange } = props
  const variants = processLaunchVariants(draft, input.name)
  const [picked, setPicked] = useState<string | undefined | null>(
    variants.length === 1 && variants[0]!.label === '' ? variants[0]!.key : undefined,
  )
  const open = picked ?? (marked ? problem?.variantKey : undefined)
  const rows = processLaunchVariantRows(
    variants,
    marked ? problem : undefined,
    props.notes,
    props.toolsRoots ?? [],
  )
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
              {shown ? <VariantBody input={input} variant={variant} props={props} /> : null}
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
        bad={props.marked && props.problem?.fieldKey === input.name}
        busy={props.busy}
        onPick={(next) => onChange(setProcessLaunchValue(draft, input.name, next))}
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
      onChange={(next) => onChange(setProcessLaunchValue(draft, input.name, next))}
    />
  )
}

/**
 * A process's form, drawn from what it asks for: each choice as a switch, the
 * short inputs side by side, then each long one, and each variant folded to
 * one line of its refs and patches until it is opened. An input required only
 * by a choice shows only while that choice is picked.
 */
export default function ProcessLaunchFields(props: ProcessLaunchFieldsProps) {
  const { choices, short, long } = processLaunchLayout(
    processLaunchShown(props.inputs, props.draft.values),
  )
  return (
    <div className="flex flex-col gap-3">
      {choices.map((input) => (
        <Fill key={input.name} input={input} props={props} />
      ))}
      {short.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
          {short.map((input) => (
            <Fill key={input.name} input={input} props={props} />
          ))}
        </div>
      ) : null}
      {long.map((input) => (
        <Fill key={input.name} input={input} props={props} />
      ))}
    </div>
  )
}
