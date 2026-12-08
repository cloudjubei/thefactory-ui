import { useEffect, useState } from 'react'

import { getGitLog, listUnifiedGitBranches } from '../api'
import { processLaunchRefChoices } from '../utils/processLaunchRefChoices'
import {
  PROCESS_LAUNCH_REF_COMMITS,
  PROCESS_LAUNCH_REF_FRESH_MS,
} from '../utils/processLaunchRefChoicesConstants'
import type {
  ProcessLaunchRefChoice,
  ProcessLaunchRefSource,
} from '../utils/processLaunchRefChoicesTypes'

type Read = { at: number; source: Promise<ProcessLaunchRefSource | undefined> }

const reads = new Map<string, Read>()

async function readSource(projectId: string): Promise<ProcessLaunchRefSource | undefined> {
  const [branches, log] = await Promise.allSettled([
    listUnifiedGitBranches({ path: { projectId }, throwOnError: true }),
    getGitLog({
      path: { projectId },
      query: { maxCount: PROCESS_LAUNCH_REF_COMMITS },
      throwOnError: true,
    }),
  ])
  if (branches.status === 'rejected' && log.status === 'rejected') return undefined
  return {
    branches: branches.status === 'fulfilled' ? (branches.value.data?.branches ?? []) : [],
    commits: log.status === 'fulfilled' ? (log.value.data?.commits ?? []) : [],
  }
}

/** One read of a repo's refs for every field that asks within a short while. */
function sourceOf(projectId: string, now: number): Promise<ProcessLaunchRefSource | undefined> {
  const held = reads.get(projectId)
  if (held && now - held.at < PROCESS_LAUNCH_REF_FRESH_MS) return held.source
  const source = readSource(projectId)
  reads.set(projectId, { at: now, source })
  void source.then((read) => {
    if (!read && reads.get(projectId)?.source === source) reads.delete(projectId)
  })
  return source
}

export type UseProcessLaunchRefChoices = {
  /** What the field offers; none until read, and none when the repo could not be read. */
  choices: readonly ProcessLaunchRefChoice[]
  loading: boolean
}

/**
 * The branches and recent commits a ref field offers, read from the project
 * the ref is for once the field `wants` them: `GET git/branches/unified` and
 * `GET git/log`. A read that fails offers nothing, and the field stays a
 * plain input.
 */
export function useProcessLaunchRefChoices(
  projectId: string | undefined,
  wants: boolean,
): UseProcessLaunchRefChoices {
  const [read, setRead] = useState<{ projectId: string; choices: ProcessLaunchRefChoice[] }>()
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!projectId || !wants) return undefined
    let live = true
    setLoading(true)
    void sourceOf(projectId, Date.now()).then((source) => {
      if (!live) return
      setLoading(false)
      setRead({ projectId, choices: source ? processLaunchRefChoices(source, Date.now()) : [] })
    })
    return () => {
      live = false
    }
  }, [projectId, wants])
  const choices = read && read.projectId === projectId ? read.choices : []
  return { choices, loading: loading && choices.length === 0 }
}
