import type { MachineCheckLimitsControls } from '../../../headless/hooks/useMachineCheckLimits'
import { MACHINE_CHECK_LIMITS_COPY } from '../../../headless/utils/machineCheckLimitsConstants'
import type { MachineCheckLimitRow } from '../../../headless/utils/machineCheckLimitsTypes'
import { IconSave } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import Surface from '../../primitives/Surface'

export type MachineCheckLimitsPanelProps = MachineCheckLimitsControls

type RowProps = Pick<MachineCheckLimitsControls, 'onChange' | 'onSave' | 'onReset'> & {
  row: MachineCheckLimitRow
}

function LimitRow({ row, onChange, onSave, onReset }: RowProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Field label={row.fieldLabel} {...(row.error ? { error: row.error } : { hint: row.what })}>
        <Input
          value={row.text}
          invalid={Boolean(row.error)}
          inputMode="decimal"
          aria-label={row.label}
          onChange={(event) => onChange(row.key, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && row.canSave) onSave(row.key)
          }}
        />
      </Field>
      <div className="flex min-h-8 items-center gap-2">
        <span className="text-xs text-(--text-secondary)">{row.sourceText}</span>
        {row.canReset ? (
          <Button type="button" variant="link" size="sm" onClick={() => onReset(row.key)}>
            {MACHINE_CHECK_LIMITS_COPY.reset}
          </Button>
        ) : null}
        <span className="flex-1" />
        <Button
          type="button"
          variant="secondary"
          size="icon"
          title={MACHINE_CHECK_LIMITS_COPY.save}
          aria-label={`${MACHINE_CHECK_LIMITS_COPY.save} ${row.label}`}
          loading={row.saving}
          disabled={!row.canSave}
          onClick={() => onSave(row.key)}
        >
          <IconSave className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

/** Checks on this machine: six limits, each with what it does, where it comes from and the way back to its default. */
export default function MachineCheckLimitsPanel({
  rows,
  loading,
  readError,
  saveError,
  onChange,
  onSave,
  onReset,
}: MachineCheckLimitsPanelProps) {
  return (
    <Surface className="flex flex-col gap-4 p-4">
      <h2 className="text-xl font-semibold">{MACHINE_CHECK_LIMITS_COPY.title}</h2>
      <p className="text-[12px] text-(--text-secondary)">{MACHINE_CHECK_LIMITS_COPY.lead}</p>
      {loading && rows.length === 0 ? (
        <div className="text-sm text-(--text-secondary)">{MACHINE_CHECK_LIMITS_COPY.loading}</div>
      ) : null}
      {readError ? <Alert variant="error">{readError}</Alert> : null}
      {saveError ? <Alert variant="error">{saveError}</Alert> : null}
      {rows.map((row) => (
        <LimitRow key={row.key} row={row} onChange={onChange} onSave={onSave} onReset={onReset} />
      ))}
    </Surface>
  )
}
