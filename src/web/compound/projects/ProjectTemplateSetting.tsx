import { useProjectTemplateSetting } from '../../../headless'
import Alert from '../../primitives/Alert'
import ProjectTemplateField from './ProjectTemplateField'

export type ProjectTemplateSettingProps = { projectId: string }

/** A template's tabs, picked by its developer in the project's Settings; nothing for any other project. */
export default function ProjectTemplateSetting({ projectId }: ProjectTemplateSettingProps) {
  const { metadata, error, change } = useProjectTemplateSetting(projectId)
  if (!metadata) return null
  return (
    <section className="flex max-w-2xl flex-col gap-3">
      <ProjectTemplateField metadata={metadata} onChange={change} />
      {error ? <Alert variant="error">{error}</Alert> : null}
    </section>
  )
}
