import { Text } from 'react-native'

import { useOptionalProviderConnections } from '../../../headless/contexts/ProviderConnectionsContext'
import { gitCredentialTokenRow } from '../../../headless/utils/gitCredentialToken'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type GitCredentialTokenLinesProps = {
  credential: { name: string; hasToken: boolean; tokenConnectionId?: string }
}

/**
 * What a git credential's row on a phone says of its token, under its host:
 * the connection it takes it from, and why pushes fail when they do. Nothing
 * for a credential that holds its own token.
 */
export default function GitCredentialTokenLines({ credential }: GitCredentialTokenLinesProps) {
  const { theme, status } = useNativeTheme()
  const connections = useOptionalProviderConnections()?.connections ?? []
  const { line, problem } = gitCredentialTokenRow(credential, connections)
  return (
    <>
      {line ? (
        <Text numberOfLines={1} style={{ fontSize: 13, color: theme.text.secondary }}>
          {line}
        </Text>
      ) : null}
      {problem ? (
        <Text accessibilityRole="alert" style={{ fontSize: 13, color: status.stuck.softFg }}>
          {problem}
        </Text>
      ) : null}
    </>
  )
}
