import { useMemo, useState } from 'react'
import {
  CONNECTION_SCOPE_COPY,
  connectionScopeLabel,
  connectionScopeOf,
  providerConnectionLine,
  scopeForUsedIn,
  useConnectionsUsedIn,
  useProviderConnections,
  withSignInScope,
  withoutProviderSignIns,
  type ConnectionUsedIn,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { Modal } from '../../primitives/Modal'
import { IconPlus } from '../../icons'
import ConnectionScopeChip from './ConnectionScopeChip'
import ProviderConnectionsForm from './ProviderConnectionsForm'

export type ScopedConnectionsSettingsProps = {
  /** The group or project whose settings these are. */
  usedIn: ConnectionUsedIn
}

/**
 * The connections a group or project may use, in its Settings. One added here is
 * used by that group or project from the start; who uses each is changed in
 * Settings → Connections.
 */
export default function ScopedConnectionsSettings({ usedIn }: ScopedConnectionsSettingsProps) {
  const { createConnection, oauth, isLoaded } = useProviderConnections()
  const { connections, names, title } = useConnectionsUsedIn(usedIn)
  const [adding, setAdding] = useState(false)
  const scope = scopeForUsedIn(usedIn)
  const scopeKey = JSON.stringify(scope)
  const scopedOAuth = useMemo(
    () => withSignInScope(oauth, JSON.parse(scopeKey) as typeof scope),
    [oauth, scopeKey],
  )
  const shown = withoutProviderSignIns(connections)

  return (
    <section className="flex flex-col gap-3 max-w-2xl">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold">{CONNECTION_SCOPE_COPY.sectionTitle}</h3>
          <p className="text-sm text-(--text-secondary)">
            {CONNECTION_SCOPE_COPY.sectionHint(title)}
          </p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => setAdding(true)}
          title={CONNECTION_SCOPE_COPY.add}
          aria-label={CONNECTION_SCOPE_COPY.add}
        >
          <IconPlus className="h-4 w-4" />
        </Button>
      </div>
      <div className="rounded-md border border-(--border-subtle) divide-y divide-(--border-subtle)">
        {!isLoaded ? (
          <div className="p-3 text-sm text-(--text-secondary)">Loading…</div>
        ) : shown.length === 0 ? (
          <div className="p-3 text-sm text-(--text-secondary)">
            {CONNECTION_SCOPE_COPY.none(title)}
          </div>
        ) : (
          shown.map((c) => (
            <div key={c.id} className="flex flex-col gap-1 px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{c.name}</div>
                <div className="truncate text-[12px] text-(--text-secondary)">
                  {providerConnectionLine(c)}
                </div>
              </div>
              <div className="min-w-0">
                <ConnectionScopeChip label={connectionScopeLabel(connectionScopeOf(c), names)} />
              </div>
            </div>
          ))
        )}
      </div>
      {adding ? (
        <Modal
          isOpen
          onClose={() => setAdding(false)}
          title={CONNECTION_SCOPE_COPY.addTitle(title)}
        >
          <ProviderConnectionsForm
            mode={{
              kind: 'create',
              onSubmit: (input) => createConnection({ ...input, scope }),
            }}
            oauth={scopedOAuth}
            onCancel={() => setAdding(false)}
          />
        </Modal>
      ) : null}
    </section>
  )
}
