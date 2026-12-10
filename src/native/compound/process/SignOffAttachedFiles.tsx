import { Text, View } from 'react-native'
import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  withAttaching,
  type TicketUpdateCardFile,
} from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconDelete } from '../../icons'
import { Button } from '../../primitives/Button'
import SignOffAttachmentAdd, { type SignOffAttachmentAddProps } from './SignOffAttachmentAdd'
import SignOffAttachmentTile from './SignOffAttachmentTile'

export type SignOffAttachedFilesProps = {
  attachments: { label: string; files: readonly TicketUpdateCardFile[] }
  /** Takes one out of the post; without it the files are only shown. */
  onRemove?: (file: TicketUpdateCardFile) => void
  /** The files being taken out, gone at once. */
  removing?: ReadonlySet<string>
  /** The files being attached, shown at once. */
  attaching?: readonly TicketUpdateCardFile[]
  /** The attached files nothing in the message's words speaks of: each flagged in red. */
  uncited?: ReadonlySet<string>
  /** Add another: from what was filed, or from the device. */
  add?: SignOffAttachmentAddProps
}

function RemoveButton({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <Button variant="danger" size="icon" onPress={onRemove} accessibilityLabel={copy.remove(name)}>
      <IconDelete size={16} />
    </Button>
  )
}

/**
 * Native peer of web's `SignOffAttachedFiles`: the files a Slack post goes out
 * with, each as the same small tile, which opens full screen when tapped, with
 * the delete button in its corner when it can be taken out; one attached shows
 * at once, one the words do not speak of is flagged in red. With `add`, Add follows.
 */
export default function SignOffAttachedFiles({
  attachments,
  onRemove,
  removing,
  attaching,
  uncited,
  add,
}: SignOffAttachedFilesProps) {
  const { theme } = useNativeTheme()
  const files = withAttaching(attachments.files, attaching ?? [], removing ?? new Set())
  if (files.length === 0 && !add) return null
  return (
    <View style={{ gap: 6 }}>
      {files.length > 0 ? (
        <>
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{attachments.label}</Text>
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 }}
          >
            {files.map((file) => (
              <SignOffAttachmentTile
                key={file.key}
                file={file}
                uncited={uncited?.has(file.evidenceId) === true}
                {...(onRemove
                  ? { actions: <RemoveButton name={file.name} onRemove={() => onRemove(file)} /> }
                  : {})}
              />
            ))}
          </View>
        </>
      ) : null}
      {add ? <SignOffAttachmentAdd {...add} /> : null}
    </View>
  )
}
