import { Text } from 'react-native'
import { red } from '../../../tokens/colors'

export interface RemoteBrowserRecordingNoticeProps {
  /** `remoteBrowserRecordingNotice(state.recording)`: given only once a recording stopped at its cap. */
  text: string
}

/** The pointing bar's line once a recording stopped by itself. Native peer of web's `RemoteBrowserRecordingNotice`. */
export default function RemoteBrowserRecordingNotice({ text }: RemoteBrowserRecordingNoticeProps) {
  return (
    <Text accessibilityLiveRegion="polite" style={{ fontSize: 12, color: red[700] }}>
      {text}
    </Text>
  )
}
