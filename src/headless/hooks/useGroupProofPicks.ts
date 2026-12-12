import { useCallback, useEffect, useMemo, useState } from 'react'

import { listGroupSignOffProofTargets, resolveProcessRunNeedsYouItem, useAuthToken } from '../api'
import { useOptionalApi } from '../api/ApiContext'
import { groupHostProofTarget, groupProofPicks } from '../utils/hostProof'
import type { GroupProofTargets, HostProofPick, HostProofPicking } from '../utils/hostProofTypes'

/**
 * What a group's "Add proof" offers to file against: every leg's features by
 * repo and the open "Needs you" items, read when it mounts, whenever
 * `revision` changes and whenever one of its legs' runs changes. Offered at
 * once as loading; each pick's proof goes to the group, which finds the leg.
 * A picked "Needs you" item is settled on its leg's run, citing the proof
 * filed, as a single run's card settles it. Outside the API's providers,
 * nothing is read.
 */
export function useGroupProofPicks(
  groupRunId: string,
  repos: readonly { legId: string; name: string; runId?: string }[],
  revision: string,
): HostProofPicking {
  const token = useAuthToken()
  const ws = useOptionalApi()?.ws
  const [targets, setTargets] = useState<GroupProofTargets | undefined>()
  const runIds = useMemo(
    () => repos.flatMap((repo) => (repo.runId ? [repo.runId] : [])).join('\u0000'),
    [repos],
  )
  useEffect(() => {
    if (!token || !ws) return
    let live = true
    const read = () =>
      void listGroupSignOffProofTargets({ path: { groupRunId }, throwOnError: true })
        .then(({ data }) => {
          if (live) setTargets(data)
        })
        .catch(() => {
          if (live) setTargets((prev) => prev ?? { legs: [] })
        })
    read()
    const legRuns = new Set(runIds.split('\u0000'))
    const off = ws.on('process:run-update', (data: unknown) => {
      const runId = (data as { runId?: string } | undefined)?.runId
      if (runId && legRuns.has(runId)) read()
    })
    return () => {
      live = false
      off()
    }
  }, [token, ws, groupRunId, runIds, revision])
  const groups = useMemo(() => (targets ? groupProofPicks(targets, repos) : []), [targets, repos])
  const targetOf = useCallback(
    (pick: HostProofPick) => groupHostProofTarget(groupRunId, pick),
    [groupRunId],
  )
  const settle = useCallback(
    async (pick: HostProofPick, evidenceIds: string[], summary: string) => {
      const runId = repos.find((repo) => repo.legId === pick.onLeg)?.runId
      const itemId = pick.proof.needsYouItemId
      if (!runId || !itemId) return false
      return resolveProcessRunNeedsYouItem({
        path: { runId },
        body: {
          itemId,
          kind: 'resolved',
          ...(summary ? { summary } : {}),
          ...(evidenceIds.length ? { evidenceIds } : {}),
        },
        throwOnError: true,
      }).then(
        () => true,
        () => false,
      )
    },
    [repos],
  )
  return useMemo(
    () => ({ groups, loading: targets === undefined, targetOf, settle }),
    [groups, targets, targetOf, settle],
  )
}
