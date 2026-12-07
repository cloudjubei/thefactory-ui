import type { ReactNode } from 'react'
import { Text, type StyleProp, type TextStyle } from 'react-native'

import { useProjectRef } from '../../../headless'
import ProjectChip from './ProjectChip'

export type ProjectNameProps = {
  projectId: string
  /** How the place shows any other project; its id when left out. */
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

/** Native peer of web's `ProjectName`: an owner's tools always as the tools chip, never by id. */
export default function ProjectName({ projectId, children, style }: ProjectNameProps) {
  const ref = useProjectRef(projectId)
  if (ref.tools) return <ProjectChip label={ref.label} tools nonActionable />
  return <Text style={style}>{children ?? projectId}</Text>
}
