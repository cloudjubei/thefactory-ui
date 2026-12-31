import type { ProcessRunStatistics } from 'thefactory-tools/types'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import {
  AGENT_RUN_TYPES,
  PROCESS_KIND_BLURB,
  agentRoleLabel,
  blankProcessDefinition,
  blankProcessStep,
  copyProcessDefinition,
  isSeededProcess,
  processExpandChoices,
  processExpandOf,
  PROCESS_EDITOR_COPY,
  withProcessExpand,
  isProcessGateLoop,
  PROCESS_GATE_LOOP_NO_LIMIT,
  PROCESS_SCOPE_COPY,
  processDefaultSaveTarget,
  processForkNote,
  processRemoval,
  processSaveTargets,
  processScopeLabel,
  processShadowNote,
  processStepName,
  processFromInputLine,
  processLoopLimit,
  processLoopRule,
  processSpendCapField,
  processSpendCapLine,
  processStepChecksLabel,
  processStepSource,
  useActiveProject,
  useProjectChecks,
  useToolsFiles,
  withProcessSpendCap,
  withProcessStepKind,
  PROCESS_STATISTICS_COPY,
  processStatisticsLine,
  processStatisticsRows,
  useProcessRunStatistics,
  useProcessLibraryGroup,
  useProcesses,
  type ProcessDefinition,
  type ProcessStep,
  type ProcessStepKind,
  type ToolsTreeRoot,
  type ProcessWriteScope,
  processStepCheckIds,
  projectGeneratorsOf,
  processStepKindChoices,
} from '../../headless'
import { nativeRadii, nativeSpace } from '../../tokens/native'
import Alert from '../primitives/Alert'
import { Button } from '../primitives/Button'
import Field from '../primitives/Field'
import { Input } from '../primitives/Input'
import SegmentedControl from '../primitives/SegmentedControl'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../primitives/Select'
import { Switch } from '../primitives/Switch'
import { Textarea } from '../primitives/Textarea'
import { useNativeTheme } from '../hooks/useNativeTheme'
import ChainChip from '../compound/process/ChainChip'
import { withProcessOneShot } from '../../headless/utils/oneShotStart'
import { ONE_SHOT_SETTING_COPY } from '../../headless/utils/oneShotStartConstants'
import ProcessInputsEditor from '../compound/process/ProcessInputsEditor'
import ProcessChecksPick from '../compound/process/ProcessChecksPick'
import ProcessStepSourcePick from '../compound/process/ProcessStepSourcePick'
import ProcessScriptPick from '../compound/process/ProcessScriptPick'
import StepToolsAndExit from '../compound/process/StepToolsAndExit'

/** The picker's value for a step that runs once: a picker item cannot be blank. */
const NO_EXPAND = '__once__'

/**
 * Native peer of
 * [web's `ProcessesView`](../../web/screens/ProcessesView.tsx). Same behaviour,
 * one pane at a time — the small-screen shape web collapses to under
 * `narrow`.
 *
 * The rule the screen exists to make visible is the SHADOW: a project or group
 * entry that overrides another by id says so on its row.
 */
export type ProcessesViewProps = {
  /** The process to open on, as a link to it names it. */
  selectedProcessId?: string
}

export default function ProcessesView({ selectedProcessId }: ProcessesViewProps = {}) {
  const { theme } = useNativeTheme()
  const { projectId, project } = useActiveProject()
  const { isLoaded, loadError, processes, implementedKinds, save, remove } = useProcesses(projectId)
  const statistics = useProcessRunStatistics(projectId)
  const group = useProcessLibraryGroup(projectId)
  const saveTargets = useMemo(() => processSaveTargets(group), [group])
  const [editing, setEditingDraft] = useState<ProcessDefinition | undefined>(undefined)
  const [saveTarget, setSaveTarget] = useState<ProcessWriteScope>('project')
  const setEditing = useCallback(
    (next: ProcessDefinition | undefined, startEditing = false) => {
      setEditingDraft(next)
      if (next && startEditing) setSaveTarget(processDefaultSaveTarget(next, group !== undefined))
    },
    [group],
  )
  const [selectedId, setSelectedId] = useState<string | undefined>(selectedProcessId)
  useEffect(() => {
    if (selectedProcessId) setSelectedId(selectedProcessId)
  }, [selectedProcessId])
  const [saveError, setSaveError] = useState<string | undefined>(undefined)
  const { scan } = useProjectChecks(editing ? projectId : undefined)
  const { roots: toolsRoots } = useToolsFiles(
    editing?.steps.some((step) => step.kind === 'script') && projectId ? { projectId } : undefined,
  )
  const scannedCheckIds = useMemo(
    () => processStepCheckIds(scan, projectGeneratorsOf(project?.metadata)),
    [scan, project?.metadata],
  )

  const selected = useMemo(
    () => processes.find((p) => p.id === selectedId),
    [processes, selectedId],
  )

  const onSave = useCallback(
    async (definition: ProcessDefinition, target: ProcessWriteScope) => {
      setSaveError(undefined)
      try {
        const saved = await save(definition, saveTargets.length > 0 ? target : undefined)
        setEditing(undefined)
        setSelectedId(saved.id)
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : String(err))
      }
    },
    [save, saveTargets, setEditing],
  )

  const back = () => {
    setEditing(undefined)
    setSelectedId(undefined)
  }

  if (!projectId) {
    return (
      <View style={{ padding: nativeSpace[4] }}>
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>Pick a project first.</Text>
      </View>
    )
  }

  if (editing) {
    return (
      <ScrollView contentContainerStyle={{ padding: nativeSpace[4], gap: nativeSpace[3] }}>
        <Pressable onPress={back} accessibilityRole="button">
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>← All processes</Text>
        </Pressable>
        {saveError ? <Alert variant="error">{saveError}</Alert> : null}
        <ProcessEditor
          definition={editing}
          implementedKinds={implementedKinds}
          scannedCheckIds={scannedCheckIds}
          toolsRoots={toolsRoots}
          forkNote={processForkNote(editing, saveTarget)}
          saveTargets={saveTargets}
          saveTarget={saveTarget}
          onSaveTarget={setSaveTarget}
          onChange={setEditing}
          onSave={() => void onSave(editing, saveTarget)}
        />
      </ScrollView>
    )
  }

  if (selected) {
    return (
      <ScrollView contentContainerStyle={{ padding: nativeSpace[4], gap: nativeSpace[3] }}>
        <Pressable onPress={back} accessibilityRole="button">
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>← All processes</Text>
        </Pressable>
        <ProcessDetail
          definition={selected}
          groupName={group?.name}
          statistics={statistics}
          onEdit={() => setEditing(structuredClone(selected), true)}
          onCopy={() => setEditing(copyProcessDefinition(selected), true)}
          onDelete={(scope) => void remove(selected.id, scope)}
        />
      </ScrollView>
    )
  }

  return (
    <ScrollView contentContainerStyle={{ padding: nativeSpace[4], gap: nativeSpace[2] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Text style={{ fontSize: 17, fontWeight: '600', color: theme.text.primary, flex: 1 }}>
          Processes
        </Text>
        <Button size="sm" onPress={() => setEditing(blankProcessDefinition(), true)}>
          New
        </Button>
      </View>
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>
        How work gets carried out. A process is chosen before a run starts and frozen for its whole
        life, so editing one changes the next run and never a running one.
      </Text>
      {loadError ? <Alert variant="error">{loadError.message}</Alert> : null}
      {!isLoaded ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>Loading…</Text>
      ) : null}
      {processes.map((definition) => (
        <Pressable
          key={definition.id}
          accessibilityRole="button"
          onPress={() => setSelectedId(definition.id)}
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
            borderRadius: nativeRadii[3],
            padding: nativeSpace[3],
            gap: nativeSpace[1],
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
            <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary, flex: 1 }}>
              {definition.name}
            </Text>
            <Text style={{ fontSize: 10, color: theme.text.muted }}>
              {processScopeLabel(definition, group?.name)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
            {definition.steps
              .filter((step) => step.enabled !== false)
              .map((step, i) => (
                <View key={step.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {i > 0 ? (
                    <Text style={{ fontSize: 11, color: theme.border.strong }}>›</Text>
                  ) : null}
                  <ChainChip chip={{ name: step.name, agent: step.kind === 'agent' }} />
                </View>
              ))}
          </View>
          {processStatisticsLine(statistics, definition.id) ? (
            <Text style={{ fontSize: 11, color: theme.text.muted }}>
              {processStatisticsLine(statistics, definition.id)}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </ScrollView>
  )
}

function ProcessDetail({
  definition,
  groupName,
  statistics,
  onEdit,
  onCopy,
  onDelete,
}: {
  definition: ProcessDefinition
  groupName: string | undefined
  statistics: readonly ProcessRunStatistics[]
  /** Absent for a process that ships with Overseer: it can only be copied. */
  onEdit?: () => void
  onCopy: () => void
  /** Remove the copy kept in `scope`; offered only for a project or group copy. */
  onDelete: (scope: ProcessWriteScope) => void
}) {
  const { theme } = useNativeTheme()
  const rows = processStatisticsRows(statistics, definition.id)
  const removal = processRemoval(definition)
  const shadowNote = processShadowNote(definition)
  return (
    <View style={{ gap: nativeSpace[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Text style={{ fontSize: 17, fontWeight: '600', color: theme.text.primary, flex: 1 }}>
          {definition.name}
        </Text>
        <Text style={{ fontSize: 10, color: theme.text.muted }}>
          {processScopeLabel(definition, groupName)}
        </Text>
      </View>
      {definition.description ? (
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>{definition.description}</Text>
      ) : null}
      {processSpendCapLine(definition) ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {processSpendCapLine(definition)}
        </Text>
      ) : null}
      {shadowNote ? <Alert variant="info">{shadowNote}</Alert> : null}

      {rows.length > 0 ? (
        <View style={{ gap: nativeSpace[1] }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.primary }}>
            {PROCESS_STATISTICS_COPY.heading}
          </Text>
          {rows.map((row) => (
            <Text key={row.version} style={{ fontSize: 11, color: theme.text.secondary }}>
              {[row.version, row.runs, row.firstPass, row.iterations, row.cost]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ))}
        </View>
      ) : null}

      {definition.steps.map((step, index) => (
        <View
          key={step.id}
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
            borderRadius: nativeRadii[3],
            padding: nativeSpace[3],
            gap: nativeSpace[1],
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: nativeSpace[2],
            }}
          >
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{index + 1}</Text>
            <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}>
              {step.name}
            </Text>
            <Text style={{ fontSize: 11, color: theme.text.muted }}>{step.kind}</Text>
            {step.agentType ? (
              <Text style={{ fontSize: 11, color: theme.text.secondary }}>
                {agentRoleLabel(step.agentType)}
              </Text>
            ) : null}
            {step.processId ? (
              <Text style={{ fontSize: 11, color: theme.text.secondary }}>→ {step.processId}</Text>
            ) : null}
            {/* The most consequential fact on the row: ONE authored step becomes
                N nodes at freeze time, so a 5-step process can execute as 12. */}
            {step.expand ? (
              <Text style={{ fontSize: 11, color: theme.text.secondary }}>
                one per {step.expand === 'features' ? 'feature' : step.expand.input}
              </Text>
            ) : null}
            {step.enabled === false ? (
              <Text style={{ fontSize: 11, color: theme.text.muted }}>off</Text>
            ) : null}
          </View>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {step.description ?? PROCESS_KIND_BLURB[step.kind]}
          </Text>
          {processStepChecksLabel(step) ? (
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
              {processStepChecksLabel(step)}
            </Text>
          ) : null}
          {processFromInputLine(definition, step) ? (
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
              {processFromInputLine(definition, step)}
            </Text>
          ) : null}
          <StepToolsAndExit step={step} />
        </View>
      ))}

      {definition.loops.length > 0 ? (
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.primary }}>
          {PROCESS_EDITOR_COPY.loopsHeading}
        </Text>
      ) : null}
      {definition.loops.map((loop) => (
        <Text key={loop.id} style={{ fontSize: 12, color: theme.text.secondary }}>
          {processStepName(definition, loop.from)} ends {loop.when.join(' or ')} → back to{' '}
          {processStepName(definition, loop.to)},{' '}
          {isProcessGateLoop(definition, loop)
            ? `${PROCESS_GATE_LOOP_NO_LIMIT}.`
            : `at most ${loop.maxIterations} attempts.`}
        </Text>
      ))}

      {isSeededProcess(definition) ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {PROCESS_EDITOR_COPY.seededNote}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[2] }}>
        {onEdit ? (
          <Button size="sm" onPress={onEdit}>
            Edit
          </Button>
        ) : null}
        <Button size="sm" variant="secondary" onPress={onCopy}>
          Copy from…
        </Button>
        {removal ? (
          <Button size="sm" variant="secondary" onPress={() => onDelete(removal.scope)}>
            {removal.label}
          </Button>
        ) : null}
      </View>
    </View>
  )
}

function ProcessEditor({
  definition,
  implementedKinds,
  scannedCheckIds,
  toolsRoots,
  forkNote,
  saveTargets,
  saveTarget,
  onSaveTarget,
  onChange,
  onSave,
}: {
  definition: ProcessDefinition
  implementedKinds: ProcessStepKind[]
  /** The project's scanned check ids, for a checks step to name; `undefined` until read. */
  scannedCheckIds: readonly string[] | undefined
  /** The tools a script step picks its script from. */
  toolsRoots: readonly ToolsTreeRoot[]
  /** What saving forks, said in a line; absent when it forks nothing. */
  forkNote: string | undefined
  /** Where a save can go; empty when the project is in no group. */
  saveTargets: readonly { value: ProcessWriteScope; label: string }[]
  saveTarget: ProcessWriteScope
  onSaveTarget: (target: ProcessWriteScope) => void
  onChange: (next: ProcessDefinition) => void
  onSave: () => void
}) {
  const { theme } = useNativeTheme()
  const isNew = !definition.id
  const patch = (over: Partial<ProcessDefinition>) => onChange({ ...definition, ...over })
  const patchStep = (index: number, over: Partial<ProcessStep>) =>
    patch({ steps: definition.steps.map((s, i) => (i === index ? { ...s, ...over } : s)) })
  const setStep = (index: number, next: ProcessStep) =>
    patch({ steps: definition.steps.map((s, i) => (i === index ? next : s)) })
  const [spendCapTyped, setSpendCapTyped] = useState<string | undefined>(undefined)
  const spendCap = processSpendCapField(definition, spendCapTyped)
  const moveStep = (index: number, delta: number) => {
    const next = [...definition.steps]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    patch({ steps: next })
  }

  return (
    <View style={{ gap: nativeSpace[3] }}>
      <Text style={{ fontSize: 17, fontWeight: '600', color: theme.text.primary }}>
        {isNew ? 'New process' : `Editing ${definition.name || definition.id}`}
      </Text>

      {saveTargets.length > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {PROCESS_SCOPE_COPY.saveTo}
          </Text>
          <SegmentedControl
            size="sm"
            value={saveTarget}
            onChange={(v) => onSaveTarget(v === 'group' ? 'group' : 'project')}
            options={saveTargets.map((target) => ({ value: target.value, label: target.label }))}
          />
        </View>
      ) : null}

      {forkNote ? <Alert variant="info">{forkNote}</Alert> : null}

      <Field label="Id">
        <Input
          value={definition.id}
          onChangeText={(id) => patch({ id })}
          placeholder="feature-android"
        />
      </Field>
      <Field label="Name">
        <Input value={definition.name} onChangeText={(name) => patch({ name })} />
      </Field>
      <Field label="What it is for">
        <Textarea
          value={definition.description ?? ''}
          onChangeText={(description) => patch({ description })}
        />
      </Field>
      <Field
        label={PROCESS_EDITOR_COPY.spendCap}
        hint={PROCESS_EDITOR_COPY.spendCapHint}
        {...(spendCap.error ? { error: spendCap.error } : {})}
      >
        <Input
          keyboardType="decimal-pad"
          accessibilityLabel={PROCESS_EDITOR_COPY.spendCap}
          value={spendCap.text}
          onChangeText={(text) => {
            setSpendCapTyped(text)
            onChange(withProcessSpendCap(definition, text))
          }}
        />
      </Field>

      <Field label={ONE_SHOT_SETTING_COPY.label} hint={ONE_SHOT_SETTING_COPY.hint}>
        <Switch
          checked={definition.oneShot === true}
          onCheckedChange={(on) => onChange(withProcessOneShot(definition, on))}
          accessibilityLabel={ONE_SHOT_SETTING_COPY.label}
        />
      </Field>

      <ProcessInputsEditor definition={definition} onChange={onChange} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary, flex: 1 }}>
          Steps
        </Text>
        <Button
          size="sm"
          variant="secondary"
          onPress={() =>
            patch({ steps: [...definition.steps, blankProcessStep(definition.steps.length + 1)] })
          }
        >
          Add step
        </Button>
      </View>

      {definition.steps.map((step, index) => (
        <View
          key={`${step.id}-${index}`}
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
            borderRadius: nativeRadii[3],
            padding: nativeSpace[3],
            gap: nativeSpace[2],
          }}
        >
          <Field label="Name">
            <Input value={step.name} onChangeText={(name) => patchStep(index, { name })} />
          </Field>
          <Field label="Id">
            <Input value={step.id} onChangeText={(id) => patchStep(index, { id })} />
          </Field>
          <Field label="Kind">
            <Select
              value={step.kind}
              onValueChange={(kind) =>
                setStep(index, withProcessStepKind(step, kind as ProcessStepKind))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {processStepKindChoices(implementedKinds, step.kind).map((kind) => (
                  <SelectItem key={kind} value={kind}>
                    {kind}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {step.kind === 'agent' ? (
            <Field label="Agent">
              {/* A picker, not a text box, for the same reason `kind` is one: a
                  role that does not exist is refused at save, and being refused
                  for a typo is a worse way to learn the list than being shown
                  it. Doubly so on a phone keyboard. */}
              <Select
                value={step.agentType ?? 'developer'}
                onValueChange={(agentType) => patchStep(index, { agentType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {step.agentType && !AGENT_RUN_TYPES.some((type) => type === step.agentType) ? (
                    <SelectItem value={step.agentType}>{step.agentType}</SelectItem>
                  ) : null}
                  {AGENT_RUN_TYPES.map((agentType) => (
                    <SelectItem key={agentType} value={agentType}>
                      {agentRoleLabel(agentType)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          {step.kind === 'process' ? (
            <ProcessStepSourcePick
              definition={definition}
              step={step}
              onChange={(next) => setStep(index, next)}
            />
          ) : null}
          {step.kind === 'script' ? (
            <ProcessScriptPick
              definition={definition}
              step={step}
              roots={toolsRoots}
              onChange={(next) => setStep(index, next)}
            />
          ) : null}
          {step.kind === 'check' ? (
            <ProcessChecksPick
              step={step}
              scannedIds={scannedCheckIds}
              onChange={(next) => setStep(index, next)}
            />
          ) : null}
          {step.kind === 'process' && processStepSource(step) === 'fixed' ? (
            <Field label={PROCESS_EDITOR_COPY.expand}>
              <Select
                value={processExpandOf(step) || NO_EXPAND}
                onValueChange={(value) =>
                  patch({
                    steps: definition.steps.map((s, i) =>
                      i === index ? withProcessExpand(s, value === NO_EXPAND ? '' : value) : s,
                    ),
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {processExpandChoices(definition).map((choice) => (
                    <SelectItem key={choice.value} value={choice.value || NO_EXPAND}>
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {PROCESS_KIND_BLURB[step.kind]}
          </Text>
          {step.kind === 'agent' ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
                <Switch
                  checked={step.mayChangeNothing === true}
                  onCheckedChange={(checked) =>
                    patchStep(index, { mayChangeNothing: checked || undefined })
                  }
                />
                <Text style={{ fontSize: 12, color: theme.text.secondary, flex: 1 }}>
                  {PROCESS_EDITOR_COPY.mayChangeNothing}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
                <Switch
                  checked={step.serveVariant === true}
                  onCheckedChange={(checked) =>
                    patchStep(index, { serveVariant: checked || undefined })
                  }
                />
                <Text style={{ fontSize: 12, color: theme.text.secondary, flex: 1 }}>
                  {PROCESS_EDITOR_COPY.serveVariant}
                </Text>
              </View>
            </>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
            <Switch
              checked={step.enabled !== false}
              onCheckedChange={(enabled) => patchStep(index, { enabled })}
            />
            <Text style={{ fontSize: 12, color: theme.text.secondary, flex: 1 }}>on</Text>
            <Button size="sm" variant="secondary" onPress={() => moveStep(index, -1)}>
              ↑
            </Button>
            <Button size="sm" variant="secondary" onPress={() => moveStep(index, 1)}>
              ↓
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => patch({ steps: definition.steps.filter((_, i) => i !== index) })}
            >
              Remove
            </Button>
          </View>
        </View>
      ))}

      {definition.loops.length > 0 ? (
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.primary }}>
          {PROCESS_EDITOR_COPY.loopsHeading}
        </Text>
      ) : null}
      {definition.loops.map((loop, index) => (
        <Field
          key={loop.id}
          label={`${processStepName(definition, loop.from)} → ${processStepName(definition, loop.to)}`}
          {...(processLoopRule(definition, loop)
            ? { error: processLoopRule(definition, loop) }
            : {})}
        >
          {isProcessGateLoop(definition, loop) ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>
              {PROCESS_GATE_LOOP_NO_LIMIT}
            </Text>
          ) : (
            <Input
              keyboardType="number-pad"
              value={String(loop.maxIterations)}
              onChangeText={(text) =>
                patch({
                  loops: definition.loops.map((l, i) =>
                    i === index ? { ...l, maxIterations: processLoopLimit(text) } : l,
                  ),
                })
              }
            />
          )}
        </Field>
      ))}

      <Button onPress={onSave}>{isNew ? 'Add process' : 'Save'}</Button>
    </View>
  )
}
