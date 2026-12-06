import type { ProjectChecksSelectionMode } from 'thefactory-tools/types'

import {
  PROCESS_EDITOR_COPY,
  processChecksModeChoices,
  processChecksPicker,
  withProcessCheckToggled,
  withProcessChecksMode,
  type ProcessStep,
} from '../../../headless'
import { Chip } from '../../primitives/Chip'
import { NativeSelect } from '../../primitives/NativeSelect'

export type ProcessChecksPickProps = {
  step: ProcessStep
  /** The project's scanned check ids; `undefined` until the scan is read. */
  scannedIds: readonly string[] | undefined
  onChange: (next: ProcessStep) => void
}

/**
 * How a checks step picks its checks: the default battery, the battery plus or
 * without named checks, or only named ones. A named check the project lacks
 * stays shown, marked unknown, so the refused save explains itself.
 */
export default function ProcessChecksPick({ step, scannedIds, onChange }: ProcessChecksPickProps) {
  const view = processChecksPicker(step, scannedIds)
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-center gap-1 text-[11px]">
        {PROCESS_EDITOR_COPY.checks}
        <NativeSelect
          className="w-44"
          aria-label={PROCESS_EDITOR_COPY.checks}
          value={view.mode}
          onChange={(e) =>
            onChange(withProcessChecksMode(step, e.target.value as ProjectChecksSelectionMode))
          }
        >
          {processChecksModeChoices().map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </NativeSelect>
      </label>
      {view.options.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {view.options.map((option) => (
            <Chip
              key={option.id}
              size="sm"
              variant={option.unknown ? 'danger' : option.picked ? 'primary' : 'secondary'}
              aria-pressed={option.picked}
              {...(option.unknown ? { title: PROCESS_EDITOR_COPY.checksUnknownHint } : {})}
              onClick={() => onChange(withProcessCheckToggled(step, option.id))}
            >
              {option.unknown ? `${option.id} · ${PROCESS_EDITOR_COPY.checksUnknown}` : option.id}
            </Chip>
          ))}
        </div>
      ) : null}
      {view.hint ? <div className="text-[11px] text-(--text-secondary)">{view.hint}</div> : null}
    </div>
  )
}
