import { useMemo } from 'react'
import { Text, View } from 'react-native'
import {
  SIGN_OFF_ATTACHMENT_VIDEO_VIEW,
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  shownAttachments,
  useSignOffAttachmentMedia,
  type TicketUpdateCardFile,
} from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconDelete } from '../../icons'
import { Button } from '../../primitives/Button'
import AttachmentFileChip from '../chat/AttachmentFileChip'
import type { NativeAttachmentImages } from '../chat/chatNativeTypes'
import SentImageAttachment from '../chat/SentImageAttachment'
import SentVideoAttachment from '../chat/SentVideoAttachment'

export type SignOffAttachedFilesProps = {
  attachments: { label: string; files: readonly TicketUpdateCardFile[] }
  /** Takes one out of the post; without it the files are only shown. */
  onRemove?: (file: TicketUpdateCardFile) => void
  /** The files being taken out, gone at once. */
  removing?: ReadonlySet<string>
}

function RemoveButton({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <Button variant="danger" size="icon" onPress={onRemove} accessibilityLabel={copy.remove(name)}>
      <IconDelete size={16} />
    </Button>
  )
}

function AttachedFile({
  file,
  onRemove,
}: {
  file: TicketUpdateCardFile
  onRemove?: (file: TicketUpdateCardFile) => void
}) {
  const { media, videoSource } = useSignOffAttachmentMedia(file.link)
  const imageUrl = media.kind === 'image' ? media.url : undefined
  const images = useMemo<NativeAttachmentImages>(
    () => ({ sourceOf: () => (imageUrl ? { uri: imageUrl } : undefined) }),
    [imageUrl],
  )
  const remove = onRemove ? (
    <RemoveButton name={file.name} onRemove={() => onRemove(file)} />
  ) : undefined
  if (file.kind === 'image') {
    return (
      <SentImageAttachment
        path={file.evidenceId}
        name={file.name}
        images={images}
        compact
        {...(remove ? { actions: remove } : {})}
      />
    )
  }
  if (file.kind === 'video') {
    return (
      <SentVideoAttachment
        name={file.name}
        view={SIGN_OFF_ATTACHMENT_VIDEO_VIEW}
        source={videoSource}
        fullscreenOnTap
        {...(remove ? { actions: remove } : {})}
      />
    )
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
      <AttachmentFileChip path={file.name} name={file.name} />
      {remove}
    </View>
  )
}

/**
 * Native peer of web's `SignOffAttachedFiles`: the files a Slack post goes out
 * with, as the chat shows its own — a picture's thumbnail opening full size, a
 * recording's player, any other file's chip — each with the delete button
 * when it can be taken out.
 */
export default function SignOffAttachedFiles({
  attachments,
  onRemove,
  removing,
}: SignOffAttachedFilesProps) {
  const { theme } = useNativeTheme()
  const files = removing ? shownAttachments(attachments.files, removing) : attachments.files
  if (files.length === 0) return null
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12, color: theme.text.muted }}>{attachments.label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 }}>
        {files.map((file) => (
          <AttachedFile key={file.key} file={file} {...(onRemove ? { onRemove } : {})} />
        ))}
      </View>
    </View>
  )
}
