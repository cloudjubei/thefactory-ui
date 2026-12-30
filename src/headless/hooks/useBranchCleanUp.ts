import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'

import type { BranchCleanUpCardProps } from '../utils/branchCleanUpTypes'
import { branchCleanUpView } from '../utils/branchCleanUpUtils'
import type { DeliveryOwner } from '../utils/deliverySettingsTypes'
import { BranchCleanUpStore } from './branchCleanUpStore'
import type { UseDeliverySettings } from './useDeliverySettings'

/** A project's "First clean-up" card in its delivery settings, while it has something to say. */
export function useBranchCleanUp(
  owner: DeliveryOwner,
  delivery: Pick<UseDeliverySettings, 'view' | 'saving' | 'turnOffDeleteMerged'>,
): BranchCleanUpCardProps | undefined {
  const { view: form, saving, turnOffDeleteMerged } = delivery
  const projectId = owner.kind === 'project' ? owner.projectId : ''
  const store = useMemo(() => new BranchCleanUpStore(projectId), [projectId])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const on = form?.deletesMerged?.saved
  const inForm = form?.deletesMerged?.inForm === true
  const base = form?.deletesMerged?.baseBranch ?? ''

  useEffect(() => {
    if (on !== undefined) store.follow(on)
  }, [store, on])

  useEffect(() => {
    if (on && !saving) void store.read(base)
  }, [store, on, saving, base])

  const turnOff = useCallback(
    () => void store.turnOff(turnOffDeleteMerged),
    [store, turnOffDeleteMerged],
  )

  const view = useMemo(() => branchCleanUpView(state, Date.now()), [state])
  if (!on || !inForm || !view) return undefined
  return {
    view,
    saving,
    onConfirm: (drawn) => void store.confirm(drawn),
    onTurnOff: turnOff,
    onRetry: () => void store.retry(),
  }
}
