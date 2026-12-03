import { useState } from 'react'
import {
  providerConnectionLine,
  providerSignInsShown,
  useAppSettings,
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
import ProviderConnectionsForm from './ProviderConnectionsForm'
import ImportTicketsModal from './ImportTicketsModal'
import ProviderSignInRow from './ProviderSignInRow'

type ModalRoute =
  | { kind: 'create' }
  | { kind: 'edit'; connection: GetProviderConnectionResponse }
  | { kind: 'delete'; connection: GetProviderConnectionResponse }
  | { kind: 'import'; connection: GetProviderConnectionResponse }

/**
 * Manage ticket-provider connections (GitHub Issues / Jira / Azure DevOps) and import items
 * assigned to you into a project as Stories, and the providers signed in to as you (AWS).
 * Mirrors `GitCredentialsSettings`.
 */
export default function ProviderConnectionsSettings() {
  const {
    isLoaded,
    loadError,
    connections,
    newItems,
    createConnection,
    updateConnection,
    deleteConnection,
    oauth,
  } = useProviderConnections()
  const { settings } = useAppSettings()
  const look = inkBadgeLook(settings.userPreferences)
  const [modal, setModal] = useState<ModalRoute | null>(null)
  const ticketConnections = withoutProviderSignIns(connections)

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

      <div className="border rounded-md divide-y border-(--border-subtle) divide-(--border-subtle)">
        {!isLoaded ? (
          <div className="p-4 text-sm text-(--text-secondary)">Loading…</div>
        ) : ticketConnections.length === 0 ? (
          <div className="p-4 text-sm text-(--text-secondary)">
            No ticket connections yet. Click + to connect Jira, GitHub Issues or Azure DevOps.
          </div>
        ) : (
          ticketConnections.map((c) => {
            const badge = connectorNewItemsIndicator(newItems[c.id])
            return (
              <div key={c.id} className="p-3 flex flex-row items-center gap-2 justify-between">
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{c.name}</div>
                  <div className="text-sm text-(--text-secondary) truncate">
                    {providerConnectionLine(c)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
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
                  <Button
                    onClick={() => setModal({ kind: 'edit', connection: c })}
                    variant="outline"
                    size="icon"
                    title="Edit"
                    aria-label="Edit"
                  >
                    <IconEdit className="w-4 h-4" />
                  </Button>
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
          })
        )}
        {isLoaded
          ? providerSignInsShown(oauth.setup, connections).map((provider) => (
              <ProviderSignInRow key={provider} provider={provider} />
            ))
          : null}
      </div>

      <div className="text-[12px] text-(--text-secondary) mt-2">
        Ticket connections: “Import tickets” turns an item assigned to you into a Story in a project
        — ready to build. One a project or group uses is checked every few minutes, and Import
        tickets shows how many are new. Sign-ins such as AWS are used by features like deployments.
      </div>

      {modal?.kind === 'create' && (
        <Modal isOpen onClose={() => setModal(null)} title="New ticket connection">
          <ProviderConnectionsForm
            mode={{ kind: 'create', onSubmit: createConnection }}
            oauth={oauth}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}
      {modal?.kind === 'edit' && (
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
      {modal?.kind === 'delete' && (
        <ConfirmDialog
          isOpen
          onClose={() => setModal(null)}
          title="Delete ticket connection"
          description={`This removes "${modal.connection.name}". Imported stories keep their links but can no longer be refreshed from the provider.`}
          confirmLabel="Delete"
          destructive
          onConfirm={() => deleteConnection(modal.connection.id)}
        />
      )}
    </div>
  )
}
