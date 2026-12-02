import { useState } from 'react'
import { Text, View } from 'react-native'
import { PROVIDER_SIGN_IN_COPY, useProviderSignIn } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import { ConfirmDialog } from '../../primitives/Modal'

export type ProviderSignInRowProps = {
  /** The provider signed in to as the person, such as `aws`. */
  provider: string
  /** A border above it, below the row before it. */
  divided?: boolean
}

/** Native peer of web's `ProviderSignInRow`: who is signed in, until when, Sign in and Sign out. */
export default function ProviderSignInRow({ provider, divided = false }: ProviderSignInRowProps) {
  const { theme, status } = useNativeTheme()
  const { spec, available, view, signIn, signOut, starting, error } = useProviderSignIn(provider)
  const [asking, setAsking] = useState(false)
  if (!spec || (!available && view.kind === 'signed-out')) return null

  return (
    <View
      style={{
        gap: 8,
        padding: 16,
        ...(divided ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}),
      }}
    >
      <View>
        <Text
          style={{ fontSize: 16, fontWeight: '500', color: theme.text.primary }}
          numberOfLines={1}
        >
          {spec.name}
        </Text>
        <Text style={{ fontSize: 14, color: theme.text.secondary }} numberOfLines={1}>
          {view.line}
        </Text>
        {error ? <Text style={{ fontSize: 13, color: status.stuck.softFg }}>{error}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {view.kind !== 'signed-in' && available ? (
          <Button size="sm" loading={starting} onPress={() => signIn()}>
            {spec.action}
          </Button>
        ) : null}
        {view.kind !== 'signed-out' ? (
          <Button size="sm" variant="secondary" onPress={() => setAsking(true)}>
            {PROVIDER_SIGN_IN_COPY.signOut}
          </Button>
        ) : null}
      </View>
      <ConfirmDialog
        isOpen={asking}
        onClose={() => setAsking(false)}
        onConfirm={signOut}
        title={PROVIDER_SIGN_IN_COPY.signOutTitle(spec.name)}
        description={PROVIDER_SIGN_IN_COPY.signOutDescription(spec.name)}
        confirmLabel={PROVIDER_SIGN_IN_COPY.signOut}
        destructive
      />
    </View>
  )
}
