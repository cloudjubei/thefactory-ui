import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import { NPM_PROVIDER } from 'thefactory-tools/constants'
import {
  CONNECTION_KIND_COPY,
  NPM_ACCESS_TOKENS_DOCS_URL,
  NPM_CONNECTION_COPY as COPY,
  PROVIDER_OAUTH_COPY,
  extractErrorMessage,
  npmConnectionDraftOf,
  npmConnectionDraftProblem,
  npmSignInBody,
  npmSignInRegistryProblem,
  useProviderOAuthFlow,
  type NpmConnectionDraft,
  type ProviderOAuthActions,
  type ProviderOAuthState,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { SecretInput } from '../../primitives/SecretInput'

export type NpmConnectionFormProps = {
  /** Add a new one, or edit one held: its registry shown, its token kept unless typed. */
  editing?: { baseUrl?: string }
  /** npm's sign-in in the person's browser, scoped as the new connection is; absent offers the token alone. */
  signIn?: ProviderOAuthActions
  /** Start the sign-in in this state, for a fixed showcase state. */
  initialSignIn?: ProviderOAuthState
  onSubmit: (draft: NpmConnectionDraft) => Promise<unknown>
  onCancel: () => void
}

/**
 * Native peer of web's `NpmConnectionForm`: signed in through npm's page in
 * the device's browser, or an access token pasted from npm's token page, with
 * an optional registry for both.
 */
export default function NpmConnectionForm({
  editing,
  signIn: signInActions,
  initialSignIn,
  onSubmit,
  onCancel,
}: NpmConnectionFormProps) {
  const { theme } = useNativeTheme()
  const [draft, setDraft] = useState<NpmConnectionDraft>(
    editing ? npmConnectionDraftOf(editing) : { token: '', registry: '' },
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const signIn = useProviderOAuthFlow(signInActions, initialSignIn)
  const problem = npmConnectionDraftProblem(draft, { editing: !!editing })
  const offersSignIn = !editing && !!signInActions
  const waiting = signIn.step === 'starting' || signIn.step === 'open'
  const muted = { fontSize: 12.5, color: theme.text.secondary }
  const submit = async () => {
    setSaving(true)
    setError(null)
    try {
      await onSubmit(draft)
    } catch (err) {
      setError(extractErrorMessage(err, COPY.saveFailed))
    } finally {
      setSaving(false)
    }
  }

  if (offersSignIn && signIn.step === 'done') {
    return (
      <View style={{ gap: nativeSpace[3] }}>
        <Alert variant="info">{COPY.signedIn}</Alert>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <Button onPress={onCancel}>{COPY.done}</Button>
        </View>
      </View>
    )
  }

  const shownError = error ?? (offersSignIn ? signIn.error : null)
  return (
    <View style={{ gap: nativeSpace[3] }}>
      {shownError ? <Alert>{shownError}</Alert> : null}
      {offersSignIn ? (
        <>
          <View style={{ gap: nativeSpace[1] }}>
            <Button
              loading={signIn.step === 'starting'}
              disabled={npmSignInRegistryProblem(draft.registry) !== undefined}
              onPress={() =>
                void signIn.start(NPM_PROVIDER, npmSignInBody(draft.registry, undefined))
              }
            >
              {waiting ? COPY.waiting : COPY.signIn}
            </Button>
            <Text style={muted}>{waiting ? COPY.waitingHint : COPY.signInHint}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
            <View style={{ height: 1, flex: 1, backgroundColor: theme.border.subtle }} />
            <Text style={{ fontSize: 12, color: theme.text.muted }}>
              {PROVIDER_OAUTH_COPY.orDivider}
            </Text>
            <View style={{ height: 1, flex: 1, backgroundColor: theme.border.subtle }} />
          </View>
        </>
      ) : null}
      <Field label={COPY.token} hint={editing ? COPY.tokenEditHint : COPY.tokenHint}>
        <SecretInput
          value={draft.token}
          onChangeText={(token) => setDraft({ ...draft, token })}
          placeholder={COPY.tokenPlaceholder}
          accessibilityLabel={COPY.token}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </Field>
      {editing ? null : (
        <View style={{ gap: nativeSpace[1] }}>
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(NPM_ACCESS_TOKENS_DOCS_URL).catch(() => undefined)}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.accent.primary }}>
              {COPY.tokenLink}
            </Text>
          </Pressable>
          <Text style={muted}>{COPY.tokenHowTo}</Text>
        </View>
      )}
      <Field
        label={COPY.registry}
        hint={COPY.registryHint}
        error={draft.registry.trim() ? problem : undefined}
      >
        <Input
          value={draft.registry}
          onChangeText={(registry) => setDraft({ ...draft, registry })}
          placeholder={COPY.registryPlaceholder}
          accessibilityLabel={COPY.registry}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </Field>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
        <Button variant="outline" onPress={onCancel}>
          {CONNECTION_KIND_COPY.cancel}
        </Button>
        <Button
          variant={offersSignIn ? 'secondary' : 'primary'}
          disabled={problem !== undefined}
          loading={saving}
          onPress={() => void submit()}
        >
          {editing ? COPY.save : CONNECTION_KIND_COPY.add}
        </Button>
      </View>
    </View>
  )
}
