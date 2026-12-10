import { Text, View } from 'react-native'

import {
  SIGN_OFF_FILE_TEXT,
  type SignOffFilePlace,
  type UseSignOffFiles,
} from '../../../../headless'
import type { ChatAttachmentFile } from '../../../../headless/api'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconAttach } from '../../../icons'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'

export type SignOffFileAddProps = {
  /** Where a file can go: one button each. Nothing shows without one, or without a picker. */
  places: readonly SignOffFilePlace[]
  files: UseSignOffFiles
  /** The app's file picker. */
  pickFiles?: () => Promise<ChatAttachmentFile[]>
}

/** Native peer of web's `SignOffFileAdd`: a file of the person's own added at a sign-off. */
export default function SignOffFileAdd({ places, files, pickFiles }: SignOffFileAddProps) {
  const { theme } = useNativeTheme()
  if (places.length === 0 || !pickFiles) return null
  const last = files.added.at(-1)
  const line = files.adding
    ? SIGN_OFF_FILE_TEXT.adding(files.adding)
    : last
      ? SIGN_OFF_FILE_TEXT.added(last.name)
      : undefined

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {places.map((place) => (
          <Button
            key={place.key}
            size="sm"
            variant="secondary"
            disabled={files.adding !== null}
            onPress={() => {
              void pickFiles()
                .catch((): ChatAttachmentFile[] => [])
                .then(([file]) => (file ? files.add(place.target, file) : undefined))
            }}
          >
            <IconAttach size={14} color={theme.text.secondary} />
            {place.label}
          </Button>
        ))}
      </View>
      {line ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontSize: 11.5, color: theme.text.secondary }}
        >
          {line}
        </Text>
      ) : null}
      {files.error ? <Alert variant="error">{files.error}</Alert> : null}
    </View>
  )
}
