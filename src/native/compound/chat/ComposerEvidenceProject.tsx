import { Text, View } from 'react-native'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import { useProjectsOptional } from '../../../headless/contexts/ProjectsContext'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import {
  evidenceProjectOf,
  evidenceProjectOptions,
  withEvidenceProject,
} from '../../../headless/utils/chatRecordingView'
import {
  CHAT_RECORDING_NO_PROJECT_VALUE,
  CHAT_RECORDING_TEXT,
} from '../../../headless/utils/chatRecordingViewConstants'
import type { EvidenceProjectOption } from '../../../headless/utils/chatRecordingViewTypes'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

export interface ComposerEvidenceProjectProps {
  notes: readonly AppNote[]
  recordings: readonly ChatRecordingRef[]
  onChangeNotes?: (notes: AppNote[]) => void
  onChangeRecordings?: (recordings: ChatRecordingRef[]) => void
  /** The projects to choose from. Absent, the app's projects. */
  projects?: readonly EvidenceProjectOption[]
}

const valueOf = (id: string) => id || CHAT_RECORDING_NO_PROJECT_VALUE
const idOf = (value: string) => (value === CHAT_RECORDING_NO_PROJECT_VALUE ? '' : value)

/**
 * The project the notes and recordings of Overseer itself are about, changeable until Send and
 * stamped on each of them. Shown only while such evidence waits. Native peer of web's
 * `ComposerEvidenceProject`.
 */
export default function ComposerEvidenceProject({
  notes,
  recordings,
  onChangeNotes,
  onChangeRecordings,
  projects,
}: ComposerEvidenceProjectProps) {
  const { theme } = useNativeTheme()
  const known = useProjectsOptional()
  const current = evidenceProjectOf(notes, recordings)
  if (current === undefined) return null
  const options = evidenceProjectOptions(
    projects ?? known?.projects ?? [],
    current,
    known?.allProjects,
  )
  const editable = !!onChangeNotes || !!onChangeRecordings
  const choose = (value: string) => {
    const next = withEvidenceProject(notes, recordings, idOf(value))
    onChangeNotes?.(next.notes)
    onChangeRecordings?.(next.recordings)
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>
        {CHAT_RECORDING_TEXT.project}
      </Text>
      <View style={{ flex: 1, maxWidth: 260 }}>
        <Select value={valueOf(current)} onValueChange={choose}>
          <SelectTrigger
            size="sm"
            disabled={!editable}
            accessibilityLabel={CHAT_RECORDING_TEXT.projectLabel}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={valueOf(option.id)} value={valueOf(option.id)}>
                {option.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </View>
    </View>
  )
}
