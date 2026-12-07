import { Text, View } from 'react-native'
import { DEPLOYMENT_NOT_NOW, needsProviderSignIn, useProviderSignIn } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'

export type DeploymentSignInAskProps = {
  provider: string
  title: string
  line: string
  note?: string
  region?: string
  onDismiss?: () => void
}

/** Native peer of web's `DeploymentSignInAsk`: a deployment asking the person to sign in. */
export default function DeploymentSignInAsk({
  provider,
  title,
  line,
  note,
  region,
  onDismiss,
}: DeploymentSignInAskProps) {
  const { theme, status } = useNativeTheme()
  const signIn = useProviderSignIn(provider)
  const offered = !!signIn.spec && signIn.available
  return (
    <View
      style={{
        gap: 6,
        padding: 12,
        borderWidth: 1,
        borderRadius: nativeRadii[3],
        borderColor: status.on_hold.softBorder,
        backgroundColor: status.on_hold.softBg,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>{title}</Text>
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>{line}</Text>
      {note ? <Text style={{ fontSize: 11, color: theme.text.muted }}>{note}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {offered && signIn.spec ? (
          <Button
            variant={needsProviderSignIn(signIn.view) || !onDismiss ? 'primary' : 'secondary'}
            size="sm"
            loading={signIn.starting}
            onPress={() => signIn.signIn(region)}
          >
            {signIn.spec.action}
          </Button>
        ) : null}
        {onDismiss ? (
          <Button variant="ghost" size="sm" onPress={onDismiss}>
            {DEPLOYMENT_NOT_NOW}
          </Button>
        ) : null}
      </View>
      {signIn.error ? (
        <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{signIn.error}</Text>
      ) : null}
    </View>
  )
}
