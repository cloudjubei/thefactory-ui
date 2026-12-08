import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { Pressable, Text, View, type ScrollView, type TextInput } from 'react-native'
import type { ProcessInput, ProcessInputField } from 'thefactory-tools/types'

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
import {
  nativeFontFamilies,
  nativeLightStatus,
  nativeRadii,
  nativeSpace,
} from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronRight, IconClose, IconDocument, IconPlus } from '../../icons'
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
import ProcessLaunchRefField, { type ProcessLaunchRefFieldHandle } from './ProcessLaunchRefField'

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
  /** Push a variant's own screen. Without it a variant opens in place, for a card in a chat. */
  onOpenVariant?: (inputName: string, variantKey: string) => void
  /** The processes an input that names a process can pick, by input name. */
  processChoices?: Readonly<Record<string, readonly ProcessPickChoice[]>>
  /** The tools a tools file input picks from: the project's, then its group's. */
  toolsRoots?: readonly ToolsTreeRoot[]
  /** A field to bring into view and focus, opening the variant it is in. */
  focus?: ProcessLaunchFocus
  /** The scrolling view the form sits in, to bring a field into view. */
  scrollRef?: RefObject<ScrollView | null>
}

const NONE = '__none__'

/** A box of a field the card can focus: the first empty one is focused first. */
type SpotHandle = { readonly empty: boolean; focus: () => void }
/** Where a field sits, and the boxes in it. */
type SpotEntry = { view: View; handles: Map<string, SpotHandle> }

const SpotsContext = createContext<Map<string, SpotEntry> | null>(null)
const SpotContext = createContext<Map<string, SpotHandle> | null>(null)

/** Where a field sits, so the card can bring it into view and focus it. */
function Spot({ at, children }: { at: string; children: ReactNode }) {
  const spots = useContext(SpotsContext)
  const handles = useRef(new Map<string, SpotHandle>()).current
  return (
    <SpotContext.Provider value={handles}>
      <View
        collapsable={false}
        ref={(view) => {
          if (!spots) return
          if (view) spots.set(at, { view, handles })
          else if (spots.get(at)?.handles === handles) spots.delete(at)
        }}
      >
        {children}
      </View>
    </SpotContext.Provider>
  )
}

/** Lets the card focus this box of the field it sits in. */
function useSpotFocus(empty: boolean, focus: () => void) {
  const handles = useContext(SpotContext)
  const id = useId()
  const latest = useRef({ empty, focus })
  latest.current = { empty, focus }
  useEffect(() => {
    if (!handles) return undefined
    handles.set(id, {
      get empty() {
        return latest.current.empty
      },
      focus: () => latest.current.focus(),
    })
    return () => {
      handles.delete(id)
    }
  }, [handles, id])
}

/** Scrolls a field into view in the scrolling view it sits in. */
function scrollToSpot(view: View, scroll: ScrollView | null | undefined) {
  const inner = (
    scroll as { getInnerViewNode?: () => unknown } | null | undefined
  )?.getInnerViewNode?.()
  if (!scroll || !inner) return
  view.measureLayout(
    inner as never,
    (_x, y) => scroll.scrollTo({ y: Math.max(0, y - 24), animated: true }),
    () => {},
  )
}

/** How many times a focus looks again for a variant it opened to draw its field. */
const FOCUS_TRIES = 10
const FOCUS_RETRY_MS = 32

/** A picker drawn in red, as an invalid input is. */
const badBorder = (bad: boolean) =>
  bad ? { style: { borderColor: nativeLightStatus.stuck.bg } } : {}

function FieldLabel({
  text,
  optional,
  oneLine,
}: {
  text: string
  optional?: boolean
  oneLine?: boolean
}) {
  const { theme } = useNativeTheme()
  return (
    <Text
      {...(oneLine ? { numberOfLines: 1 } : {})}
      style={{ fontSize: 12.5, fontWeight: '500', color: theme.text.secondary }}
    >
      {text}
      {optional ? (
        <Text style={{ fontWeight: '400', color: theme.text.muted }}>
          {`  ${PROCESS_LAUNCH_COPY.optional}`}
        </Text>
      ) : null}
    </Text>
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
    <View style={{ gap: 4 }}>
      <FieldLabel text={label} oneLine {...(optional ? { optional } : {})} />
      {labelBelow}
      <Select value={value || NONE} onValueChange={(v) => onPick(v === NONE ? '' : v)}>
        <SelectTrigger accessibilityLabel={label} disabled={busy} {...badBorder(bad)}>
          <SelectValue placeholder={PROCESS_LAUNCH_COPY.chooseNote} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>
            {optional ? PROCESS_LAUNCH_COPY.patchNone : PROCESS_LAUNCH_COPY.chooseNote}
          </SelectItem>
          {notes.map((note) => (
            <SelectItem key={note.id} value={note.id}>
              {note.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </View>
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
    <View style={{ gap: 4 }}>
      <FieldLabel text={label} {...(optional ? { optional } : {})} />
      <Select value={value || NONE} onValueChange={(v) => onPick(v === NONE ? '' : v)}>
        <SelectTrigger accessibilityLabel={label} disabled={busy} {...badBorder(bad)}>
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
    </View>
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
    <View style={{ gap: 4 }}>
      <FieldLabel text={field.label} />
      <SegmentedControl
        size="sm"
        ariaLabel={field.label}
        options={field.options ?? []}
        value={value || (field.default ?? '')}
        onChange={(next) => {
          if (!busy) onPick(next)
        }}
      />
    </View>
  )
}

function TextField({
  label,
  value,
  bad,
  busy,
  numeric,
  mono,
  placeholder,
  onChange,
  onLeave,
}: {
  label: string
  value: string
  bad: boolean
  busy: boolean
  numeric?: boolean
  mono?: boolean
  placeholder?: string
  onChange: (value: string) => void
  /** Left after it was edited. */
  onLeave: () => void
}) {
  const [edited, setEdited] = useState(false)
  const box = useRef<TextInput>(null)
  useSpotFocus(!value, () => box.current?.focus())
  return (
    <View style={{ gap: 4 }}>
      <FieldLabel text={label} />
      <Input
        ref={box}
        value={value}
        invalid={bad}
        disabled={busy}
        accessibilityLabel={label}
        autoCapitalize={mono ? 'none' : 'sentences'}
        {...(numeric ? { keyboardType: 'number-pad' as const } : {})}
        {...(mono ? { style: { fontFamily: nativeFontFamilies.mono } } : {})}
        {...(placeholder ? { placeholder } : {})}
        onChangeText={(next) => {
          setEdited(true)
          onChange(next)
        }}
        onBlur={() => {
          if (edited) onLeave()
        }}
      />
    </View>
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
  const { theme } = useNativeTheme()
  const { repos, notes, marked, draft, busy } = props
  const toggle = processLaunchRefToggleLabel(rows, repos)
  const one = isProcessLaunchOneRef(rows, repos)
  return (
    <View style={{ gap: nativeSpace[3] }}>
      {rows.map((row) => {
        const field = {
          label: one ? PROCESS_LAUNCH_COPY.ref : row.repo.label,
          value: row.ref,
          bad: processLaunchRefMarked(marked, draft, fieldKey, row),
          busy,
          placeholder: PROCESS_LAUNCH_COPY.refPlaceholder,
          onChange: (ref: string) => onChange(setProcessLaunchRef(rows, row.repo.key, { ref })),
          onLeave: () => onLeave(processLaunchRefRowKey(fieldKey, row)),
        }
        return row.repo.gitProject ? (
          <RefPick key={row.repo.key} project={row.repo.gitProject} {...field} />
        ) : (
          <TextField key={row.repo.key} mono {...field} />
        )
      })}
      {toggle ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => onChange(toggleProcessLaunchOneRef(rows, repos))}
        >
          <Text style={{ fontSize: 12, color: theme.accent.primary }}>{toggle}</Text>
        </Pressable>
      ) : null}
      {rows.map((row) => (
        <PatchField
          key={row.repo.key}
          label={processLaunchPatchLabel(row.repo, rows.length)}
          row={row}
          notes={notes}
          roots={props.toolsRoots ?? []}
          busy={busy}
          onChange={(change) => onChange(setProcessLaunchRef(rows, row.repo.key, change))}
        />
      ))}
    </View>
  )
}

/** A ref picked from the repo's branches and commits, focused by opening its sheet. */
function RefPick(props: Omit<Parameters<typeof ProcessLaunchRefField>[0], 'ref'>) {
  const picker = useRef<ProcessLaunchRefFieldHandle>(null)
  useSpotFocus(!props.value, () => picker.current?.open())
  return <ProcessLaunchRefField ref={picker} {...props} />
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
        numeric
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
  const box = useRef<TextInput>(null)
  useSpotFocus(!text, () => box.current?.focus())
  return (
    <View style={{ gap: 4 }}>
      <FieldLabel text={field.label} {...(field.required ? {} : { optional: true })} />
      <Textarea
        ref={box}
        rows={3}
        value={text}
        invalid={bad}
        disabled={busy}
        accessibilityLabel={field.label}
        onChangeText={(next) => {
          setEdited(true)
          onChange(next)
        }}
        onBlur={() => {
          if (edited) onChange(text, true)
        }}
      />
    </View>
  )
}

/** One variant's fields: inside its row in a chat, or on its own pushed screen. */
export function ProcessLaunchVariantForm({
  input,
  variant,
  props,
}: {
  input: ProcessInput
  variant: ProcessLaunchVariantDraft
  props: ProcessLaunchFieldsProps
}) {
  const { draft, marked, busy, onChange } = props
  const labelKey = `${input.name}.${variant.key}.label`
  const at = processLaunchVariants(draft, input.name).findIndex((one) => one.key === variant.key)
  return (
    <View style={{ gap: nativeSpace[3] }}>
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
    </View>
  )
}

function VariantList({ input, props }: { input: ProcessInput; props: ProcessLaunchFieldsProps }) {
  const { theme, status } = useNativeTheme()
  const { draft, repos, marked, busy, onChange, onOpenVariant } = props
  const variants = processLaunchVariants(draft, input.name)
  const [picked, setPicked] = useState<string | undefined | null>(
    !onOpenVariant && variants.length === 1 && variants[0]!.label === ''
      ? variants[0]!.key
      : undefined,
  )
  const open = onOpenVariant
    ? undefined
    : (picked ?? marked.find((problem) => problem.variantKey)?.variantKey)
  const rows = processLaunchVariantRows(variants, marked, props.notes, props.toolsRoots ?? [])
  const focus = props.focus
  useEffect(() => {
    if (onOpenVariant) return
    if (focus?.variantKey && variants.some((variant) => variant.key === focus.variantKey)) {
      setPicked(focus.variantKey)
    }
    // A focus asked again, by its `seq`, opens its variant again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.seq])
  return (
    <View style={{ gap: 6 }}>
      <FieldLabel text={input.label} />
      <View
        style={{
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: theme.border.default,
          borderRadius: nativeRadii[3],
        }}
      >
        {rows.map((row, at) => {
          const shown = open === row.key
          return (
            <View
              key={row.key}
              style={{
                borderTopWidth: at === 0 ? 0 : 1,
                borderTopColor: theme.border.subtle,
                ...(row.bad ? { backgroundColor: status.stuck.softBg } : {}),
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: shown }}
                  onPress={() =>
                    onOpenVariant
                      ? onOpenVariant(input.name, row.key)
                      : setPicked(shown ? null : row.key)
                  }
                  style={{ flex: 1, gap: 6, paddingHorizontal: 12, paddingVertical: 10 }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        flex: 1,
                        fontSize: 13.5,
                        fontWeight: '600',
                        color: row.unnamed ? theme.text.muted : theme.text.primary,
                      }}
                    >
                      {row.name}
                    </Text>
                    <IconChevronRight size={14} color={theme.text.muted} />
                  </View>
                  {shown ? null : row.chips.length > 0 ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                      {row.chips.map((chip) =>
                        chip.kind === 'tools' ? (
                          <ToolsFileChip key={chip.key} file={chip.file} />
                        ) : chip.kind === 'ref' ? (
                          <RefChip key={chip.key} value={chip.text} kind="commit" />
                        ) : (
                          <View
                            key={chip.key}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 4,
                              paddingHorizontal: 8,
                              paddingVertical: 1,
                              borderRadius: 999,
                              borderWidth: 1,
                              borderColor: theme.border.default,
                            }}
                          >
                            <IconDocument size={12} color={theme.text.secondary} />
                            <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>
                              {chip.text}
                            </Text>
                          </View>
                        ),
                      )}
                    </View>
                  ) : (
                    <Text style={{ fontSize: 12, color: theme.text.muted }}>
                      {PROCESS_LAUNCH_COPY.notSet}
                    </Text>
                  )}
                </Pressable>
                {onOpenVariant ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={PROCESS_LAUNCH_COPY.removeVariant(at + 1)}
                    disabled={busy}
                    onPress={() => onChange(removeProcessLaunchVariant(draft, input.name, row.key))}
                    style={{ padding: 10 }}
                  >
                    <IconClose size={14} color={theme.text.secondary} />
                  </Pressable>
                )}
              </View>
              {shown ? (
                <View
                  style={{
                    padding: 12,
                    borderTopWidth: 1,
                    borderTopColor: theme.border.subtle,
                  }}
                >
                  <ProcessLaunchVariantForm input={input} variant={variants[at]!} props={props} />
                </View>
              ) : null}
            </View>
          )
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => {
          const next = addProcessLaunchVariant(draft, input, repos)
          onChange(next)
          const added = processLaunchVariants(next, input.name).at(-1)?.key
          if (added && onOpenVariant) onOpenVariant(input.name, added)
          else setPicked(added)
        }}
        style={{
          flexDirection: 'row',
          alignSelf: 'flex-start',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: theme.border.strong,
        }}
      >
        <IconPlus size={12} color={theme.text.muted} />
        <Text style={{ fontSize: 11.5, color: theme.text.muted }}>
          {PROCESS_LAUNCH_COPY.addVariant}
        </Text>
      </Pressable>
    </View>
  )
}

function Fill({
  input,
  props,
}: {
  input: ProcessInput
  props: ProcessLaunchFieldsProps
}): ReactNode {
  const { draft, onChange } = props
  if (input.kind === 'variants') return <VariantList input={input} props={props} />
  const choices = props.processChoices?.[input.name]
  if (choices) {
    const value = draft.values[input.name]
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
  return (
    <InputField
      field={input as ProcessInput & Pick<ProcessInputField, 'kind'>}
      value={draft.values[input.name] as ProcessLaunchFieldDraft | undefined}
      fieldKey={input.name}
      props={props}
      onChange={(next, left) => {
        const set = setProcessLaunchValue(draft, input.name, next)
        onChange(left ? leaveProcessLaunchField(set, input.name) : set)
      }}
    />
  )
}

/** Native peer of web's `ProcessLaunchFields`: the same form, one field under the other. */
export default function ProcessLaunchFields(props: ProcessLaunchFieldsProps) {
  const spots = useRef(new Map<string, SpotEntry>()).current
  const { choices, short, long } = processLaunchLayout(
    processLaunchShown(props.inputs, props.draft.values),
  )
  const focus = props.focus
  useEffect(() => {
    if (!focus) return undefined
    const { variantKey, fieldKey } = focus
    if (variantKey && props.onOpenVariant) {
      const input = props.inputs.find((one) => fieldKey.startsWith(`${one.name}.${variantKey}.`))
      if (input) props.onOpenVariant(input.name, variantKey)
      return undefined
    }
    let left = FOCUS_TRIES
    let timer: ReturnType<typeof setTimeout> | undefined
    const find = () => {
      const spot = spots.get(fieldKey)
      if (!spot) {
        if (left-- > 0) timer = setTimeout(find, FOCUS_RETRY_MS)
        return
      }
      scrollToSpot(spot.view, props.scrollRef?.current)
      const handles = [...spot.handles.values()]
      ;(handles.find((handle) => handle.empty) ?? handles[0])?.focus()
    }
    timer = setTimeout(find, 0)
    return () => clearTimeout(timer)
    // A focus is asked once per `seq`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.seq])
  return (
    <SpotsContext.Provider value={spots}>
      <View style={{ gap: nativeSpace[4] }}>
        {[...choices, ...short, ...long].map((input) => (
          <Spot key={input.name} at={input.name}>
            <Fill input={input} props={props} />
          </Spot>
        ))}
      </View>
    </SpotsContext.Provider>
  )
}
