import { useState } from 'react'
import { Text, View } from 'react-native'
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
  connectorNewItemsIndicator,
  extractErrorMessage,
  inkBadgeLook,
  navRowTitle,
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
  type ConnectionScopeChange,
} from '../../../headless'
import type { GetProviderConnectionResponse } from '../../../headless/api'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconDelete, IconEdit, IconPlus } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { ConfirmDialog, Modal } from '../../primitives/Modal'
import NavIndicator from '../shell/NavIndicator'
import ConnectionScopeChip from './ConnectionScopeChip'
import ConnectionUsedByEditor from './ConnectionUsedByEditor'
import ImportTicketsModal from './ImportTicketsModal'
import NewConnectionForm from './NewConnectionForm'
import NpmConnectionForm from './NpmConnectionForm'
import ProviderConnectionsForm from './ProviderConnectionsForm'
import ProviderSignInRow from './ProviderSignInRow'

type Route =
  | { kind: 'create' }
  | { kind: 'edit'; connection: GetProviderConnectionResponse }
  | { kind: 'import'; connection: GetProviderConnectionResponse }
  | { kind: 'usedBy'; connection: GetProviderConnectionResponse }

function routeTitle(route: Route | null): string {
  if (route?.kind === 'edit') return `Edit: ${route.connection.name}`
  if (route?.kind === 'import') return `Import tickets · ${route.connection.name}`
  if (route?.kind === 'usedBy') return CONNECTION_SCOPE_COPY.editTitle(route.connection.name)
  return CONNECTION_KIND_COPY.newTitle
}

/**
 * Native peer of web's `ProviderConnectionsSettings`: every connection, under who
 * uses it (Everywhere, each group, each project, Not used anywhere), each with its
 * Used by to change, Import tickets and edit where they apply, and delete; the sign-ins
 * (AWS) below. An MCP server or recording site added here goes straight on to its Used by.
 */
export default function ProviderConnectionsSettings() {
  const { theme, status } = useNativeTheme()
  const npmChecks = useNpmConnectionChecks()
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
  const [route, setRoute] = useState<Route | null>(null)
  const [deleting, setDeleting] = useState<GetProviderConnectionResponse | null>(null)
  const [scopeError, setScopeError] = useState<string | null>(null)
  const listed = withoutProviderSignIns(connections)
  const sections = connectionScopeSections(listed, names)
  const signIns = isLoaded ? providerSignInsShown(oauth.setup, connections) : []

  const saveScope = (id: string, change: ConnectionScopeChange) => {
    setRoute(null)
    setScopeError(null)
    setConnectionScope(id, change).catch((err: unknown) =>
      setScopeError(extractErrorMessage(err, CONNECTION_SCOPE_COPY.saveFailed)),
    )
  }

  const box = {
    overflow: 'hidden' as const,
    borderRadius: nativeRadii[2],
    borderWidth: 1,
    borderColor: theme.border.subtle,
    backgroundColor: theme.surface.raised,
  }

  const row = (c: GetProviderConnectionResponse, key: string, divided: boolean) => {
    const badge = connectorNewItemsIndicator(newItems[c.id])
    const actions = connectionRowActions(c.provider)
    const lines = actions.check
      ? npmConnectionRowLines(c, npmChecks.checks[c.id], Date.now())
      : { line: connectionLine(c) }
    return (
      <View
        key={key}
        style={{
          gap: nativeSpace[2],
          padding: nativeSpace[4],
          ...(divided ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}),
        }}
      >
        <View style={{ gap: nativeSpace[1] }}>
          <Text
            style={{ fontSize: 16, fontWeight: '500', color: theme.text.primary }}
            numberOfLines={1}
          >
            {c.name}
          </Text>
          <Text style={{ fontSize: 14, color: theme.text.secondary }} numberOfLines={1}>
            {lines.line}
          </Text>
          {lines.error ? (
            <Text style={{ fontSize: 14, color: status.stuck.softFg }}>{lines.error}</Text>
          ) : null}
          <ConnectionScopeChip
            label={connectionScopeLabel(connectionScopeOf(c), names)}
            onPress={() => setRoute({ kind: 'usedBy', connection: c })}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
          {actions.check ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={npmChecks.checks[c.id]?.state === 'checking'}
              onPress={() => void npmChecks.check(c.id)}
            >
              {NPM_CONNECTION_COPY.check}
            </Button>
          ) : null}
          {actions.importTickets ? (
            <Button
              variant="secondary"
              size="sm"
              onPress={() => setRoute({ kind: 'import', connection: c })}
              accessibilityLabel={navRowTitle('Import tickets', badge)}
            >
              Import tickets
              <View style={{ marginVertical: -4 }}>
                <NavIndicator
                  indicator={badge}
                  badgeColors={settings.notifications.badgeColors}
                  look={look}
                />
              </View>
            </Button>
          ) : null}
          {actions.edit ? (
            <Button
              variant="outline"
              size="icon"
              onPress={() => setRoute({ kind: 'edit', connection: c })}
              accessibilityLabel="Edit"
            >
              <IconEdit size={16} color={theme.text.primary} />
            </Button>
          ) : null}
          <Button
            variant="danger"
            size="icon"
            onPress={() => setDeleting(c)}
            accessibilityLabel="Delete"
          >
            <IconDelete size={16} />
          </Button>
        </View>
      </View>
    )
  }

  return (
    <View style={{ gap: nativeSpace[4] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Button
          variant="secondary"
          size="sm"
          onPress={() => setRoute({ kind: 'create' })}
          accessibilityLabel={CONNECTION_SCOPE_COPY.add}
        >
          <IconPlus size={16} color={theme.text.primary} />
        </Button>
      </View>
      {loadError ? <Alert>{loadError.message}</Alert> : null}
      {scopeError ? <Alert>{scopeError}</Alert> : null}
      {!isLoaded ? (
        <Text style={{ fontSize: 14, color: theme.text.secondary }}>Loading…</Text>
      ) : listed.length === 0 ? (
        <Text style={{ fontSize: 14, color: theme.text.secondary }}>
          No connections yet. Tap + to add tickets, Slack, an MCP server, a recording site or npm.
        </Text>
      ) : (
        sections.map((section) => (
          <View key={section.key} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: nativeSpace[2] }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
                {section.title}
              </Text>
              {section.kind === 'group' || section.kind === 'project' ? (
                <Text style={{ fontSize: 11, color: theme.text.muted }}>
                  {section.kind === 'group'
                    ? CONNECTION_SCOPE_COPY.groupTag
                    : CONNECTION_SCOPE_COPY.projectTag}
                </Text>
              ) : null}
            </View>
            <View style={box}>
              {section.connections.map((c, i) => row(c, `${section.key}:${c.id}`, i > 0))}
            </View>
          </View>
        ))
      )}
      {signIns.length > 0 ? (
        <View style={box}>
          {signIns.map((provider, i) => (
            <ProviderSignInRow key={provider} provider={provider} divided={i > 0} />
          ))}
        </View>
      ) : null}
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>
        Ticket connections: “Import tickets” turns an item assigned to you into a Story in a
        project. One a project or group uses is checked every few minutes, and Import tickets shows
        how many are new. Slack, MCP servers and recording sites show in the settings of the groups
        and projects that use them. npm and sign-ins such as AWS are used by deployments.
      </Text>

      <Modal
        isOpen={route !== null}
        onClose={() => setRoute(null)}
        title={routeTitle(route)}
        size="lg"
      >
        {route?.kind === 'create' ? (
          <NewConnectionForm
            connections={connections}
            oauth={oauth}
            npmSignIn={npmSignIn}
            sites={sources.sites}
            slackRedirectUrl={sources.slackRedirectUrl}
            onCreate={createConnection}
            onCreated={(connection, kind) =>
              setRoute(
                asksUsedByAfterCreate(kind, undefined) ? { kind: 'usedBy', connection } : null,
              )
            }
            onCancel={() => setRoute(null)}
          />
        ) : null}
        {route?.kind === 'edit' && connectionRowActions(route.connection.provider).check ? (
          <NpmConnectionForm
            editing={route.connection}
            onSubmit={async (draft) => {
              await updateConnection(route.connection.id, npmConnectionEditPatch(draft))
              setRoute(null)
            }}
            onCancel={() => setRoute(null)}
          />
        ) : null}
        {route?.kind === 'edit' && !connectionRowActions(route.connection.provider).check ? (
          <ProviderConnectionsForm
            mode={{
              kind: 'edit',
              connection: route.connection,
              onSubmit: (patch) => updateConnection(route.connection.id, patch),
            }}
            oauth={oauth}
            onCancel={() => setRoute(null)}
          />
        ) : null}
        {route?.kind === 'import' ? (
          <ImportTicketsModal connection={route.connection} onClose={() => setRoute(null)} />
        ) : null}
        {route?.kind === 'usedBy' ? (
          <ConnectionUsedByEditor
            scope={connectionScopeOf(route.connection)}
            names={names}
            onSave={(change) => saveScope(route.connection.id, change)}
            onCancel={() => setRoute(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await deleteConnection(deleting.id)
        }}
        title={connectionDeleteCopy(deleting ?? { name: '', provider: '' }).title}
        description={connectionDeleteCopy(deleting ?? { name: '', provider: '' }).description}
        confirmLabel="Delete"
        destructive
      />
    </View>
  )
}
