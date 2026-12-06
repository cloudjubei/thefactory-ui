import { createContext, useContext, type ReactNode } from 'react'

import { readJiraMoveAsk } from '../api/jiraMoveAskApi'
import { JiraMoveAskStore } from '../hooks/jiraMoveAskStore'

/** The app's one store: each ask's move read from the backend, which read it beside the ask. */
const backendStore = new JiraMoveAskStore(readJiraMoveAsk)

const JiraMoveAskContext = createContext<JiraMoveAskStore>(backendStore)

/**
 * Where asks' moves are read from below it, in place of the backend: a
 * showcase's made-up answers. The apps never mount one.
 */
export function JiraMoveAskProvider({
  store,
  children,
}: {
  store: JiraMoveAskStore
  children: ReactNode
}) {
  return <JiraMoveAskContext.Provider value={store}>{children}</JiraMoveAskContext.Provider>
}

/** The store asks' moves are read through here. */
export function useJiraMoveAskStore(): JiraMoveAskStore {
  return useContext(JiraMoveAskContext)
}
