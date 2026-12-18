import { useState } from 'react'
import { TextInput } from 'react-native'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { NOTE_COMMENT_PADDING_VERTICAL } from './noteCommentInputConstants'

export interface NoteCommentInputProps {
  label: string
  value: string
  /** The least height, one line and its padding. */
  minHeight: number
  editable?: boolean
  onChangeText: (comment: string) => void
}

/** A note's comment box that grows with its text, so every line of the note shows. */
export default function NoteCommentInput({
  label,
  value,
  minHeight,
  editable = true,
  onChangeText,
}: NoteCommentInputProps) {
  const { theme } = useNativeTheme()
  const [contentHeight, setContentHeight] = useState(0)
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={APP_NOTE_TEXT.notePlaceholder}
      placeholderTextColor={theme.text.muted}
      multiline
      scrollEnabled={false}
      value={value}
      editable={editable}
      onChangeText={onChangeText}
      onContentSizeChange={(event) => {
        const next = Math.round(event.nativeEvent.contentSize.height)
        setContentHeight((now) => (now === next ? now : next))
      }}
      style={{
        height: Math.max(minHeight, contentHeight),
        minHeight,
        fontSize: 14,
        color: theme.text.primary,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: NOTE_COMMENT_PADDING_VERTICAL,
        backgroundColor: theme.surface.base,
      }}
    />
  )
}
