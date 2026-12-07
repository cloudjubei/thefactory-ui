import {
  TOOLS_FILE_PICK_COPY,
  processScriptInputChoices,
  processScriptSource,
  withProcessScriptInput,
  withProcessScriptTools,
  type ProcessDefinition,
  type ProcessStep,
  type ToolsTreeRoot,
} from '../../../headless'
import { NativeSelect } from '../../primitives/NativeSelect'
import SegmentedControl from '../../primitives/SegmentedControl'
import ToolsFilePicker from '../files/ToolsFilePicker'

export type ProcessScriptPickProps = {
  definition: Pick<ProcessDefinition, 'inputs'>
  step: ProcessStep
  /** The tools to pick a fixed script from: the project's, then its group's. */
  roots: readonly ToolsTreeRoot[]
  onChange: (next: ProcessStep) => void
}

/**
 * Where a script step's script comes from: a file of the owner's tools, picked
 * here, or the note or tools file a launch names in one of the inputs.
 */
export default function ProcessScriptPick({
  definition,
  step,
  roots,
  onChange,
}: ProcessScriptPickProps) {
  const source = processScriptSource(step)
  const inputs = processScriptInputChoices(definition)
  const named = step.script?.note ?? ''
  return (
    <div className="flex flex-col gap-2">
      <SegmentedControl
        size="sm"
        className="w-fit"
        ariaLabel={TOOLS_FILE_PICK_COPY.scriptSource}
        value={source}
        onChange={(value) =>
          onChange(
            value === 'input'
              ? withProcessScriptInput(step, named || inputs[0]?.value || '')
              : withProcessScriptTools(step, step.script?.tools),
          )
        }
        options={[
          { value: 'tools', label: TOOLS_FILE_PICK_COPY.fromTools },
          { value: 'input', label: TOOLS_FILE_PICK_COPY.fromInput },
        ]}
      />
      {source === 'tools' ? (
        <div className="max-w-md">
          <ToolsFilePicker
            label={TOOLS_FILE_PICK_COPY.scriptSource}
            value={step.script?.tools}
            roots={roots}
            onPick={(ref) => onChange(withProcessScriptTools(step, ref))}
          />
        </div>
      ) : inputs.length > 0 ? (
        <NativeSelect
          className="w-44"
          aria-label={TOOLS_FILE_PICK_COPY.inputPick}
          value={named}
          onChange={(e) => onChange(withProcessScriptInput(step, e.target.value))}
        >
          {inputs.some((input) => input.value === named) ? null : (
            <option value={named}>{named}</option>
          )}
          {inputs.map((input) => (
            <option key={input.value} value={input.value}>
              {input.label}
            </option>
          ))}
        </NativeSelect>
      ) : (
        <span className="text-[11px] text-(--text-secondary)">{TOOLS_FILE_PICK_COPY.noInput}</span>
      )}
    </div>
  )
}
