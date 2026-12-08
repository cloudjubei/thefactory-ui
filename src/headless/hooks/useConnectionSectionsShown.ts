import { useMemo } from 'react'
import { useProviderConnections } from '../contexts/ProviderConnectionsContext'
import { connectionSectionsShown } from '../utils/connectionKinds'
import { NO_CONNECTION_SECTIONS } from '../utils/connectionKindsConstants'
import type { ConnectionSectionsState } from '../utils/connectionKindsTypes'
import type { ConnectionUsedIn } from '../utils/providerConnectionScopeTypes'
import { useConnectionsUsedIn } from './useConnectionsUsedIn'

/** The sections a group's or project's settings show from the connections it may use, kept live; none until they are read. */
export function useConnectionSectionsShown(usedIn: ConnectionUsedIn): ConnectionSectionsState {
  const { isLoaded } = useProviderConnections()
  const { connections } = useConnectionsUsedIn(usedIn)
  return useMemo(
    () => ({
      isLoaded,
      ...(isLoaded ? connectionSectionsShown(connections) : NO_CONNECTION_SECTIONS),
    }),
    [isLoaded, connections],
  )
}
