import {
  PROCESS_EDITOR_COPY,
  processFromInputChoices,
  processStepSource,
  withProcessStepSource,
  type ProcessDefinition,
  type ProcessStep,
} from '../../../headless'
import { Input } from '../../primitives/Input'
import { NativeSelect } from '../../primitives/NativeSelect'
import SegmentedControl from '../../primitives/SegmentedControl'

export type ProcessStepSourcePickProps = {
  definition: Pick<ProcessDefinition, 'inputs'>
  step: ProcessStep
  onChange: (next: ProcessStep) => void
}

/**
 * Which process a process step runs: a fixed id, or the one a launch names in
 * one of the process's text inputs.
 */
export default function ProcessStepSourcePick({
  definition,
  step,
  onChange,
}: ProcessStepSourcePickProps) {
  const source = processStepSource(step)
  const inputs = processFromInputChoices(definition)
  const named = step.processFromInput ?? ''
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SegmentedControl
        size="sm"
        ariaLabel={PROCESS_EDITOR_COPY.processSource}
        value={source}
        onChange={(value) =>
          onChange(withProcessStepSource(step, value === 'input' ? 'input' : 'fixed', definition))
        }
        options={[
          { value: 'fixed', label: PROCESS_EDITOR_COPY.processFixed },
          { value: 'input', label: PROCESS_EDITOR_COPY.processFromInput },
        ]}
      />
      {source === 'fixed' ? (
        <Input
          className="w-44"
          aria-label={PROCESS_EDITOR_COPY.processSource}
          placeholder="feature-default"
          value={step.processId ?? ''}
          onChange={(e) => onChange({ ...step, processId: e.target.value })}
        />
      ) : inputs.length > 0 ? (
        <NativeSelect
          className="w-44"
          aria-label={PROCESS_EDITOR_COPY.processFromInputPick}
          value={named}
          onChange={(e) => onChange({ ...step, processFromInput: e.target.value })}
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
        <span className="text-[11px] text-(--text-secondary)">
          {PROCESS_EDITOR_COPY.processFromInputNone}
        </span>
      )}
    </div>
  )
}
