import { Text, View } from 'react-native'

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
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Field from '../../primitives/Field'
import SegmentedControl from '../../primitives/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import ToolsFilePicker from '../files/ToolsFilePicker'

const NONE = '__none__'

export type ProcessScriptPickProps = {
  definition: Pick<ProcessDefinition, 'inputs'>
  step: ProcessStep
  /** The tools to pick a fixed script from: the project's, then its group's. */
  roots: readonly ToolsTreeRoot[]
  onChange: (next: ProcessStep) => void
}

/** Native peer of web's `ProcessScriptPick`: a tools file picked here, or a launch input. */
export default function ProcessScriptPick({
  definition,
  step,
  roots,
  onChange,
}: ProcessScriptPickProps) {
  const { theme } = useNativeTheme()
  const source = processScriptSource(step)
  const inputs = processScriptInputChoices(definition)
  const named = step.script?.note ?? ''
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <SegmentedControl
        size="sm"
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
        <ToolsFilePicker
          label={TOOLS_FILE_PICK_COPY.scriptSource}
          value={step.script?.tools}
          roots={roots}
          onPick={(ref) => onChange(withProcessScriptTools(step, ref))}
        />
      ) : inputs.length > 0 ? (
        <Field label={TOOLS_FILE_PICK_COPY.inputPick}>
          <Select
            value={named || NONE}
            onValueChange={(name) => onChange(withProcessScriptInput(step, name))}
          >
            <SelectTrigger accessibilityLabel={TOOLS_FILE_PICK_COPY.inputPick}>
              <SelectValue placeholder={TOOLS_FILE_PICK_COPY.inputPick} />
            </SelectTrigger>
            <SelectContent>
              {!named || inputs.some((input) => input.value === named) ? null : (
                <SelectItem value={named}>{named}</SelectItem>
              )}
              {inputs.map((input) => (
                <SelectItem key={input.value} value={input.value}>
                  {input.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {TOOLS_FILE_PICK_COPY.noInput}
        </Text>
      )}
    </View>
  )
}
