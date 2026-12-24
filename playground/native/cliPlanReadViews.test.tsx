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

import { CLI_PLAN_READ_VIEWS } from './cliPlanReadViews'
import { CLI_PLAN_READ_SCENES } from '../scenes/cliPlanRead'

it('offers every Check now state on the web and on a phone', () => {
  expect(CLI_PLAN_READ_SCENES.map((scene) => scene.id)).toEqual(['cli-plan-read'])
  expect(CLI_PLAN_READ_SCENES[0]!.states.map((state) => state.id)).toEqual([
    'reading',
    'failed',
    'not-reported',
  ])
  expect(CLI_PLAN_READ_VIEWS.map((view) => view.id)).toEqual(['cli-plan-read'])
})
