import type { ProcessDefinition } from 'thefactory-tools/types'
import { isProcessOneShot } from 'thefactory-tools/utils'
import { ONE_SHOT_START_COPY } from './oneShotStartConstants'
import type { OneShotProcess } from './oneShotStartTypes'
import type { ToolAskCardView } from './toolAskCardTypes'

/** What the small start window says of `process`; nothing for one that is not one-shot. Pure. */
export function oneShotProcessOf(
  process: Pick<ProcessDefinition, 'name' | 'description' | 'oneShot'> | undefined,
): OneShotProcess | undefined {
  if (!process || !isProcessOneShot(process)) return undefined
  return {
    name: process.name,
    ...(process.description ? { description: process.description } : {}),
  }
}

/** The small start window's card: what the process does, with the agent's reason when an agent asks. Pure. */
export function oneShotStartView(
  process: OneShotProcess,
  options: { byAgent?: boolean; why?: string } = {},
): ToolAskCardView {
  return {
    icon: 'run',
    tone: 'ask',
    ask: options.byAgent ? ONE_SHOT_START_COPY.agentAsk : ONE_SHOT_START_COPY.ask,
    headline: process.name,
    ...(options.why ? { why: options.why } : {}),
    verb: ONE_SHOT_START_COPY.verb,
    body: { kind: 'launch' },
  }
}

/** The definition with one-shot switched on or off; off leaves nothing on it. Pure. */
export function withProcessOneShot(
  definition: ProcessDefinition,
  oneShot: boolean,
): ProcessDefinition {
  const { oneShot: _was, ...rest } = definition
  return oneShot ? { ...rest, oneShot: true } : rest
}
