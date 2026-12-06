import { Text, View } from 'react-native'

import {
  PROCESS_EDITOR_COPY,
  processFromInputChoices,
  processStepSource,
  withProcessStepSource,
  type ProcessDefinition,
  type ProcessStep,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

/** The picker's value while the step names no input yet: a picker item cannot be blank. */
const NONE = '__none__'

export type ProcessStepSourcePickProps = {
  definition: Pick<ProcessDefinition, 'inputs'>
  step: ProcessStep
  onChange: (next: ProcessStep) => void
}

/** Native peer of web's `ProcessStepSourcePick`: a fixed process, or the one a launch names. */
export default function ProcessStepSourcePick({
  definition,
  step,
  onChange,
}: ProcessStepSourcePickProps) {
  const { theme } = useNativeTheme()
  const source = processStepSource(step)
  const inputs = processFromInputChoices(definition)
  const named = step.processFromInput ?? ''
  return (
    <Field label={PROCESS_EDITOR_COPY.processSource}>
      <View style={{ gap: nativeSpace[2] }}>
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
            accessibilityLabel={PROCESS_EDITOR_COPY.processSource}
            placeholder="feature-default"
            value={step.processId ?? ''}
            onChangeText={(processId) => onChange({ ...step, processId })}
          />
        ) : inputs.length > 0 ? (
          <Select
            value={named || NONE}
            onValueChange={(processFromInput) => onChange({ ...step, processFromInput })}
          >
            <SelectTrigger accessibilityLabel={PROCESS_EDITOR_COPY.processFromInputPick}>
              <SelectValue placeholder={PROCESS_EDITOR_COPY.processFromInputPick} />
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
        ) : (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {PROCESS_EDITOR_COPY.processFromInputNone}
          </Text>
        )}
      </View>
    </Field>
  )
}
