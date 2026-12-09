import { useState } from 'react'
import {
  CONNECTION_KIND_COPY,
  NPM_CONNECTION_COPY as COPY,
  extractErrorMessage,
  npmConnectionDraftOf,
  npmConnectionDraftProblem,
  type NpmConnectionDraft,
} from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { SecretInput } from '../SecretInput'

export type NpmConnectionFormProps = {
  /** Add a new one, or edit one held: its registry shown, its token kept unless typed. */
  editing?: { baseUrl?: string }
  onSubmit: (draft: NpmConnectionDraft) => Promise<unknown>
  onCancel: () => void
}

/** The npm connection: an access token that can publish and an optional registry. */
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
    <div className="flex flex-col gap-3">
      {error ? <Alert>{error}</Alert> : null}
      <Field label={COPY.token} hint={editing ? COPY.tokenEditHint : COPY.tokenHint}>
        <SecretInput
          value={draft.token}
          onChange={(e) => setDraft({ ...draft, token: e.target.value })}
          placeholder={COPY.tokenPlaceholder}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      <Field
        label={COPY.registry}
        hint={COPY.registryHint}
        error={draft.registry.trim() ? problem : undefined}
      >
        <Input
          value={draft.registry}
          onChange={(e) => setDraft({ ...draft, registry: e.target.value })}
          placeholder={COPY.registryPlaceholder}
          spellCheck={false}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          {CONNECTION_KIND_COPY.cancel}
        </Button>
        <Button disabled={problem !== undefined} loading={saving} onClick={() => void submit()}>
          {editing ? COPY.save : CONNECTION_KIND_COPY.add}
        </Button>
      </div>
    </div>
  )
}
