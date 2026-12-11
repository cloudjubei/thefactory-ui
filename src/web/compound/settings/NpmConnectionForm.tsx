import { useState } from 'react'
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
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { SecretInput } from '../SecretInput'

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

const MUTED = 'm-0 text-[12.5px] text-(--text-secondary)'

/**
 * The npm connection: signed in through npm's page in the person's browser,
 * or an access token that can publish pasted from npm's token page, with an
 * optional registry for both.
 */
export default function NpmConnectionForm({
  editing,
  signIn: signInActions,
  initialSignIn,
  onSubmit,
  onCancel,
}: NpmConnectionFormProps) {
  const [draft, setDraft] = useState<NpmConnectionDraft>(
    editing ? npmConnectionDraftOf(editing) : { token: '', registry: '' },
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const signIn = useProviderOAuthFlow(signInActions, initialSignIn)
  const problem = npmConnectionDraftProblem(draft, { editing: !!editing })
  const offersSignIn = !editing && !!signInActions
  const waiting = signIn.step === 'starting' || signIn.step === 'open'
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
      <div className="flex flex-col gap-3">
        <Alert variant="info">{COPY.signedIn}</Alert>
        <div className="flex justify-end">
          <Button onClick={onCancel}>{COPY.done}</Button>
        </div>
      </div>
    )
  }

  const shownError = error ?? (offersSignIn ? signIn.error : null)
  return (
    <div className="flex flex-col gap-3">
      {shownError ? <Alert>{shownError}</Alert> : null}
      {offersSignIn ? (
        <>
          <div className="flex flex-col gap-1">
            <Button
              loading={signIn.step === 'starting'}
              disabled={npmSignInRegistryProblem(draft.registry) !== undefined}
              onClick={() =>
                void signIn.start(NPM_PROVIDER, npmSignInBody(draft.registry, undefined))
              }
            >
              {waiting ? COPY.waiting : COPY.signIn}
            </Button>
            <p className={MUTED}>{waiting ? COPY.waitingHint : COPY.signInHint}</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-(--text-muted)">
            <span className="h-px flex-1 bg-(--border-subtle)" />
            {PROVIDER_OAUTH_COPY.orDivider}
            <span className="h-px flex-1 bg-(--border-subtle)" />
          </div>
        </>
      ) : null}
      <Field label={COPY.token} hint={editing ? COPY.tokenEditHint : COPY.tokenHint}>
        <SecretInput
          value={draft.token}
          onChange={(e) => setDraft({ ...draft, token: e.target.value })}
          placeholder={COPY.tokenPlaceholder}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      {editing ? null : (
        <div className="flex flex-col gap-1">
          <a
            href={NPM_ACCESS_TOKENS_DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="w-fit text-[12.5px] font-medium text-(--accent-primary) hover:underline"
          >
            {COPY.tokenLink}
          </a>
          <p className={MUTED}>{COPY.tokenHowTo}</p>
        </div>
      )}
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
        <Button
          variant={offersSignIn ? 'secondary' : 'primary'}
          disabled={problem !== undefined}
          loading={saving}
          onClick={() => void submit()}
        >
          {editing ? COPY.save : CONNECTION_KIND_COPY.add}
        </Button>
      </div>
    </div>
  )
}
