// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
}))

import { CLI_AGENT_CARDS_VIEWS } from './cliAgentCardsViews'
import { CLI_AGENT_CARDS_SCENES } from '../scenes/cliAgentCards'
import {
  CLI_AGENT_CARDS_PHONE_STATES,
  CLI_AGENT_CARDS_STATES,
} from '../scenes/cliAgentCardsFixtures'

const ids = (items: readonly { id: string }[]) => items.map((item) => item.id)

it('offers the collapsed cards under one id on the web and on a phone', () => {
  expect(ids(CLI_AGENT_CARDS_SCENES)).toEqual(['cli-agent-cards'])
  expect(ids(CLI_AGENT_CARDS_VIEWS)).toEqual(['cli-agent-cards'])
})

it('shows on the web every phone state, and beside them only the web card at phone width', () => {
  const web = ids(CLI_AGENT_CARDS_SCENES[0]!.states)
  expect(web.slice(0, CLI_AGENT_CARDS_STATES.length)).toEqual(ids(CLI_AGENT_CARDS_STATES))
  expect(web.slice(CLI_AGENT_CARDS_STATES.length)).toEqual(ids(CLI_AGENT_CARDS_PHONE_STATES))
})

it('has every collapsed state again with the card opened', () => {
  const states = ids(CLI_AGENT_CARDS_STATES)
  const collapsed = states.filter((id) => !id.endsWith('-opened'))
  expect(collapsed).toHaveLength(16)
  for (const id of collapsed) expect(states).toContain(`${id}-opened`)
})
