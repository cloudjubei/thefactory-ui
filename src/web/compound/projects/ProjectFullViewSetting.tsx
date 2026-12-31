import {
  PROJECT_VIEW_COPY,
  projectViewChoice,
  useProjects,
  useProjectViews,
  type ProjectViewFlags,
} from '../../../headless'
import { Switch } from '../../primitives/Switch'

export type ProjectFullViewSettingPanelProps = {
  full: boolean
  onChange: (full: boolean) => void
}

export function ProjectFullViewSettingPanel({ full, onChange }: ProjectFullViewSettingPanelProps) {
  return (
    <section className="flex max-w-2xl items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">{PROJECT_VIEW_COPY.fullView}</h3>
        <p className="text-sm text-(--text-secondary)">{PROJECT_VIEW_COPY.fullViewHint}</p>
      </div>
      <Switch checked={full} onCheckedChange={onChange} ariaLabel={PROJECT_VIEW_COPY.fullView} />
    </section>
  )
}

export type ProjectFullViewSettingProps = { projectId: string }

/** Full view, in the Settings of a project made from a template; nothing for any other project. */
export default function ProjectFullViewSetting({ projectId }: ProjectFullViewSettingProps) {
  const { projects } = useProjects()
  const { viewOf, setView } = useProjectViews()
  const project = projects.find((p) => p.id === projectId)
  if (projectViewChoice(project?.metadata as ProjectViewFlags) !== 'setting') return null
  return (
    <ProjectFullViewSettingPanel
      full={viewOf(project) === 'dev'}
      onChange={(full) => setView(projectId, full ? 'dev' : 'template')}
    />
  )
}
