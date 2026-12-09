import { useState } from 'react'
import { View } from 'react-native'
import {
  CONNECTION_KIND_COPY,
  NPM_CONNECTION_COPY as COPY,
  extractErrorMessage,
  npmConnectionDraftOf,
  npmConnectionDraftProblem,
  type NpmConnectionDraft,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { SecretInput } from '../../primitives/SecretInput'

export type NpmConnectionFormProps = {
  /** Add a new one, or edit one held: its registry shown, its token kept unless typed. */
  editing?: { baseUrl?: string }
  onSubmit: (draft: NpmConnectionDraft) => Promise<unknown>
  onCancel: () => void
}

/** Native peer of web's `NpmConnectionForm`: an access token that can publish and an optional registry. */
export default function NpmConnectionForm({ editing, onSubmit, onCancel }: NpmConnectionFormProps) {
  const [draft, setDraft] = useState<NpmConnectionDraft>(
    editing ? npmConnectionDraftOf(editing) : { token: '', registry: '' },
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const problem = npmConnectionDraftProblem(draft, { editing: !!editing })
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
  return (
    <View style={{ gap: nativeSpace[3] }}>
      {error ? <Alert>{error}</Alert> : null}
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
        <Button disabled={problem !== undefined} loading={saving} onPress={() => void submit()}>
          {editing ? COPY.save : CONNECTION_KIND_COPY.add}
        </Button>
      </View>
    </View>
  )
}
