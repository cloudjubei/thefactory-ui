import { toolsFileChipOwner, useProjectRef, type ToolsFileChipView } from '../../../headless'
import ProjectChip from './ProjectChip'
import RefChip from './RefChip'

export type ToolsFileChipProps = {
  file: ToolsFileChipView
  className?: string
}

/** A tools file: its owner's tools chip with the wrench, its path, and the commit it was read at once a run read it. */
export default function ToolsFileChip({ file, className }: ToolsFileChipProps) {
  const project = useProjectRef(file.toolsProjectId ?? '')
  const owner = toolsFileChipOwner(file, file.toolsProjectId ? project : undefined)
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${className ?? ''}`}>
      <ProjectChip label={owner} tools nonActionable />
      <span
        className="min-w-0 truncate font-mono text-[11.5px] text-(--text-secondary)"
        title={file.path}
      >
        {file.path}
      </span>
      {file.commit ? <RefChip value={file.commit} kind="commit" /> : null}
    </span>
  )
}
