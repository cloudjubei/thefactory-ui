import { useCallback, useEffect, useState } from 'react'
import type { CliTool, GoalAgentPicked } from 'thefactory-tools/types'
import { visibleCliModelsForAuth } from 'thefactory-tools/utils'
import type { ModelInfo } from '../api'
import { useCliConfigs } from '../contexts/CliConfigsContext'
import type { GoalAgentModelName } from '../utils/goalLoopViewTypes'
import { modelChipName } from '../utils/modelChip'

/** What the chips of a list's agents name their models, so that all else said of an agent names it the same. */
export function useGoalAgentModelName(agents: readonly GoalAgentPicked[]): GoalAgentModelName {
  const { probeModels, cachedLiveModels } = useCliConfigs()
  const [listed, setListed] = useState<Readonly<Record<string, ModelInfo[]>>>({})
  const clis = [...new Set(agents.flatMap(({ cli }) => cli ?? []))].sort().join(' ')
  useEffect(() => {
    let isLeft = false
    for (const cli of clis.split(' ').filter(Boolean)) {
      void probeModels(cli as CliTool)
        .then(({ models }) => {
          if (!isLeft) setListed((before) => ({ ...before, [cli]: models }))
        })
        .catch(() => {})
    }
    return () => {
      isLeft = true
    }
  }, [clis, probeModels])

  return useCallback(
    ({ cli, authCredentialId, model }) => {
      if (!cli || !model) return undefined
      const live = authCredentialId ? cachedLiveModels(cli as CliTool, authCredentialId) : undefined
      return modelChipName(
        model,
        visibleCliModelsForAuth(live ?? listed[cli] ?? [], 'subscription'),
      )
    },
    [cachedLiveModels, listed],
  )
}
