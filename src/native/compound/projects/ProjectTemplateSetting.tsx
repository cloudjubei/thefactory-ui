import { View } from 'react-native'
import { useProjectTemplateSetting } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import Alert from '../../primitives/Alert'
import ProjectTemplateField from './ProjectTemplateField'

export type ProjectTemplateSettingProps = { projectId: string }

/** Native peer of the web `ProjectTemplateSetting`. */
export default function ProjectTemplateSetting({ projectId }: ProjectTemplateSettingProps) {
  const { metadata, error, change } = useProjectTemplateSetting(projectId)
  if (!metadata) return null
  return (
    <View style={{ gap: nativeSpace[4] }}>
      <ProjectTemplateField metadata={metadata} onChange={change} />
      {error ? <Alert variant="error">{error}</Alert> : null}
    </View>
  )
}
