import { Text, View } from 'react-native'

import { useGitCredentials } from '../../../headless/contexts/GitCredentialsContext'
import { GIT_CREDENTIAL_SAVE_COPY } from '../../../headless/utils/gitCredentialConstants'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'

/**
 * Under a phone's git credentials list: the short line saying which
 * credential's save failed and was put back, with Try again. Nothing while
 * every save went through.
 */
export default function GitCredentialSaveError() {
  const { status } = useNativeTheme()
  const { saveError, retrySave } = useGitCredentials()
  if (!saveError) return null
  return (
    <View
      accessibilityRole="alert"
      style={{
        marginTop: 8,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <Text style={{ fontSize: 13, color: status.stuck.softFg }}>{saveError}</Text>
      <Button size="sm" variant="link" onPress={retrySave}>
        {GIT_CREDENTIAL_SAVE_COPY.tryAgain}
      </Button>
    </View>
  )
}
