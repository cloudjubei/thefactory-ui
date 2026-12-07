import { Text, View } from 'react-native'
import type { ProjectChecksSelectionMode } from 'thefactory-tools/types'

import {
  PROCESS_EDITOR_COPY,
  processChecksModeChoices,
  processChecksPicker,
  withProcessCheckToggled,
  withProcessChecksMode,
  type ProcessStep,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

export type ProcessChecksPickProps = {
  step: ProcessStep
  /** The project's scanned check ids; `undefined` until the scan is read. */
  scannedIds: readonly string[] | undefined
  onChange: (next: ProcessStep) => void
}

/** Native peer of web's `ProcessChecksPick`: how a checks step picks its checks. */
export default function ProcessChecksPick({ step, scannedIds, onChange }: ProcessChecksPickProps) {
  const { theme } = useNativeTheme()
  const view = processChecksPicker(step, scannedIds)
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <Field label={PROCESS_EDITOR_COPY.checks}>
        <Select
          value={view.mode}
          onValueChange={(mode) =>
            onChange(withProcessChecksMode(step, mode as ProjectChecksSelectionMode))
          }
        >
          <SelectTrigger accessibilityLabel={PROCESS_EDITOR_COPY.checks}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {processChecksModeChoices().map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {view.options.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[1] }}>
          {view.options.map((option) => (
            <Button
              key={option.id}
              size="sm"
              variant={option.unknown ? 'danger' : option.picked ? 'primary' : 'secondary'}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: option.picked }}
              {...(option.unknown
                ? { accessibilityHint: PROCESS_EDITOR_COPY.checksUnknownHint }
                : {})}
              onPress={() => onChange(withProcessCheckToggled(step, option.id))}
            >
              {option.unknown ? `${option.id} · ${PROCESS_EDITOR_COPY.checksUnknown}` : option.id}
            </Button>
          ))}
        </View>
      ) : null}
      {view.hint ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.hint}</Text>
      ) : null}
    </View>
  )
}
