import { useState } from 'react'
import {
  CONNECTION_KIND_COPY,
  CONNECTION_SCOPE_COPY,
  asksUsedByAfterCreate,
  connectionDeleteCopy,
  connectionLine,
  connectionRowActions,
  connectionScopeLabel,
  connectionScopeOf,
  connectionScopeSections,
  extractErrorMessage,
  NPM_CONNECTION_COPY,
  npmConnectionEditPatch,
  npmConnectionRowLines,
  providerSignInsShown,
  useAppSettings,
  useConnectionScopeNames,
  useNewConnectionSources,
  useNpmConnectionChecks,
  useProviderConnections,
  withoutProviderSignIns,
} from '../../../headless'
import type { GetProviderConnectionResponse } from '../../../headless/api'
import { connectorNewItemsIndicator } from '../../../headless/utils/connectorNewItems'
import { inkBadgeLook } from '../../../headless/utils/inkBadge'
import { navRowTitle } from '../../../headless/utils/navIndicator'
import { Alert, Button, ConfirmDialog, Modal } from '../..'
import { IconDelete, IconEdit, IconPlus } from '../../icons'
import NavIndicator from '../shell/NavIndicator'
import NewConnectionForm from './NewConnectionForm'
import NpmConnectionForm from './NpmConnectionForm'
import ProviderConnectionsForm from './ProviderConnectionsForm'
import ImportTicketsModal from './ImportTicketsModal'
import ProviderSignInRow from './ProviderSignInRow'
import ConnectionScopeChip from './ConnectionScopeChip'
import ConnectionUsedByEditor from './ConnectionUsedByEditor'

type ModalRoute =
  | { kind: 'create' }
  | { kind: 'edit'; connection: GetProviderConnectionResponse }
  | { kind: 'delete'; connection: GetProviderConnectionResponse }
  | { kind: 'import'; connection: GetProviderConnectionResponse }
  | { kind: 'usedBy'; connection: GetProviderConnectionResponse }

/**
 * Manage connections — ticket providers (GitHub Issues / Jira / Azure DevOps), Slack, MCP
 * servers and recording sites — import items assigned to you into a project as Stories, and
 * the providers signed in to as you (AWS). An MCP server or recording site added here goes
 * straight on to its Used by.
 * The one place listing every connection, under who uses it (Everywhere, each group, each
 * project, Not used anywhere), each with its Used by to change. Mirrors `GitCredentialsSettings`.
 */
export default function ProviderConnectionsSettings() {
  const {
    isLoaded,
    loadError,
    connections,
    newItems,
    createConnection,
    updateConnection,
    setConnectionScope,
    deleteConnection,
    oauth,
    npmSignIn,
  } = useProviderConnections()
  const { settings } = useAppSettings()
  const look = inkBadgeLook(settings.userPreferences)
  const names = useConnectionScopeNames()
  const sources = useNewConnectionSources()
  const [modal, setModal] = useState<ModalRoute | null>(null)
  const npmChecks = useNpmConnectionChecks()
  const [scopeError, setScopeError] = useState<string | null>(null)
  const listed = withoutProviderSignIns(connections)
  const sections = connectionScopeSections(listed, names)

  const saveScope = (id: string, change: Parameters<typeof setConnectionScope>[1]) => {
    setModal(null)
    setScopeError(null)
    setConnectionScope(id, change).catch((err: unknown) =>
      setScopeError(extractErrorMessage(err, CONNECTION_SCOPE_COPY.saveFailed)),
    )
  }

  const row = (c: GetProviderConnectionResponse, key: string) => {
    const badge = connectorNewItemsIndicator(newItems[c.id])
    const actions = connectionRowActions(c.provider)
    const lines = actions.check
      ? npmConnectionRowLines(c, npmChecks.checks[c.id], Date.now())
      : { line: connectionLine(c) }
    return (
      <div key={key} className="p-3 flex flex-row items-center gap-2 justify-between">
        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="min-w-0">
            <div className="font-medium truncate">{c.name}</div>
            <div className="text-sm text-(--text-secondary) truncate">{lines.line}</div>
            {lines.error ? (
              <div className="text-sm text-(--status-stuck-soft-fg)">{lines.error}</div>
            ) : null}
          </div>
          <div className="min-w-0">
            <ConnectionScopeChip
              label={connectionScopeLabel(connectionScopeOf(c), names)}
              onPress={() => setModal({ kind: 'usedBy', connection: c })}
            />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {actions.check ? (
            <Button
              onClick={() => void npmChecks.check(c.id)}
              variant="secondary"
              size="sm"
              disabled={npmChecks.checks[c.id]?.state === 'checking'}
            >
              {NPM_CONNECTION_COPY.check}
            </Button>
          ) : null}
          {actions.importTickets ? (
            <Button
              onClick={() => setModal({ kind: 'import', connection: c })}
              variant="secondary"
              size="sm"
              title={navRowTitle('Import tickets', badge)}
            >
              Import tickets
              <span className="-my-1 flex">
                <NavIndicator
                  indicator={badge}
                  badgeColors={settings.notifications.badgeColors}
                  look={look}
                />
              </span>
            </Button>
          ) : null}
          {actions.edit ? (
            <Button
              onClick={() => setModal({ kind: 'edit', connection: c })}
              variant="outline"
              size="icon"
              title="Edit"
              aria-label="Edit"
            >
              <IconEdit className="w-4 h-4" />
            </Button>
          ) : null}
          <Button
            onClick={() => setModal({ kind: 'delete', connection: c })}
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
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-semibold">Connections</h2>
        <Button
          onClick={() => setModal({ kind: 'create' })}
          title="Add connection"
          aria-label="Add connection"
        >
          <IconPlus className="h-5 w-5" />
        </Button>
      </div>

      {loadError && <Alert>{loadError.message}</Alert>}
      {scopeError && <Alert>{scopeError}</Alert>}

      <div className="flex flex-col gap-4">
        {!isLoaded ? (
          <div className="border rounded-md p-4 text-sm text-(--text-secondary) border-(--border-subtle)">
            Loading…
          </div>
        ) : listed.length === 0 ? (
          <div className="border rounded-md p-4 text-sm text-(--text-secondary) border-(--border-subtle)">
            No connections yet. Click + to add tickets, Slack, an MCP server, a recording site or
            npm.
          </div>
        ) : (
          sections.map((section) => (
            <section key={section.key} className="flex flex-col gap-1.5">
              <div className="flex items-baseline gap-2">
                <h3 className="text-sm font-semibold">{section.title}</h3>
                {section.kind === 'group' || section.kind === 'project' ? (
                  <span className="text-[11px] text-(--text-muted)">
                    {section.kind === 'group'
                      ? CONNECTION_SCOPE_COPY.groupTag
                      : CONNECTION_SCOPE_COPY.projectTag}
                  </span>
                ) : null}
              </div>
              <div className="border rounded-md divide-y border-(--border-subtle) divide-(--border-subtle)">
                {section.connections.map((c) => row(c, `${section.key}:${c.id}`))}
              </div>
            </section>
          ))
        )}
        {isLoaded && providerSignInsShown(oauth.setup, connections).length > 0 ? (
          <div className="border rounded-md divide-y border-(--border-subtle) divide-(--border-subtle)">
            {providerSignInsShown(oauth.setup, connections).map((provider) => (
              <ProviderSignInRow key={provider} provider={provider} />
            ))}
          </div>
        ) : null}
      </div>

      <div className="text-[12px] text-(--text-secondary) mt-2">
        Ticket connections: “Import tickets” turns an item assigned to you into a Story in a project
        — ready to build. One a project or group uses is checked every few minutes, and Import
        tickets shows how many are new. Slack, MCP servers and recording sites show in the settings
        of the groups and projects that use them. npm and sign-ins such as AWS are used by
        deployments.
      </div>

      {modal?.kind === 'create' && (
        <Modal isOpen onClose={() => setModal(null)} title={CONNECTION_KIND_COPY.newTitle}>
          <NewConnectionForm
            connections={connections}
            oauth={oauth}
            npmSignIn={npmSignIn}
            sites={sources.sites}
            slackRedirectUrl={sources.slackRedirectUrl}
            onCreate={createConnection}
            onCreated={(connection, kind) =>
              setModal(
                asksUsedByAfterCreate(kind, undefined) ? { kind: 'usedBy', connection } : null,
              )
            }
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'edit' && connectionRowActions(modal.connection.provider).check && (
        <Modal isOpen onClose={() => setModal(null)} title={`Edit: ${modal.connection.name}`}>
          <NpmConnectionForm
            editing={modal.connection}
            onSubmit={async (draft) => {
              await updateConnection(modal.connection.id, npmConnectionEditPatch(draft))
              setModal(null)
            }}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'edit' && !connectionRowActions(modal.connection.provider).check && (
        <Modal isOpen onClose={() => setModal(null)} title={`Edit: ${modal.connection.name}`}>
          <ProviderConnectionsForm
            mode={{
              kind: 'edit',
              connection: modal.connection,
              onSubmit: (patch) => updateConnection(modal.connection.id, patch),
            }}
            oauth={oauth}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'import' && (
        <Modal
          isOpen
          onClose={() => setModal(null)}
          title={`Import tickets · ${modal.connection.name}`}
        >
          <ImportTicketsModal connection={modal.connection} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.kind === 'usedBy' && (
        <Modal
          isOpen
          onClose={() => setModal(null)}
          title={CONNECTION_SCOPE_COPY.editTitle(modal.connection.name)}
        >
          <ConnectionUsedByEditor
            scope={connectionScopeOf(modal.connection)}
            names={names}
            onSave={(change) => saveScope(modal.connection.id, change)}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'delete' && (
        <ConfirmDialog
          isOpen
          onClose={() => setModal(null)}
          title={connectionDeleteCopy(modal.connection).title}
          description={connectionDeleteCopy(modal.connection).description}
          confirmLabel="Delete"
          destructive
          onConfirm={() => deleteConnection(modal.connection.id)}
        />
      )}
    </div>
  )
}
