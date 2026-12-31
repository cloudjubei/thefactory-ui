import { useEffect, useMemo, useState } from 'react'
import type { ProcessLedgerEntry, ProcessRun } from 'thefactory-tools/types'
import { getChatContext } from 'thefactory-tools/utils'

import type { ChatContext } from '../api'
import { getCliAgentRun } from '../api/generated'
import { useChats } from '../contexts/createChatsContext'
import { APP_RUN_STRIP_ACTIVITY_MAX } from '../utils/appRunStripConstants'
import type { AppRunStripActivity } from '../utils/appRunStripTypes'
import { openChatRead } from '../utils/chatListEntry'
import type { ChatMessageLike } from '../utils/chatTypes'
import { cliTranscriptToMessages } from '../utils/cliRunner'
import { cliRunTranscripts } from '../utils/cliRunTranscriptCache'
import { useCliRunArtifact } from './useCliRunArtifact'

type Source =
  | { entryId: string; kind: 'cli'; id: string }
  | { entryId: string; kind: 'chat'; id: string; context: ChatContext }

const NO_SOURCES: readonly Source[] = []

function sourceOf(entry: ProcessLedgerEntry): Source | undefined {
  const ref = entry.runRef
  if (!ref) return undefined
  if (ref.liveRunId || ref.runner === 'cli') {
    return { entryId: entry.id, kind: 'cli', id: ref.liveRunId ?? ref.runId }
  }
  const context = ref.chatContextId ? getChatContext(ref.chatContextId) : undefined
  return context && ref.chatContextId
    ? { entryId: entry.id, kind: 'chat', id: ref.chatContextId, context }
    : undefined
}

/** Where a run's agents' own words are read, newest attempt first; a session two attempts share is read once. */
function sourcesOf(ledger: readonly ProcessLedgerEntry[]): Source[] {
  const seen = new Set<string>()
  return [...ledger]
    .reverse()
    .flatMap((entry) => sourceOf(entry) ?? [])
    .filter((source) => !seen.has(source.id) && seen.add(source.id))
    .slice(0, APP_RUN_STRIP_ACTIVITY_MAX)
}

/**
 * What a run's agents said and did, as chat messages: the newest attempt's
 * live, on a CLI or an API model alike, and with `all` the earlier attempts'
 * as well. Reads nothing while `run` is absent.
 */
export function useAppRunStripActivity(
  run: Pick<ProcessRun, 'ledger'> | undefined,
  all: boolean,
): AppRunStripActivity[] {
  const ledger = run?.ledger
  const sources = useMemo(() => {
    const every = ledger ? sourcesOf(ledger) : NO_SOURCES
    return all ? every : every.slice(0, 1)
  }, [ledger, all])
  const key = sources.map((source) => source.id).join('|')
  const newest = sources[0]
  const live = useCliRunArtifact(newest?.kind === 'cli' ? newest.id : undefined, undefined)
  const { getChat, loadChat, findChat, isLoaded } = useChats()
  const [, setRead] = useState(0)

  useEffect(() => {
    let gone = false
    for (const source of sources.slice(1)) {
      if (source.kind !== 'cli' || cliRunTranscripts.get(source.id)?.length) continue
      void getCliAgentRun({ path: { runId: source.id }, throwOnError: true })
        .then(({ data }) => {
          cliRunTranscripts.set(source.id, data.transcript ?? [])
          if (!gone) setRead((n) => n + 1)
        })
        .catch(() => {})
    }
    return () => {
      gone = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    for (const source of sources) {
      if (source.kind !== 'chat') continue
      const read = openChatRead(getChat(source.context), isLoaded)
      if (read === 'messages') void loadChat(source.context)
      if (read === 'summary') void findChat(source.context)
    }
  }, [sources, getChat, loadChat, findChat, isLoaded])

  const liveMessages = useMemo(
    () => cliTranscriptToMessages(live.transcript, { showThinking: false }),
    [live.transcript],
  )
  return sources.map((source, i) => ({
    entryId: source.entryId,
    messages: messagesOf(source, i),
  }))

  function messagesOf(source: Source, at: number): readonly ChatMessageLike[] {
    if (source.kind === 'chat') {
      return (getChat(source.context)?.messages ?? []) as readonly ChatMessageLike[]
    }
    if (at === 0) return liveMessages
    return cliTranscriptToMessages(cliRunTranscripts.get(source.id) ?? [], { showThinking: false })
  }
}
