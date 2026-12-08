import type { PlanGateFieldView } from '../../../../headless'
import PlanGateFieldDetail from '../../process/PlanGateFieldDetail'

export type StoryPlanFieldBoxesProps = {
  fields: PlanGateFieldView[]
}

/**
 * What a plan changes on a feature, a box per field side by side: what it was,
 * struck through, and what it is now. Native peer: `native/compound/stories/storyPlan/StoryPlanFieldBoxes`.
 */
export default function StoryPlanFieldBoxes({ fields }: StoryPlanFieldBoxesProps) {
  return (
    <div className="grid max-w-[720px] grid-cols-1 gap-2.5 sm:grid-cols-2">
      {fields.map((field) => (
        <div
          key={field.field}
          className="flex min-w-0 flex-col gap-1 rounded-md px-2.5 py-2"
          style={{ background: 'var(--surface-base)', border: '1px solid var(--border-subtle)' }}
        >
          <span className="text-[12.5px] font-semibold text-(--text-primary)">{field.label}</span>
          <PlanGateFieldDetail field={field} isNew={false} />
        </div>
      ))}
    </div>
  )
}
