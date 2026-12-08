import type { ReactNode } from 'react'
import { TOOL_STEPS_LABEL } from '../../../headless/utils/toolStepGroupsConstants'
import FoldLine from '../FoldLine'

export type ToolStepsFoldProps = {
  /** How many tool-call rows this line stands for. */
  count: number
  /** Those rows, shown once the line is opened. */
  children: ReactNode
}

/**
 * Consecutive tool-call rows drawn as one "N steps" line. Closed until the
 * line is pressed, then the rows it stands for. Native peer of web's
 * `ToolStepsFold`.
 */
export default function ToolStepsFold({ count, children }: ToolStepsFoldProps) {
  return <FoldLine label={TOOL_STEPS_LABEL(count)}>{children}</FoldLine>
}
