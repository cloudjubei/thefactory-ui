import type { ReactNode } from 'react'

import { useProjectRef } from '../../../headless'
import ProjectChip from './ProjectChip'

export type ProjectNameProps = {
  projectId: string
  /** How the place shows any other project; its id when left out. */
  children?: ReactNode
  className?: string
}

/** A project named where it is shown: an owner's tools always as the tools chip with the wrench, never by id. */
export default function ProjectName({ projectId, children, className }: ProjectNameProps) {
  const ref = useProjectRef(projectId)
  if (ref.tools) return <ProjectChip label={ref.label} tools nonActionable className={className} />
  return <span className={className}>{children ?? projectId}</span>
}
