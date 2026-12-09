import { Text, View } from 'react-native'

import type { MachineCheckLimitsControls } from '../../../headless/hooks/useMachineCheckLimits'
import { MACHINE_CHECK_LIMITS_COPY } from '../../../headless/utils/machineCheckLimitsConstants'
import type { MachineCheckLimitRow } from '../../../headless/utils/machineCheckLimitsTypes'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconSave } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'

export type MachineCheckLimitsPanelProps = MachineCheckLimitsControls

type RowProps = Pick<MachineCheckLimitsControls, 'onChange' | 'onSave' | 'onReset'> & {
  row: MachineCheckLimitRow
}

function LimitRow({ row, onChange, onSave, onReset }: RowProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <Field label={row.fieldLabel} {...(row.error ? { error: row.error } : { hint: row.what })}>
        <Input
          value={row.text}
          invalid={Boolean(row.error)}
          keyboardType="decimal-pad"
          accessibilityLabel={row.label}
          returnKeyType="done"
          onChangeText={(text) => onChange(row.key, text)}
          onSubmitEditing={() => {
            if (row.canSave) onSave(row.key)
          }}
        />
      </Field>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          minHeight: 32,
        }}
      >
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.sourceText}</Text>
        {row.canReset ? (
          <Button variant="link" size="sm" onPress={() => onReset(row.key)}>
            {MACHINE_CHECK_LIMITS_COPY.reset}
          </Button>
        ) : null}
        <View style={{ flex: 1 }} />
        <Button
          variant="secondary"
          size="icon"
          accessibilityLabel={`${MACHINE_CHECK_LIMITS_COPY.save} ${row.label}`}
          loading={row.saving}
          disabled={!row.canSave}
          onPress={() => onSave(row.key)}
        >
          <IconSave size={16} />
        </Button>
      </View>
    </View>
  )
}

/** Native peer of web's `MachineCheckLimitsPanel`: the same rows, states and wording. */
export default function MachineCheckLimitsPanel({
  rows,
  loading,
  readError,
  saveError,
  onChange,
  onSave,
  onReset,
}: MachineCheckLimitsPanelProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: nativeSpace[6] }}>
      <View style={{ gap: 2 }}>
        <Text style={{ fontSize: 18, fontWeight: '600', color: theme.text.primary }}>
          {MACHINE_CHECK_LIMITS_COPY.title}
        </Text>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {MACHINE_CHECK_LIMITS_COPY.lead}
        </Text>
      </View>
      {loading && rows.length === 0 ? (
        <Text style={{ fontSize: 14, color: theme.text.secondary }}>
          {MACHINE_CHECK_LIMITS_COPY.loading}
        </Text>
      ) : null}
      {readError ? <Alert variant="error">{readError}</Alert> : null}
      {saveError ? <Alert variant="error">{saveError}</Alert> : null}
      {rows.map((row) => (
        <LimitRow key={row.key} row={row} onChange={onChange} onSave={onSave} onReset={onReset} />
      ))}
    </View>
  )
}
