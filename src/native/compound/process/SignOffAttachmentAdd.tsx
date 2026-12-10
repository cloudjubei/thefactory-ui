import { useState } from 'react'
import { Text, View } from 'react-native'
import {
  SIGN_OFF_ATTACHMENTS_TEXT as copy,
  ticketUpdateCardFile,
  type SignOffFilePlace,
  type TicketUpdateCardFile,
  type UseSignOffFiles,
} from '../../../headless'
import type { ChatAttachmentFile } from '../../../headless/api'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconPlus } from '../../icons'
import { Button } from '../../primitives/Button'
import SignOffAttachmentTile from './SignOffAttachmentTile'
import SignOffFileAdd from './signoff/SignOffFileAdd'

/** Where a file from the person's device is filed, the filing, and the app's file picker. */
export type SignOffAttachmentUpload = {
  places: readonly SignOffFilePlace[]
  files: UseSignOffFiles
  pickFiles?: () => Promise<ChatAttachmentFile[]>
}

export type SignOffAttachmentAddProps = {
  /** What was filed for this work and is not attached: each a tile to attach. */
  filed: readonly TicketUpdateCardFile[]
  onAttach: (file: TicketUpdateCardFile) => void
  /** Where a file from the person's device is filed, the filing and the app's picker: with them, it can be added too. */
  upload?: SignOffAttachmentUpload
  /** Starts open, as a showcase state shows it. */
  defaultOpen?: boolean
}

/**
 * Native peer of web's `SignOffAttachmentAdd`: Add opens what was filed for
 * this work and is not attached — each tile with Attach in its corner — and
 * one from the device, filed as the person's and attached once it is in.
 */
export default function SignOffAttachmentAdd({
  filed,
  onAttach,
  upload,
  defaultOpen = false,
}: SignOffAttachmentAddProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(defaultOpen)
  if (!open) {
    return (
      <View style={{ alignSelf: 'flex-start' }}>
        <Button size="sm" variant="secondary" onPress={() => setOpen(true)}>
          <IconPlus size={14} color={theme.text.secondary} />
          {copy.add}
        </Button>
      </View>
    )
  }
  const files: UseSignOffFiles | undefined = upload
    ? {
        ...upload.files,
        add: async (target, file) => {
          const added = await upload.files.add(target, file)
          if (added) onAttach(ticketUpdateCardFile(added))
          return added
        },
      }
    : undefined
  const label = { fontSize: 12, fontWeight: '500' as const, color: theme.text.secondary }
  return (
    <View
      style={{
        gap: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
      }}
    >
      <Text style={label}>{copy.filed}</Text>
      {filed.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 }}>
          {filed.map((file) => (
            <SignOffAttachmentTile
              key={file.key}
              file={file}
              actions={
                <Button
                  size="icon"
                  variant="primary"
                  onPress={() => onAttach(file)}
                  accessibilityLabel={copy.addOne(file.name)}
                >
                  <IconPlus size={16} color="#fff" />
                </Button>
              }
            />
          ))}
        </View>
      ) : (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{copy.noneFiled}</Text>
      )}
      {upload && files ? (
        <View style={{ gap: 4 }}>
          <Text style={label}>{copy.fromDisk}</Text>
          <SignOffFileAdd
            places={upload.places}
            files={files}
            {...(upload.pickFiles ? { pickFiles: upload.pickFiles } : {})}
          />
        </View>
      ) : null}
      <View style={{ alignSelf: 'flex-start' }}>
        <Button size="sm" variant="secondary" onPress={() => setOpen(false)}>
          {copy.close}
        </Button>
      </View>
    </View>
  )
}
