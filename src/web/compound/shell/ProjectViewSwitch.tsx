import { PROJECT_VIEW_COPY, PROJECT_VIEW_OPTIONS, type ProjectView } from '../../../headless'
import { IconCode, IconEye } from '../../icons'
import SegmentedControl from '../../primitives/SegmentedControl'

export type ProjectViewSwitchProps = {
  view: ProjectView
  onChange: (view: ProjectView) => void
  /** In the narrow rail: the two options stacked, as icons named in their tooltips. */
  collapsed?: boolean
}

const ICONS: Record<ProjectView, typeof IconCode> = { dev: IconCode, template: IconEye }

/** Dev / Template at the very top of the sidebar, for the developer of a template. */
export default function ProjectViewSwitch({
  view,
  onChange,
  collapsed = false,
}: ProjectViewSwitchProps) {
  return (
    <div className={`shrink-0 pt-3 ${collapsed ? 'flex justify-center' : 'px-3'}`}>
      <SegmentedControl
        size="sm"
        ariaLabel={PROJECT_VIEW_COPY.switchLabel}
        className={collapsed ? 'flex-col' : 'w-full [&>button]:flex-1'}
        hideLabels={collapsed}
        value={view}
        onChange={(next) => onChange(next as ProjectView)}
        options={PROJECT_VIEW_OPTIONS.map(({ value, label }) => {
          const Icon = ICONS[value]
          return { value, label, ...(collapsed ? { icon: <Icon /> } : {}) }
        })}
      />
      {collapsed ? null : (
        <p className="mt-1 text-xs text-(--text-secondary)">{PROJECT_VIEW_COPY.hint[view]}</p>
      )}
    </div>
  )
}
