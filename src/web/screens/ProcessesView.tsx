import type { ProcessRunStatistics } from 'thefactory-tools/types'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AGENT_RUN_TYPES,
  PROCESS_KIND_BLURB,
  agentRoleLabel,
  blankProcessDefinition,
  blankProcessStep,
  copyProcessDefinition,
  isProcessGateLoop,
  isSeededProcess,
  processExpandChoices,
  processExpandOf,
  PROCESS_EDITOR_COPY,
  withProcessExpand,
  PROCESS_GATE_LOOP_NO_LIMIT,
  PROCESS_LOOP_MAX_ITERATIONS_LIMIT,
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
import Alert from '../primitives/Alert'
import { Button } from '../primitives/Button'
import Field from '../primitives/Field'
import { Input } from '../primitives/Input'
import { NativeSelect } from '../primitives/NativeSelect'
import SegmentedControl from '../primitives/SegmentedControl'
import Surface from '../primitives/Surface'
import ChainChip from '../compound/process/ChainChip'
import StepToolsAndExit from '../compound/process/StepToolsAndExit'
import { Switch } from '../primitives/Switch'
import { Textarea } from '../primitives/Textarea'
import { IconSave } from '../icons'
import { withProcessOneShot } from '../../headless/utils/oneShotStart'
import { ONE_SHOT_SETTING_COPY } from '../../headless/utils/oneShotStartConstants'
import ProcessInputsEditor from '../compound/process/ProcessInputsEditor'
import ProcessChecksPick from '../compound/process/ProcessChecksPick'
import ProcessStepSourcePick from '../compound/process/ProcessStepSourcePick'
import ProcessScriptPick from '../compound/process/ProcessScriptPick'

export type ProcessesViewProps = {
  /**
   * Collapse to one pane at a time — the small-screen shape. The list is
   * replaced by the detail when something is selected, with a way back.
   *
   * Additive and optional: a big-screen client passes nothing and keeps the
   * two-pane layout. Web passes its narrow-viewport flag; native always
   * collapses.
   */
  narrow?: boolean
  /** The process to open on, as a link to it names it. */
  selectedProcessId?: string
}

/**
 * The process library for one project: the shared definitions, its group's
 * and the project's own, in one list.
 *
 * The rule the screen exists to make visible is the SHADOW: a project or group
 * entry that overrides another by id says so on its row, because "why is this
 * different here" is the only question this list is asked.
 */
export default function ProcessesView({ narrow = false, selectedProcessId }: ProcessesViewProps) {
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

  const showDetail = Boolean(editing || selected)
  const back = () => {
    setEditing(undefined)
    setSelectedId(undefined)
  }

  if (!projectId) {
    return <div className="p-4 text-sm text-(--text-secondary)">Pick a project first.</div>
  }

  return (
    <div className="flex h-full min-h-0 flex-row">
      <div
        className={`${
          narrow ? (showDetail ? 'hidden' : 'flex w-full') : 'flex w-80 min-w-72 border-r'
        } flex-col gap-2 overflow-y-auto border-(--border-subtle) p-3`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Processes</h2>
          <Button size="sm" onClick={() => setEditing(blankProcessDefinition(), true)}>
            New
          </Button>
        </div>
        <p className="text-[11px] text-(--text-secondary)">
          How work gets carried out. A process is chosen before a run starts and frozen for its
          whole life, so editing one changes the next run and never a running one.
        </p>
        {loadError ? <Alert variant="error">{loadError.message}</Alert> : null}
        {!isLoaded ? <div className="text-xs text-(--text-secondary)">Loading…</div> : null}
        {processes.map((definition) => (
          <Surface
            as="button"
            type="button"
            key={definition.id}
            className="w-full p-2 text-left"
            style={
              definition.id === selectedId ? { borderColor: 'var(--accent-primary)' } : undefined
            }
            onClick={() => {
              setSelectedId(definition.id)
              setEditing(undefined)
            }}
          >
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-medium">{definition.name}</span>
              <ScopeBadge definition={definition} groupName={group?.name} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {definition.steps
                .filter((step) => step.enabled !== false)
                .map((step, i) => (
                  <span key={step.id} className="flex items-center gap-1">
                    {i > 0 ? <span className="text-[11px] text-(--border-strong)">›</span> : null}
                    <ChainChip chip={{ name: step.name, agent: step.kind === 'agent' }} />
                  </span>
                ))}
            </div>
            <div className="mt-1 text-[11px] text-(--text-muted) empty:hidden">
              {processStatisticsLine(statistics, definition.id)}
            </div>
          </Surface>
        ))}
      </div>

      <div
        className={`${narrow && !showDetail ? 'hidden' : 'block'} min-w-0 flex-1 overflow-y-auto p-4`}
      >
        {narrow && showDetail ? (
          <button
            type="button"
            className="mb-3 text-[11px] underline text-(--text-secondary)"
            onClick={back}
          >
            ← All processes
          </button>
        ) : null}
        {saveError ? <Alert variant="error">{saveError}</Alert> : null}
        {editing ? (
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
            onCancel={() => setEditing(undefined)}
            onSave={() => void onSave(editing, saveTarget)}
          />
        ) : selected ? (
          <ProcessDetail
            definition={selected}
            groupName={group?.name}
            onEdit={() => setEditing(structuredClone(selected), true)}
            onCopy={() => setEditing(copyProcessDefinition(selected), true)}
            statistics={statistics}
            onDelete={(scope) => void remove(selected.id, scope)}
          />
        ) : (
          <div className="text-sm text-(--text-secondary)">
            Pick a process to see its steps, or create one.
          </div>
        )}
      </div>
    </div>
  )
}

function ScopeBadge({
  definition,
  groupName,
}: {
  definition: ProcessDefinition
  groupName: string | undefined
}) {
  const label = processScopeLabel(definition, groupName)
  return (
    <span
      className="shrink-0 rounded px-1 py-px text-[9px] tracking-wide text-(--text-secondary)"
      style={{ border: '1px solid var(--border-subtle)' }}
    >
      {label}
    </span>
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
  const rows = processStatisticsRows(statistics, definition.id)
  const removal = processRemoval(definition)
  const shadowNote = processShadowNote(definition)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">{definition.name}</h2>
        <ScopeBadge definition={definition} groupName={groupName} />
        <span className="text-[11px] text-(--text-secondary)">v{definition.version}</span>
        <div className="ml-auto flex gap-2">
          {onEdit ? (
            <Button size="sm" onClick={onEdit}>
              Edit
            </Button>
          ) : null}
          <Button size="sm" variant="secondary" onClick={onCopy}>
            Copy from…
          </Button>
          {removal ? (
            <Button size="sm" variant="secondary" onClick={() => onDelete(removal.scope)}>
              {removal.label}
            </Button>
          ) : null}
        </div>
      </div>
      {definition.description ? (
        <p className="max-w-prose text-xs text-(--text-secondary)">{definition.description}</p>
      ) : null}
      {processSpendCapLine(definition) ? (
        <p className="text-[11px] text-(--text-secondary)">{processSpendCapLine(definition)}</p>
      ) : null}
      {isSeededProcess(definition) ? (
        <p className="text-[11px] text-(--text-secondary)">{PROCESS_EDITOR_COPY.seededNote}</p>
      ) : null}
      {shadowNote ? <Alert variant="info">{shadowNote}</Alert> : null}

      {rows.length > 0 ? (
        <div className="space-y-1">
          <h3 className="text-xs font-semibold">{PROCESS_STATISTICS_COPY.heading}</h3>
          {rows.map((row) => (
            <div key={row.version} className="text-[11px] text-(--text-secondary)">
              {row.version} · {row.runs} · {row.firstPass} · {row.iterations}
              {row.cost ? ` · ${row.cost}` : ''}
            </div>
          ))}
        </div>
      ) : null}

      <ol className="space-y-2">
        {definition.steps.map((step, index) => (
          <Surface key={step.id} className="p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-(--text-secondary)">{index + 1}</span>
              <span className="text-sm font-medium">{step.name}</span>
              <span className="rounded bg-(--surface-muted) px-1 py-px text-[10px]">
                {step.kind}
              </span>
              {step.agentType ? (
                <span className="text-[10px] text-(--text-secondary)">
                  {agentRoleLabel(step.agentType)}
                </span>
              ) : null}
              {step.processId ? (
                <span className="text-[10px] text-(--text-secondary)">→ {step.processId}</span>
              ) : null}
              {step.expand ? (
                <span className="text-[10px] text-(--text-secondary)">
                  one per {step.expand === 'features' ? 'feature' : step.expand.input}
                </span>
              ) : null}
              {step.enabled === false ? (
                <span className="text-[10px] text-(--text-secondary)">off</span>
              ) : null}
            </div>
            <div className="mt-1 text-[11px] text-(--text-secondary)">
              {step.description ?? PROCESS_KIND_BLURB[step.kind]}
            </div>
            {processStepChecksLabel(step) ? (
              <div className="mt-1 text-[11px] font-medium">{processStepChecksLabel(step)}</div>
            ) : null}
            {processFromInputLine(definition, step) ? (
              <div className="mt-1 text-[11px] font-medium">
                {processFromInputLine(definition, step)}
              </div>
            ) : null}
            <StepToolsAndExit step={step} />
          </Surface>
        ))}
      </ol>

      {definition.loops.length > 0 ? (
        <div className="space-y-1">
          <h3 className="text-xs font-semibold">{PROCESS_EDITOR_COPY.loopsHeading}</h3>
          {definition.loops.map((loop) => (
            <div key={loop.id} className="text-[11px] text-(--text-secondary)">
              {processStepName(definition, loop.from)} ends {loop.when.join(' or ')} → back to{' '}
              {processStepName(definition, loop.to)},{' '}
              {isProcessGateLoop(definition, loop)
                ? `${PROCESS_GATE_LOOP_NO_LIMIT}.`
                : `at most ${loop.maxIterations} attempts.`}
            </div>
          ))}
        </div>
      ) : null}
    </div>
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
  onCancel,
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
  onCancel: () => void
  onSave: () => void
}) {
  const patch = (over: Partial<ProcessDefinition>) => onChange({ ...definition, ...over })
  const patchStep = (index: number, over: Partial<ProcessStep>) =>
    patch({ steps: definition.steps.map((s, i) => (i === index ? { ...s, ...over } : s)) })
  const setStep = (index: number, next: ProcessStep) =>
    patch({ steps: definition.steps.map((s, i) => (i === index ? next : s)) })
  const moveStep = (index: number, delta: number) => {
    const next = [...definition.steps]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    patch({ steps: next })
  }
  const [spendCapTyped, setSpendCapTyped] = useState<string | undefined>(undefined)
  const spendCap = processSpendCapField(definition, spendCapTyped)

  const isNew = !definition.id
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-base font-semibold">
          {isNew ? 'New process' : `Editing ${definition.name || definition.id}`}
        </h2>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          {isNew ? (
            <Button size="sm" onClick={onSave}>
              Add process
            </Button>
          ) : (
            <Button variant="secondary" size="icon" title="Save" aria-label="Save" onClick={onSave}>
              <IconSave className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {saveTargets.length > 0 ? (
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-(--text-secondary)">{PROCESS_SCOPE_COPY.saveTo}</span>
          <SegmentedControl
            size="sm"
            ariaLabel={PROCESS_SCOPE_COPY.saveTo}
            value={saveTarget}
            onChange={(v) => onSaveTarget(v === 'group' ? 'group' : 'project')}
            options={saveTargets.map((target) => ({ value: target.value, label: target.label }))}
          />
        </div>
      ) : null}

      {forkNote ? <Alert variant="info">{forkNote}</Alert> : null}

      <div className="grid max-w-xl gap-3">
        <Field label="Id">
          <Input
            value={definition.id}
            onChange={(e) => patch({ id: e.target.value })}
            placeholder="feature-android"
          />
        </Field>
        <Field label="Name">
          <Input value={definition.name} onChange={(e) => patch({ name: e.target.value })} />
        </Field>
        <Field label="What it is for">
          <Textarea
            rows={2}
            value={definition.description ?? ''}
            onChange={(e) => patch({ description: e.target.value })}
          />
        </Field>
        <Field
          label={PROCESS_EDITOR_COPY.spendCap}
          hint={PROCESS_EDITOR_COPY.spendCapHint}
          {...(spendCap.error ? { error: spendCap.error } : {})}
        >
          <Input
            className="w-32"
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            value={spendCap.text}
            onChange={(e) => {
              setSpendCapTyped(e.target.value)
              onChange(withProcessSpendCap(definition, e.target.value))
            }}
          />
        </Field>
        <Field label={ONE_SHOT_SETTING_COPY.label} hint={ONE_SHOT_SETTING_COPY.hint}>
          <Switch
            checked={definition.oneShot === true}
            onCheckedChange={(on) => onChange(withProcessOneShot(definition, on))}
            ariaLabel={ONE_SHOT_SETTING_COPY.label}
          />
        </Field>
      </div>

      <ProcessInputsEditor definition={definition} onChange={onChange} />

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold">Steps</h3>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              patch({ steps: [...definition.steps, blankProcessStep(definition.steps.length + 1)] })
            }
          >
            Add step
          </Button>
        </div>
        {definition.steps.map((step, index) => (
          <Surface key={`${step.id}-${index}`} className="space-y-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                className="w-40"
                value={step.name}
                onChange={(e) => patchStep(index, { name: e.target.value })}
              />
              <Input
                className="w-40"
                value={step.id}
                onChange={(e) => patchStep(index, { id: e.target.value })}
              />
              <NativeSelect
                value={step.kind}
                onChange={(e) =>
                  setStep(index, withProcessStepKind(step, e.target.value as ProcessStepKind))
                }
              >
                {processStepKindChoices(implementedKinds, step.kind).map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </NativeSelect>
              {step.kind === 'agent' ? (
                // A picker, not a text box, for the same reason `kind` is one:
                // a role that does not exist is refused at save, and being
                // refused for a typo is a worse way to learn the list than
                // being shown it.
                <NativeSelect
                  className="w-40"
                  value={step.agentType ?? 'developer'}
                  onChange={(e) => patchStep(index, { agentType: e.target.value })}
                >
                  {step.agentType && !AGENT_RUN_TYPES.some((type) => type === step.agentType) ? (
                    <option value={step.agentType}>{step.agentType}</option>
                  ) : null}
                  {AGENT_RUN_TYPES.map((agentType) => (
                    <option key={agentType} value={agentType}>
                      {agentRoleLabel(agentType)}
                    </option>
                  ))}
                </NativeSelect>
              ) : null}
              {step.kind === 'process' && processStepSource(step) === 'fixed' ? (
                <label className="flex items-center gap-1 text-[11px]">
                  {PROCESS_EDITOR_COPY.expand}
                  <NativeSelect
                    className="w-40"
                    aria-label={PROCESS_EDITOR_COPY.expand}
                    value={processExpandOf(step)}
                    onChange={(e) =>
                      patch({
                        steps: definition.steps.map((s, i) =>
                          i === index ? withProcessExpand(s, e.target.value) : s,
                        ),
                      })
                    }
                  >
                    {processExpandChoices(definition).map((choice) => (
                      <option key={choice.value} value={choice.value}>
                        {choice.label}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
              ) : null}
              <div className="ml-auto flex items-center gap-2">
                <label className="flex items-center gap-1 text-[11px]">
                  <Switch
                    checked={step.enabled !== false}
                    onCheckedChange={(checked) => patchStep(index, { enabled: checked })}
                  />
                  on
                </label>
                <Button size="sm" variant="secondary" onClick={() => moveStep(index, -1)}>
                  ↑
                </Button>
                <Button size="sm" variant="secondary" onClick={() => moveStep(index, 1)}>
                  ↓
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => patch({ steps: definition.steps.filter((_, i) => i !== index) })}
                >
                  Remove
                </Button>
              </div>
            </div>
            <div className="text-[11px] text-(--text-secondary)">
              {PROCESS_KIND_BLURB[step.kind]}
            </div>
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
            {step.kind === 'agent' ? (
              <div className="flex flex-wrap items-center gap-4">
                <label
                  className="flex items-center gap-1.5 text-[11px]"
                  title={PROCESS_EDITOR_COPY.mayChangeNothingHint}
                >
                  <Switch
                    checked={step.mayChangeNothing === true}
                    onCheckedChange={(checked) =>
                      patchStep(index, { mayChangeNothing: checked || undefined })
                    }
                  />
                  {PROCESS_EDITOR_COPY.mayChangeNothing}
                </label>
                <label
                  className="flex items-center gap-1.5 text-[11px]"
                  title={PROCESS_EDITOR_COPY.serveVariantHint}
                >
                  <Switch
                    checked={step.serveVariant === true}
                    onCheckedChange={(checked) =>
                      patchStep(index, { serveVariant: checked || undefined })
                    }
                  />
                  {PROCESS_EDITOR_COPY.serveVariant}
                </label>
              </div>
            ) : null}
          </Surface>
        ))}
      </div>

      {definition.loops.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold">{PROCESS_EDITOR_COPY.loopsHeading}</h3>
          {definition.loops.map((loop, index) => (
            <Surface key={loop.id} className="flex flex-wrap items-center gap-2 p-3 text-[11px]">
              <span>
                {processStepName(definition, loop.from)} → {processStepName(definition, loop.to)}
              </span>
              {isProcessGateLoop(definition, loop) ? (
                <span className="ml-auto text-(--text-secondary)">
                  {PROCESS_GATE_LOOP_NO_LIMIT}
                </span>
              ) : (
                <span className="ml-auto flex items-center gap-1">
                  at most
                  <Input
                    className="w-20"
                    type="number"
                    min={1}
                    max={PROCESS_LOOP_MAX_ITERATIONS_LIMIT}
                    value={String(loop.maxIterations)}
                    onChange={(e) =>
                      patch({
                        loops: definition.loops.map((l, i) =>
                          i === index
                            ? { ...l, maxIterations: processLoopLimit(e.target.value) }
                            : l,
                        ),
                      })
                    }
                  />
                  attempts
                </span>
              )}
              {processLoopRule(definition, loop) ? (
                <span role="alert" className="field-error w-full text-right text-[11px]">
                  {processLoopRule(definition, loop)}
                </span>
              ) : null}
            </Surface>
          ))}
        </div>
      ) : null}
    </div>
  )
}
