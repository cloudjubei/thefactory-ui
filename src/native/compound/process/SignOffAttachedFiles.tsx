import { Text, View } from 'react-native'
import type { TicketUpdateCardFile } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import EvidenceReferenceChip from '../chips/EvidenceReferenceChip'

export type SignOffAttachedFilesProps = {
  attachments: { label: string; files: readonly TicketUpdateCardFile[] }
}

/**
 * Native peer of web's `SignOffAttachedFiles`: the files a Slack post goes out
 * with, each as its evidence chip, which opens a screenshot large or plays a
 * recording when pressed.
 */
export default function SignOffAttachedFiles({ attachments }: SignOffAttachedFilesProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <Text style={{ fontSize: 12, color: theme.text.muted }}>{attachments.label}</Text>
      {attachments.files.map((file) => (
        <EvidenceReferenceChip key={file.key} link={file.link} />
      ))}
    </View>
  )
}
