import { useState } from 'react'
import { useGitCredentials } from '../../../headless'
import type { GetGitCredentialResponse } from '../../../headless/api'
import { formatGitCredentialHost } from '../../../headless/utils/gitCredentials'
import { gitCredentialTokenRow } from '../../../headless/utils/gitCredentialToken'
import { GIT_CREDENTIAL_TOKEN_COPY } from '../../../headless/utils/gitCredentialTokenConstants'
import { useOptionalProviderConnections } from '../../../headless/contexts/ProviderConnectionsContext'
import {
  GIT_CREDENTIAL_SAVE_COPY,
  GIT_CREDENTIALS_EMPTY,
  GIT_CREDENTIALS_TIP,
  GIT_CREDENTIALS_TITLE,
} from '../../../headless/utils/gitCredentialConstants'
import { Alert, Button, ConfirmDialog, Modal } from '../..'
import { IconDelete, IconEdit, IconPlus } from '../../icons'
import GitCredentialsForm from './GitCredentialsForm'

type ModalRoute =
  | { kind: 'create' }
  | { kind: 'reauthorize'; credentials: GetGitCredentialResponse }
  | { kind: 'edit'; credentials: GetGitCredentialResponse }
  | { kind: 'delete'; credentials: GetGitCredentialResponse }

/** Settings → Git credentials: the person's credentials, added by a GitHub sign-in inside the app or a pasted token. */
export default function GitCredentialsSettings() {
  const {
    isLoaded,
    loadError,
    credentials,
    reauthorizeCredentialIds,
    createCredentials,
    updateCredentials,
    deleteCredentials,
    saveError,
    retrySave,
  } = useGitCredentials()
  const [modal, setModal] = useState<ModalRoute | null>(null)
  const connections = useOptionalProviderConnections()?.connections ?? []

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-semibold">{GIT_CREDENTIALS_TITLE}</h2>
        <Button
          onClick={() => setModal({ kind: 'create' })}
          title="Add credentials"
          aria-label="Add credentials"
        >
          <IconPlus className="h-5 w-5" />
        </Button>
      </div>

      {loadError && <Alert>{loadError.message}</Alert>}

      <div className="border rounded-md divide-y border-(--border-subtle) divide-(--border-subtle)">
        {!isLoaded ? (
          <div className="p-4 text-sm text-(--text-secondary)">Loading…</div>
        ) : credentials.length === 0 ? (
          <div className="p-4 text-sm text-(--text-secondary)">{GIT_CREDENTIALS_EMPTY}</div>
        ) : (
          credentials.map((c) => {
            const tokenRow = gitCredentialTokenRow(c, connections)
            return (
              <div key={c.id} className="p-3 flex flex-row items-center gap-2 justify-between">
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{c.name}</div>
                  <div className="text-sm text-(--text-secondary) truncate">
                    {formatGitCredentialHost(c.host)}
                  </div>
                  {tokenRow.line ? (
                    <div className="text-sm text-(--text-secondary) truncate">{tokenRow.line}</div>
                  ) : null}
                  <div className="text-sm text-(--text-secondary) truncate">{c.username}</div>
                  <div className="text-sm text-(--text-secondary) truncate">{c.email}</div>
                  {tokenRow.problem ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2.5" role="alert">
                      <span className="text-sm text-(--status-stuck-soft-fg)">
                        {tokenRow.problem}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setModal({ kind: 'edit', credentials: c })}
                      >
                        {GIT_CREDENTIAL_TOKEN_COPY.edit}
                      </Button>
                    </div>
                  ) : null}
                  {reauthorizeCredentialIds.includes(c.id) && (
                    <div className="mt-2" role="alert">
                      <p className="text-sm text-(--text-secondary)">
                        GitHub authorization expired and could not be refreshed. Sign in again to
                        resume git operations.
                      </p>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setModal({ kind: 'reauthorize', credentials: c })}
                      >
                        Re-authorize
                      </Button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    onClick={() => setModal({ kind: 'edit', credentials: c })}
                    variant="outline"
                    size="icon"
                    title="Edit"
                    aria-label="Edit"
                  >
                    <IconEdit className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => setModal({ kind: 'delete', credentials: c })}
                    variant="danger"
                    size="icon"
                    title="Delete"
                    aria-label="Delete"
                  >
                    <IconDelete className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {saveError ? (
        <div role="alert" className="mt-2 flex flex-wrap items-center gap-2.5 text-[13px]">
          <span className="text-(--status-stuck-soft-fg)">{saveError}</span>
          <Button size="sm" variant="link" onClick={retrySave}>
            {GIT_CREDENTIAL_SAVE_COPY.tryAgain}
          </Button>
        </div>
      ) : null}

      <div className="text-[12px] text-(--text-secondary) mt-2">{GIT_CREDENTIALS_TIP}</div>

      {modal?.kind === 'create' && (
        <Modal isOpen onClose={() => setModal(null)} title="New git credentials">
          <GitCredentialsForm
            mode={{ kind: 'create', onSubmit: createCredentials }}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'reauthorize' && (
        <Modal
          isOpen
          onClose={() => setModal(null)}
          title={`Re-authorize: ${modal.credentials.name}`}
        >
          <p className="text-sm text-(--text-secondary) mb-4">
            Sign in with GitHub to create replacement credentials, then select them in projects
            using “{modal.credentials.name}”. The existing credentials stay unchanged until you
            replace their token or delete them.
          </p>
          <GitCredentialsForm
            mode={{ kind: 'create', onSubmit: createCredentials }}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'edit' && (
        <Modal isOpen onClose={() => setModal(null)} title={`Edit: ${modal.credentials.name}`}>
          <GitCredentialsForm
            mode={{
              kind: 'edit',
              credentials: modal.credentials,
              onSubmit: (patch) => updateCredentials(modal.credentials.id, patch),
            }}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'delete' && (
        <ConfirmDialog
          isOpen
          onClose={() => setModal(null)}
          title="Delete git credentials"
          description={`This removes "${modal.credentials.name}" from the backend. Existing git operations may fail without another credential set.`}
          confirmLabel="Delete"
          destructive
          onConfirm={() => deleteCredentials(modal.credentials.id)}
        />
      )}
    </div>
  )
}
