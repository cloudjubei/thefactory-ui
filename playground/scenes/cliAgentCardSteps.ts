import { CLI_AGENT_CARD_TEXT } from '../../src/headless/utils/cliAgentCardConstants'
import type { SceneStep } from './onFixtures'

/** Opens each named CLI's card in Settings, as a press on its chevron does. */
export function expandSteps(cliNames: readonly string[]): SceneStep[] {
  return cliNames.map((name) => ({ press: CLI_AGENT_CARD_TEXT.expand(name) }))
}
