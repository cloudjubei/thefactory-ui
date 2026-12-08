import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useAuth } from '../api/AuthContext'
import {
  groupTicketTabsEditorView,
  groupTicketTabsSuggestionView,
  isNewTicketBinding,
} from '../utils/groupTicketTabsEditor'
import type {
  GroupTicketTabsChange,
  GroupTicketTabsEditorView,
  GroupTicketTabsSuggestionView,
} from '../utils/groupTicketTabTypes'
import {
  groupTicketTabsEditorStoreFor,
  type GroupTicketTabsEditorStore,
} from './groupTicketTabsEditorStore'
import { groupTicketsStoreFor } from './useGroupTickets'

export type UseGroupTicketTabsSettings = {
  view: GroupTicketTabsEditorView
  /** One change: shown at once, saved, undone with why when refused. */
  change: (change: GroupTicketTabsChange) => void
  /** Back to the default tabs. */
  reset: () => void
  /** Read the tabs again. */
  retry: () => void
  /** Read the tabs the board suggests, to look over. */
  suggest: () => void
  /** Use the suggested tabs: shown at once and saved. */
  acceptSuggestion: () => void
  /** Put the suggestion away; nothing changes. */
  dismissSuggestion: () => void
}

export type UseGroupTicketTabsProposal = {
  /** The board's tabs proposed after binding a connection; nothing while there is none. */
  view: GroupTicketTabsSuggestionView | undefined
  accept: () => void
  dismiss: () => void
}

function useTabsEditorStore(groupId: string): GroupTicketTabsEditorStore {
  return useMemo(
    () =>
      groupTicketTabsEditorStoreFor(groupId, (saved) =>
        groupTicketsStoreFor(groupId).tabsChanged(saved),
      ),
    [groupId],
  )
}

/**
 * The group's ticket tabs in Settings → Group. Each saved change reaches the
 * group's Tickets tab at once, without a reload.
 */
export function useGroupTicketTabsSettings(groupId: string): UseGroupTicketTabsSettings {
  const { token } = useAuth()
  const store = useTabsEditorStore(groupId)
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)

  useEffect(() => {
    if (token) void store.read()
  }, [token, store])

  return useMemo(
    () => ({
      view: groupTicketTabsEditorView(state),
      change: store.change,
      reset: store.reset,
      retry: () => void store.read(),
      suggest: () => void store.suggest(),
      acceptSuggestion: store.acceptSuggestion,
      dismissSuggestion: store.dismissSuggestion,
    }),
    [state, store],
  )
}

/**
 * The board's tabs proposed inline once a ticket connection is bound to the
 * group, or changed to another, while it has the default tabs: from the same
 * store as Settings → Ticket tabs, so accepting here shows there at once.
 */
export function useGroupTicketTabsProposal(
  groupId: string,
  connectionId: string | undefined,
): UseGroupTicketTabsProposal {
  const store = useTabsEditorStore(groupId)
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const bound = useRef(connectionId)

  useEffect(() => {
    if (isNewTicketBinding(bound.current, connectionId)) void store.proposeIfDefault()
    bound.current = connectionId
  }, [connectionId, store])

  return useMemo(
    () => ({
      view:
        state.suggestedFor === 'binding'
          ? groupTicketTabsSuggestionView(state.suggestion, state.tabs?.custom ?? false)
          : undefined,
      accept: store.acceptSuggestion,
      dismiss: store.dismissSuggestion,
    }),
    [state, store],
  )
}
