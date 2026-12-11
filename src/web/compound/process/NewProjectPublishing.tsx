import { useState } from 'react'

import {
  GROUP_PLAN_PUBLISHING_COPY,
  type GroupPlanPublishingChip,
  type GroupPlanPublishingField,
} from '../../../headless'
import SegmentedControl from '../../primitives/SegmentedControl'

export type NewProjectPublishingProps = {
  chips: readonly GroupPlanPublishingChip[]
  /** Changes one choice; the chips read only when unset. */
  onChoose?: (field: GroupPlanPublishingField, value: string) => void
  /** The chip shown open at first, as a tap would open it. */
  initialOpen?: GroupPlanPublishingField
}

/**
 * A planned new project's repository visibility, licence and npm access as
 * chips; a chip the person may change opens its choices in place, and the
 * one picked shows at once. Native peer: `native/compound/process/NewProjectPublishing`.
 */
export default function NewProjectPublishing({
  chips,
  onChoose,
  initialOpen,
}: NewProjectPublishingProps) {
  const [open, setOpen] = useState<GroupPlanPublishingField | undefined>(
    onChoose ? initialOpen : undefined,
  )
  const opened = chips.find((c) => c.field === open)
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
        {chips.map((chip) =>
          onChoose ? (
            <button
              key={chip.field}
              type="button"
              aria-expanded={open === chip.field}
              aria-label={GROUP_PLAN_PUBLISHING_COPY.change(
                GROUP_PLAN_PUBLISHING_COPY.fields[chip.field],
              )}
              onClick={() => setOpen(open === chip.field ? undefined : chip.field)}
              className={`chip ${open === chip.field ? 'chip--ok' : 'chip--none'}`}
              data-publishing={chip.field}
            >
              {chip.label}
            </button>
          ) : (
            <span key={chip.field} className="chip chip--none" data-publishing={chip.field}>
              {chip.label}
            </span>
          ),
        )}
      </div>
      {opened && onChoose ? (
        <SegmentedControl
          className="self-start"
          size="sm"
          ariaLabel={GROUP_PLAN_PUBLISHING_COPY.fields[opened.field]}
          options={opened.options.filter((o) => !o.disabled)}
          value={opened.value}
          onChange={(value) => {
            onChoose(opened.field, value)
            setOpen(undefined)
          }}
        />
      ) : null}
    </div>
  )
}
