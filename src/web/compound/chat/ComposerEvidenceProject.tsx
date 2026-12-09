import type { ChatRecordingRef } from 'thefactory-tools/types'
import { useProjectsOptional } from '../../../headless/contexts/ProjectsContext'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import {
  evidenceProjectOf,
  evidenceProjectOptions,
  withEvidenceProject,
} from '../../../headless/utils/chatRecordingView'
import { CHAT_RECORDING_TEXT } from '../../../headless/utils/chatRecordingViewConstants'
import type { EvidenceProjectOption } from '../../../headless/utils/chatRecordingViewTypes'
import { NativeSelect } from '../../primitives/NativeSelect'

export type ComposerEvidenceProjectProps = {
  notes: readonly AppNote[]
  recordings: readonly ChatRecordingRef[]
  onChangeNotes?: (notes: AppNote[]) => void
  onChangeRecordings?: (recordings: ChatRecordingRef[]) => void
  /** The projects to choose from. Absent, the app's projects. */
  projects?: readonly EvidenceProjectOption[]
}

/**
 * The project the notes and recordings of Overseer itself are about, shown in the composer and
 * changeable until Send: it is stamped on each of them, so it travels with the message. Shown only
 * while such evidence waits; "None (Overseer itself)" when it is about no project.
 */
export default function ComposerEvidenceProject({
  notes,
  recordings,
  onChangeNotes,
  onChangeRecordings,
  projects,
}: ComposerEvidenceProjectProps) {
  const known = useProjectsOptional()
  const current = evidenceProjectOf(notes, recordings)
  if (current === undefined) return null
  const options = evidenceProjectOptions(
    projects ?? known?.projects ?? [],
    current,
    known?.allProjects,
  )
  const editable = !!onChangeNotes || !!onChangeRecordings
  const choose = (projectId: string) => {
    const next = withEvidenceProject(notes, recordings, projectId)
    onChangeNotes?.(next.notes)
    onChangeRecordings?.(next.recordings)
  }
  return (
    <label className="flex items-center gap-2 px-2.5 pt-2 text-[12px] text-(--text-secondary)">
      {CHAT_RECORDING_TEXT.project}
      <NativeSelect
        size="sm"
        aria-label={CHAT_RECORDING_TEXT.projectLabel}
        value={current}
        disabled={!editable}
        onChange={(event) => choose(event.target.value)}
        className="h-7 w-auto max-w-[240px] text-[12px]"
      >
        {options.map((option) => (
          <option key={option.id || 'none'} value={option.id}>
            {option.title}
          </option>
        ))}
      </NativeSelect>
    </label>
  )
}
