import { Text, View } from 'react-native'
import {
  SIGN_IN_SESSION_TEXT as TEXT,
  type RemoteBrowserState,
  type RemoteBrowserStore,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import Spinner from '../../primitives/Spinner'
import PageTypeRow from '../remoteBrowser/PageTypeRow'
import RemoteBrowserView from '../remoteBrowser/RemoteBrowserView'

export type SignInSessionPageProps = {
  state: RemoteBrowserState
  store: RemoteBrowserStore
}

/**
 * Native peer of [web's `SignInSessionPage`](../../../web/compound/signIn/SignInSessionPage.tsx):
 * a sign-in session's page, live, with no bar of its own. A phone has no keys
 * to press on a picture of a page, so a line under it types into whatever
 * field the person tapped: the text goes to the page when sent and is kept
 * nowhere, and it can be hidden as it is typed.
 */
export default function SignInSessionPage({ state, store }: SignInSessionPageProps) {
  const { theme } = useNativeTheme()
  const live = state.status === 'live'

  const over = state.status === 'ended'
  if (over && state.error)
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: nativeSpace[4],
          backgroundColor: theme.surface.muted,
        }}
      >
        <Alert>{state.error}</Alert>
      </View>
    )
  if (!state.shownId || over)
    return (
      <View
        accessibilityRole="progressbar"
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: nativeSpace[2],
          padding: nativeSpace[4],
          backgroundColor: theme.surface.muted,
        }}
      >
        <Spinner size={16} color={theme.text.muted} />
        <Text style={{ fontSize: 14, color: theme.text.secondary }}>
          {over ? TEXT.finishing : TEXT.opening}
        </Text>
      </View>
    )

  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <RemoteBrowserView state={state} store={store} toolbar={false} />
      <PageTypeRow live={live} onSend={(input) => void store.send(input)} />
    </View>
  )
}
